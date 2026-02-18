from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from database import engine
from skill_extractor import detect_skills_from_pdf
from pydantic import BaseModel

app = FastAPI()

# ---------------- CORS ----------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_user_id():
    return 1


# ---------------- ENDPOINTS ----------------

@app.post("/upload-certificate")
async def upload_certificate(file: UploadFile = File(...)):
    user_id    = get_user_id()
    filename   = file.filename
    file_bytes = await file.read()

    detected_skills = detect_skills_from_pdf(file_bytes, filename)

    with engine.connect() as conn:
        res = conn.execute(text("""
            INSERT INTO certificates (certificate_title, issuer)
            VALUES (:t, 'NPTEL') RETURNING certificate_id
        """), {"t": filename})
        certificate_id = res.fetchone()[0]

        for skill in detected_skills:
            sname    = skill["skill_name"]
            category = skill["category"]

            if not sname:
                continue

            existing = conn.execute(
                text("SELECT skill_id FROM skills WHERE LOWER(skill_name) = LOWER(:n)"),
                {"n": sname}
            ).fetchone()

            if existing:
                sid = existing[0]
            else:
                sid = conn.execute(text("""
                    INSERT INTO skills (skill_name, category)
                    VALUES (:n, :cat) RETURNING skill_id
                """), {"n": sname, "cat": category}).fetchone()[0]

            conn.execute(text("""
                INSERT INTO user_skills
                    (user_id, skill_id, proficiency_level, verified_by_certificate, certificate_id)
                VALUES (:uid, :sid, 'Verified', true, :cid)
                ON CONFLICT (user_id, skill_id)
                DO UPDATE SET verified_by_certificate = true, certificate_id = :cid
            """), {"uid": user_id, "sid": sid, "cid": certificate_id})

        conn.commit()

    return {
        "status": "success",
        "skills_detected": detected_skills,
        "total_skills": len(detected_skills),
    }


@app.get("/dashboard")
def dashboard():
    with engine.connect() as conn:
        total        = conn.execute(text("SELECT COUNT(*) FROM certificates")).scalar()
        skills_count = conn.execute(text("SELECT COUNT(*) FROM user_skills WHERE verified_by_certificate = true")).scalar()
        recent       = conn.execute(text(
            "SELECT certificate_id, certificate_title FROM certificates ORDER BY certificate_id DESC LIMIT 5"
        )).fetchall()

    return {
        "total_certificates": total or 0,
        "verified_skills":    skills_count or 0,
        "recent_certificates": [{"id": r[0], "title": r[1]} for r in recent],
    }


@app.get("/user-skills")
def get_user_skills():
    with engine.connect() as conn:
        result = conn.execute(text("""
            SELECT s.skill_name, u.proficiency_level
            FROM user_skills u
            JOIN skills s ON s.skill_id = u.skill_id
            ORDER BY u.user_id DESC
        """)).fetchall()
    return {"skills": [{"name": r[0], "level": r[1]} for r in result]}


@app.get("/skill-overview")
def skill_overview():
    with engine.connect() as conn:
        result = conn.execute(text("""
            SELECT COALESCE(s.category, 'Technical') AS cat, COUNT(*)
            FROM user_skills u
            JOIN skills s ON s.skill_id = u.skill_id
            GROUP BY s.category
        """)).fetchall()

    return {
        "breakdown": [
            {"category": r[0], "count": r[1], "strength": min(r[1] * 25, 100)}
            for r in result
        ]
    }


@app.get("/roles")
def get_roles():
    with engine.connect() as conn:
        result = conn.execute(text("""
            SELECT role_id, role_name FROM job_roles ORDER BY role_id
        """)).fetchall()
    return {"roles": [{"id": r[0], "title": r[1]} for r in result]}


@app.get("/role-skills/{role_id}")
def get_role_skills(role_id: int):
    user_id = get_user_id()

    required_level_map = {
        "Beginner": 40, "Intermediate": 70, "Advanced": 90, "Expert": 100,
    }
    user_level_map = {
        "Verified": 75, "Beginner": 30, "Intermediate": 60, "Advanced": 85, "Expert": 100,
    }

    with engine.connect() as conn:
        result = conn.execute(text("""
            SELECT s.skill_name, rrs.required_level, us.proficiency_level
            FROM role_required_skills rrs
            JOIN skills s ON s.skill_id = rrs.skill_id
            LEFT JOIN user_skills us
                ON us.skill_id = rrs.skill_id AND us.user_id = :uid
            WHERE rrs.role_id = :rid
            ORDER BY s.skill_name
        """), {"rid": role_id, "uid": user_id}).fetchall()

    return {
        "role_id": role_id,
        "skills": [
            {
                "skill":   row[0],
                "target":  required_level_map.get(row[1] or "Intermediate", 70),
                "current": user_level_map.get(row[2], 0) if row[2] else 0,
            }
            for row in result
        ]
    }

class ProfileUpdate(BaseModel):
    name: str
    email: str
    title: str
    location: str
    bio: str


# ---------- GET PROFILE ----------
@app.get("/profile")
def get_profile():

    user_id = 1

    with engine.connect() as conn:
        user = conn.execute(text("""
            SELECT full_name, email, title, location, bio
            FROM users
            WHERE user_id = :uid
        """), {"uid": user_id}).fetchone()

        if not user:
            return {"error": "User not found"}

        return {
            "name": user[0] or "",
            "email": user[1] or "",
            "title": user[2] or "",
            "location": user[3] or "",
            "bio": user[4] or ""
        }


# ---------- SAVE PROFILE ----------
@app.post("/profile")
def save_profile(profile: ProfileUpdate):

    user_id = 1

    with engine.connect() as conn:

        conn.execute(text("""
            UPDATE users
            SET
                full_name = :name,
                email = :email,
                title = :title,
                location = :location,
                bio = :bio,
                portfolio_slug = :slug
            WHERE user_id = :uid
        """), {
            "name": profile.name,
            "email": profile.email,
            "title": profile.title,
            "location": profile.location,
            "bio": profile.bio,
            "slug": profile.name.lower().replace(" ", "-"),
            "uid": user_id
        })

        conn.commit()

    return {"status": "saved"}