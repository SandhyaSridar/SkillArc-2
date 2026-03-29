from enum import Enum

from fastapi import FastAPI, File, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import OperationalError, SQLAlchemyError
try:
    from .database import engine, get_supabase_settings
except ImportError:
    from database import engine, get_supabase_settings
from pydantic import BaseModel
from collections import Counter
from contextlib import contextmanager
import re
from difflib import SequenceMatcher

app = FastAPI()

MEMORY_DB = {
    "next_certificate_id": 1,
    "next_skill_id": 1,
    "next_request_id": 1,
    "certificates": [],
    "pending_extractions": {},
    "skills": {},
    "user_skills": {},
    "profiles": {
        1: {
            "full_name": "SkillArc User",
            "email": "learner@skillarc.app",
            "title": "Aspiring Data Analyst",
            "location": "India",
            "bio": "Building skills through certifications and guided practice.",
            "portfolio_slug": "skillarc-user",
            "target_role_id": 1,
            "verified_skills": ["Python", "SQL"],
        }
    },
    "roles": {
        1: {"role_id": 1, "role_name": "Data Analyst", "required_skills": ["Python", "SQL", "Data Visualization", "Statistics"]},
        2: {"role_id": 2, "role_name": "Frontend Developer", "required_skills": ["React", "TypeScript", "CSS", "REST API"]},
        3: {"role_id": 3, "role_name": "Machine Learning Engineer", "required_skills": ["Python", "Machine Learning", "TensorFlow", "Statistics"]},
    },
    "role_required_skills": {
        1: [
            {"skill_id": 1001, "skill_name": "Python", "category": "Technical", "required_level": "Intermediate"},
            {"skill_id": 1002, "skill_name": "SQL", "category": "Technical", "required_level": "Intermediate"},
            {"skill_id": 1003, "skill_name": "Data Visualization", "category": "Analytical", "required_level": "Beginner"},
            {"skill_id": 1004, "skill_name": "Statistics", "category": "Analytical", "required_level": "Intermediate"},
        ],
        2: [
            {"skill_id": 2001, "skill_name": "React", "category": "Technical", "required_level": "Intermediate"},
            {"skill_id": 2002, "skill_name": "TypeScript", "category": "Technical", "required_level": "Intermediate"},
            {"skill_id": 2003, "skill_name": "CSS", "category": "Technical", "required_level": "Intermediate"},
        ],
        3: [
            {"skill_id": 3001, "skill_name": "Python", "category": "Technical", "required_level": "Advanced"},
            {"skill_id": 3002, "skill_name": "Machine Learning", "category": "Technical", "required_level": "Intermediate"},
            {"skill_id": 3003, "skill_name": "TensorFlow", "category": "Technical", "required_level": "Beginner"},
        ],
    },
    "skill_requests": [],
    "learning_recommendations": {
        "Data Visualization": ["Google Data Analytics", "Tableau for Beginners"],
        "Statistics": ["Khan Academy Statistics", "Coursera Statistics with Python"],
        "React": ["Meta Front-End Developer", "Scrimba Learn React"],
        "TypeScript": ["TypeScript Handbook", "Total TypeScript Essentials"],
        "Docker": ["Docker Essentials", "KodeKloud Docker for Beginners"],
        "REST API": ["Postman API Fundamentals", "REST APIs with FastAPI"],
    },
}

# ---------------- CORS ----------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(OperationalError)
async def handle_operational_error(_, exc: OperationalError):
    return JSONResponse(
        status_code=503,
        content={
            "status": "error",
            "message": (
                "Database connection failed. Check your Supabase connection string in "
                "DATABASE_URL or SUPABASE_DB_URL."
            ),
            "details": str(exc.orig) if getattr(exc, "orig", None) else str(exc),
        },
    )


@app.exception_handler(SQLAlchemyError)
async def handle_sqlalchemy_error(_, exc: SQLAlchemyError):
    return JSONResponse(
        status_code=500,
        content={
            "status": "error",
            "message": "Database query failed. Verify your Supabase schema and backend configuration.",
            "details": str(exc),
        },
    )


@app.exception_handler(Exception)
async def handle_generic_error(_, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "status": "error",
            "message": "Unexpected backend error.",
            "details": str(exc),
        },
    )

def get_user_id():
    return 1


class SkillRequestStatus(str, Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


@contextmanager
def db_connection():
    if engine is None:
        raise OperationalError("No engine configured", None, None)

    with engine.connect() as conn:
        yield conn


def _db_unavailable(exc: Exception) -> bool:
    return isinstance(exc, (OperationalError, SQLAlchemyError, RuntimeError))


def _memory_profile(user_id: int) -> dict:
    return MEMORY_DB["profiles"].setdefault(user_id, {
        "full_name": "SkillArc User",
        "email": "learner@skillarc.app",
        "title": "Aspiring Professional",
        "location": "",
        "bio": "",
        "portfolio_slug": "skillarc-user",
    })


def _memory_find_skill_by_name(skill_name: str) -> tuple[int | None, dict | None]:
    target = (skill_name or "").strip().lower()
    for skill_id, skill in MEMORY_DB["skills"].items():
        if skill["skill_name"].lower() == target:
            return skill_id, skill
    return None, None


def _memory_resolve_skill(skill_name: str, category: str | None = None) -> int:
    existing_id, existing = _memory_find_skill_by_name(skill_name)
    if existing_id and existing:
        if category and not existing.get("category"):
            existing["category"] = category
        return existing_id

    skill_id = MEMORY_DB["next_skill_id"]
    MEMORY_DB["next_skill_id"] += 1
    MEMORY_DB["skills"][skill_id] = {
        "skill_id": skill_id,
        "skill_name": skill_name,
        "category": category or "Technical",
    }
    return skill_id


def _memory_user_skill_rows(user_id: int) -> list[dict]:
    rows = []
    for skill_id, user_skill in MEMORY_DB["user_skills"].get(user_id, {}).items():
        skill = MEMORY_DB["skills"].get(skill_id)
        if not skill:
            continue
        rows.append({
            "skill_id": skill_id,
            "skill_name": skill["skill_name"],
            "category": skill.get("category") or "Technical",
            "proficiency_level": user_skill.get("proficiency_level") or "Verified",
            "verified_by_certificate": bool(user_skill.get("verified_by_certificate")),
        })
    rows.sort(key=lambda row: row["skill_name"])
    return rows


def _memory_dashboard():
    return {
        "total_certificates": len(MEMORY_DB["certificates"]),
        "verified_skills": len(_memory_user_skill_rows(get_user_id())),
        "recent_certificates": [
            {"id": cert["certificate_id"], "title": cert["certificate_title"]}
            for cert in sorted(MEMORY_DB["certificates"], key=lambda item: item["certificate_id"], reverse=True)[:5]
        ],
    }


def _memory_skill_overview():
    counter = Counter(row["category"] for row in _memory_user_skill_rows(get_user_id()))
    return {
        "breakdown": [
            {"category": category, "count": count, "strength": min(count * 25, 100)}
            for category, count in sorted(counter.items())
        ]
    }


def _memory_roles():
    roles = sorted(MEMORY_DB["roles"].values(), key=lambda role: role["role_name"])
    return {
        "roles": [
            {
                "id": role["role_id"],
                "title": role["role_name"],
                "required_skills_count": len(MEMORY_DB["role_required_skills"].get(role["role_id"], [])),
            }
            for role in roles
        ]
    }


def _memory_required_skills(role_id: int):
    return {
        "role_id": role_id,
        "skills": sorted(MEMORY_DB["role_required_skills"].get(role_id, []), key=lambda row: row["skill_name"])
    }


def _memory_match_analysis(role_id: int):
    user_skill_map = {row["skill_name"].lower(): row for row in _memory_user_skill_rows(get_user_id())}
    required_skills = []
    for skill in MEMORY_DB["role_required_skills"].get(role_id, []):
        user_skill = user_skill_map.get(skill["skill_name"].lower())
        required_skills.append({
            **skill,
            "matched": user_skill is not None,
            "user_level": user_skill["proficiency_level"] if user_skill else None,
        })

    matched_skills = [skill for skill in required_skills if skill["matched"]]
    missing_skills = [skill for skill in required_skills if not skill["matched"]]
    total_required = len(required_skills)

    role = MEMORY_DB["roles"].get(role_id, {"role_id": role_id, "role_name": f"Role {role_id}"})
    return {
        "status": "success",
        "role": {"id": role["role_id"], "title": role["role_name"]},
        "match_percentage": round((len(matched_skills) / total_required) * 100) if total_required else 0,
        "matched_skills_count": len(matched_skills),
        "missing_skills_count": len(missing_skills),
        "required_skills_count": total_required,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "required_skills": required_skills,
        "user_extracted_skills": [
            {
                "skill_id": row["skill_id"],
                "skill_name": row["skill_name"],
                "category": row["category"],
            }
            for row in _memory_user_skill_rows(get_user_id())
        ],
    }


def _memory_request_history(role_id: int, only_mine: bool = True):
    user_id = get_user_id()
    rows = []
    for request in sorted(MEMORY_DB["skill_requests"], key=lambda row: row["request_id"], reverse=True):
        if request["role_id"] != role_id:
            continue
        if only_mine and request["requested_by_user_id"] != user_id:
            continue
        rows.append(request)
    return rows


def _normalize(text_value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (text_value or "").lower()).strip()


def _tokenize(text_value: str) -> set[str]:
    return {token for token in _normalize(text_value).split() if len(token) > 1}


def _similarity(a: str, b: str) -> float:
    return SequenceMatcher(None, _normalize(a), _normalize(b)).ratio()


def _skill_suggestions(candidate_texts: list[str], db_skills: list[dict], limit: int = 30) -> list[dict]:
    query_tokens = set()
    for text_value in candidate_texts:
        query_tokens.update(_tokenize(text_value))

    ranked = []
    for skill in db_skills:
        skill_tokens = _tokenize(skill["name"])
        overlap = len(query_tokens.intersection(skill_tokens))
        ratio = max((_similarity(text_value, skill["name"]) for text_value in candidate_texts), default=0.0)
        score = overlap * 10 + ratio * 100
        ranked.append((score, skill))

    ranked.sort(key=lambda row: row[0], reverse=True)

    suggestions = [row[1] for row in ranked if row[0] > 0]
    if not suggestions:
        suggestions = sorted(db_skills, key=lambda row: row["name"])[:limit]

    return suggestions[:limit]


def _resolve_skill_id(conn, skill_name: str, category: str | None = None) -> int:
    existing = conn.execute(
        text("SELECT skill_id FROM skills WHERE LOWER(skill_name) = LOWER(:n)"),
        {"n": skill_name},
    ).fetchone()

    if existing:
        return existing[0]

    inserted = conn.execute(text("""
        INSERT INTO skills (skill_name, category)
        VALUES (:n, :cat) RETURNING skill_id
    """), {"n": skill_name, "cat": category or "Technical"}).fetchone()
    return inserted[0]


class ConfirmedSkill(BaseModel):
    skill_id: int | None = None
    skill_name: str
    category: str | None = None
    proficiency_level: str = "Verified"


class ConfirmCertificateSkillsRequest(BaseModel):
    certificate_id: int
    selected_skills: list[ConfirmedSkill]


class UploadCertConfirmRequest(BaseModel):
    certificate_id: int
    confirmed_skills: list[str]


class MatchAnalysisRequest(BaseModel):
    user_id: int | None = None
    role_id: int


class RequestSkillPayload(BaseModel):
    role_id: int
    suggested_skill: str
    justification: str


class TargetRolePayload(BaseModel):
    role_id: int


class RoleSkillRequestPayload(BaseModel):
    skill_name: str
    category: str | None = None
    reason: str | None = None


class AdminRoleSkillPayload(BaseModel):
    skill_name: str
    category: str | None = None
    required_level: str = "Intermediate"


class AdminCreateRolePayload(BaseModel):
    role_name: str


class AdminUpdateRolePayload(BaseModel):
    role_name: str


class AdminUpdateRoleSkillPayload(BaseModel):
    required_level: str = "Intermediate"


class AdminReviewRequestPayload(BaseModel):
    required_level: str = "Intermediate"


_LEVELS = {"Beginner", "Intermediate", "Advanced", "Expert"}


def _sanitize_required_level(level: str | None) -> str:
    cleaned = (level or "Intermediate").strip().title()
    return cleaned if cleaned in _LEVELS else "Intermediate"


def _dedupe_skills(skills: list[str]) -> list[str]:
    seen = set()
    deduped = []
    for skill in skills:
        cleaned = re.sub(r"\s+", " ", (skill or "").strip())
        key = cleaned.lower()
        if not cleaned or key in seen:
            continue
        seen.add(key)
        deduped.append(cleaned)
    return deduped


def _learning_recommendations(missing_skills: list[str]) -> list[dict]:
    recommendations = []
    for skill in missing_skills:
        courses = MEMORY_DB["learning_recommendations"].get(skill, [f"MOOC for {skill}"])
        recommendations.append({"skill": skill, "courses": courses[:2]})
    return recommendations


def _memory_verified_skills(user_id: int) -> list[str]:
    profile = _memory_profile(user_id)
    explicit = profile.get("verified_skills") or []
    if explicit:
        return _dedupe_skills(explicit)
    return [row["skill_name"] for row in _memory_user_skill_rows(user_id)]


@app.on_event("startup")
def initialize_supporting_tables() -> None:
    try:
        if engine is None:
            return
        with engine.connect() as conn:
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS users (
                    user_id SERIAL PRIMARY KEY,
                    email TEXT NOT NULL UNIQUE,
                    full_name TEXT,
                    title TEXT,
                    location TEXT,
                    bio TEXT,
                    portfolio_slug TEXT
                )
            """))

            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS job_roles (
                    role_id SERIAL PRIMARY KEY,
                    role_name TEXT NOT NULL UNIQUE,
                    required_skills TEXT[] NOT NULL DEFAULT '{}',
                    created_at TIMESTAMP NOT NULL DEFAULT NOW()
                )
            """))

            conn.execute(text("""
                ALTER TABLE users
                ADD COLUMN IF NOT EXISTS target_role_id INTEGER REFERENCES job_roles(role_id)
            """))

            conn.execute(text("""
                ALTER TABLE users
                ADD COLUMN IF NOT EXISTS verified_skills TEXT[] NOT NULL DEFAULT '{}'
            """))

            conn.execute(text("""
                ALTER TABLE certificates
                ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(user_id)
            """))

            conn.execute(text("""
                DO $$
                BEGIN
                    CREATE TYPE skill_request_status AS ENUM ('pending', 'approved', 'rejected');
                EXCEPTION
                    WHEN duplicate_object THEN NULL;
                END $$;
            """))

            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS skill_requests (
                    request_id SERIAL PRIMARY KEY,
                    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
                    role_id INTEGER NOT NULL REFERENCES job_roles(role_id) ON DELETE CASCADE,
                    suggested_skill TEXT NOT NULL,
                    justification TEXT,
                    status skill_request_status NOT NULL DEFAULT 'pending',
                    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                    reviewed_at TIMESTAMP
                )
            """))

            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS role_required_skills (
                    role_id INTEGER NOT NULL REFERENCES job_roles(role_id) ON DELETE CASCADE,
                    skill_id INTEGER NOT NULL REFERENCES skills(skill_id) ON DELETE CASCADE,
                    required_level TEXT NOT NULL DEFAULT 'Intermediate',
                    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                    PRIMARY KEY (role_id, skill_id)
                )
            """))

            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS role_skill_requests (
                    request_id SERIAL PRIMARY KEY,
                    role_id INTEGER NOT NULL REFERENCES job_roles(role_id) ON DELETE CASCADE,
                    requested_by_user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
                    skill_name TEXT NOT NULL,
                    category TEXT,
                    reason TEXT,
                    status TEXT NOT NULL DEFAULT 'Pending',
                    approved_skill_id INTEGER REFERENCES skills(skill_id),
                    reviewed_by_user_id INTEGER REFERENCES users(user_id),
                    reviewed_at TIMESTAMP,
                    created_at TIMESTAMP NOT NULL DEFAULT NOW()
                )
            """))

            conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_role_skill_requests_status
                ON role_skill_requests(status)
            """))

            conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_role_skill_requests_role
                ON role_skill_requests(role_id)
            """))

            conn.execute(text("""
                INSERT INTO job_roles (role_name)
                SELECT seed.role_name
                FROM (
                    VALUES
                        ('Data Analyst'),
                        ('Frontend Developer'),
                        ('Machine Learning Engineer')
                ) AS seed(role_name)
                WHERE NOT EXISTS (
                    SELECT 1 FROM job_roles existing WHERE LOWER(existing.role_name) = LOWER(seed.role_name)
                )
            """))

            conn.execute(text("""
                UPDATE job_roles
                SET required_skills = CASE LOWER(role_name)
                    WHEN 'data analyst' THEN ARRAY['Python', 'SQL', 'Data Visualization', 'Statistics']
                    WHEN 'frontend developer' THEN ARRAY['React', 'TypeScript', 'CSS', 'REST API']
                    WHEN 'machine learning engineer' THEN ARRAY['Python', 'Machine Learning', 'TensorFlow', 'Statistics']
                    ELSE required_skills
                END
                WHERE COALESCE(array_length(required_skills, 1), 0) = 0
            """))

            conn.execute(text("""
                INSERT INTO users (user_id, email, full_name, title, location, bio, portfolio_slug, target_role_id, verified_skills)
                VALUES (
                    1,
                    'learner@skillarc.app',
                    'SkillArc User',
                    'Aspiring Data Analyst',
                    'India',
                    'Building skills through certifications and guided practice.',
                    'skillarc-user',
                    1,
                    ARRAY['Python', 'SQL']
                )
                ON CONFLICT (user_id) DO UPDATE
                SET
                    email = EXCLUDED.email,
                    full_name = COALESCE(users.full_name, EXCLUDED.full_name),
                    title = COALESCE(users.title, EXCLUDED.title),
                    location = COALESCE(users.location, EXCLUDED.location),
                    bio = COALESCE(users.bio, EXCLUDED.bio),
                    portfolio_slug = COALESCE(users.portfolio_slug, EXCLUDED.portfolio_slug),
                    target_role_id = COALESCE(users.target_role_id, EXCLUDED.target_role_id),
                    verified_skills = CASE
                        WHEN COALESCE(array_length(users.verified_skills, 1), 0) = 0 THEN EXCLUDED.verified_skills
                        ELSE users.verified_skills
                    END
            """))

            conn.commit()
    except SQLAlchemyError as exc:
        print(f"Startup database initialization failed: {exc}")


# ---------------- ENDPOINTS ----------------

@app.post("/upload-certificate")
async def upload_certificate(file: UploadFile = File(...)):
    # Import lazily so core dashboard/profile endpoints can run even if OCR deps are missing.
    user_id    = get_user_id()
    filename   = file.filename
    file_bytes = await file.read()

    try:
        from skill_extractor import detect_skills_from_pdf
        detected_skills = detect_skills_from_pdf(file_bytes, filename)
    except Exception:
        # Keep upload functional even when optional OCR/PDF dependencies are unavailable.
        safe_name = re.sub(r'\.[^.]+$', '', filename or "certificate").replace("_", " ").replace("-", " ").strip().title()
        detected_skills = [{"skill_name": safe_name or "Certificate", "category": "Technical"}]

    try:
        with db_connection() as conn:
            res = conn.execute(text("""
                INSERT INTO certificates (certificate_title, issuer, user_id)
                VALUES (:t, 'NPTEL', :uid) RETURNING certificate_id
            """), {"t": filename, "uid": user_id})
            certificate_id = res.fetchone()[0]

            skills_result = conn.execute(text("""
                SELECT skill_id, skill_name, COALESCE(category, 'Technical')
                FROM skills
            """)).fetchall()
            db_skills = [
                {"skill_id": row[0], "name": row[1], "category": row[2]}
                for row in skills_result
            ]

            detected_names = [skill.get("skill_name", "") for skill in detected_skills]
            global_suggestions = _skill_suggestions([filename] + detected_names, db_skills)

            enriched_detected = []
            for detected in detected_skills:
                detected_name = detected.get("skill_name", "")
                related = _skill_suggestions([detected_name], db_skills, limit=8)
                enriched_detected.append({
                    "skill_name": detected_name,
                    "category": detected.get("category", "Technical"),
                    "related_skills": related,
                })

            conn.commit()
    except Exception as exc:
        if not _db_unavailable(exc):
            raise

        certificate_id = MEMORY_DB["next_certificate_id"]
        MEMORY_DB["next_certificate_id"] += 1
        MEMORY_DB["certificates"].append({
            "certificate_id": certificate_id,
            "certificate_title": filename,
            "issuer": "NPTEL",
        })

        memory_skills = [
            {"skill_id": skill_id, "name": skill["skill_name"], "category": skill["category"]}
            for skill_id, skill in MEMORY_DB["skills"].items()
        ]
        detected_names = [skill.get("skill_name", "") for skill in detected_skills]
        global_suggestions = _skill_suggestions([filename] + detected_names, memory_skills)

        enriched_detected = []
        for detected in detected_skills:
            detected_name = detected.get("skill_name", "")
            related = _skill_suggestions([detected_name], memory_skills, limit=8)
            enriched_detected.append({
                "skill_name": detected_name,
                "category": detected.get("category", "Technical"),
                "related_skills": related,
            })

    return {
        "status": "success",
        "certificate_id": certificate_id,
        "skills_detected": enriched_detected,
        "global_skill_suggestions": global_suggestions,
        "total_skills": len(detected_skills),
    }


@app.post("/upload-cert")
async def upload_cert(file: UploadFile = File(...)):
    user_id = get_user_id()
    filename = file.filename or "certificate.pdf"
    file_bytes = await file.read()

    try:
        from skill_extractor import detect_skills_from_pdf

        detected_skills = detect_skills_from_pdf(file_bytes, filename)
    except Exception:
        safe_name = re.sub(r"\.[^.]+$", "", filename).replace("_", " ").replace("-", " ").strip().title()
        detected_skills = [{"skill_name": safe_name or "Certificate", "category": "Technical"}]

    normalized_skills = _dedupe_skills([skill.get("skill_name", "") for skill in detected_skills])

    try:
        with db_connection() as conn:
            row = conn.execute(text("""
                INSERT INTO certificates (certificate_title, issuer, user_id)
                VALUES (:title, 'AI Import', :uid)
                RETURNING certificate_id
            """), {"title": filename, "uid": user_id}).fetchone()
            certificate_id = row[0]
            conn.commit()
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        certificate_id = MEMORY_DB["next_certificate_id"]
        MEMORY_DB["next_certificate_id"] += 1
        MEMORY_DB["certificates"].append({
            "certificate_id": certificate_id,
            "certificate_title": filename,
            "issuer": "AI Import",
        })

    MEMORY_DB["pending_extractions"][certificate_id] = {
        "user_id": user_id,
        "skills": normalized_skills,
        "filename": filename,
    }

    return {
        "status": "success",
        "certificate_id": certificate_id,
        "file_name": filename,
        "extracted_skills": normalized_skills,
        "review_required": True,
    }


@app.post("/upload-cert/confirm")
def confirm_upload_cert(payload: UploadCertConfirmRequest):
    user_id = get_user_id()
    confirmed = _dedupe_skills(payload.confirmed_skills)
    pending = MEMORY_DB["pending_extractions"].get(payload.certificate_id)

    if not pending:
        return {"status": "error", "message": "No pending extraction found for this certificate."}

    try:
        with db_connection() as conn:
            user_row = conn.execute(text("""
                SELECT COALESCE(verified_skills, '{}')
                FROM users
                WHERE user_id = :uid
            """), {"uid": user_id}).fetchone()

            existing = user_row[0] if user_row and user_row[0] else []
            merged = _dedupe_skills([*existing, *confirmed])

            conn.execute(text("""
                UPDATE users
                SET verified_skills = :skills
                WHERE user_id = :uid
            """), {"skills": merged, "uid": user_id})
            conn.commit()
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        profile = _memory_profile(user_id)
        profile["verified_skills"] = _dedupe_skills([*_memory_verified_skills(user_id), *confirmed])

    MEMORY_DB["pending_extractions"].pop(payload.certificate_id, None)

    return {
        "status": "success",
        "certificate_id": payload.certificate_id,
        "verified_skills": confirmed,
        "total_verified_skills": len(confirmed),
    }


@app.get("/skills/search")
def search_skills(q: str = Query(default=""), limit: int = Query(default=50, ge=1, le=200)):
    try:
        with db_connection() as conn:
            if q.strip():
                rows = conn.execute(text("""
                    SELECT skill_id, skill_name, COALESCE(category, 'Technical')
                    FROM skills
                    WHERE skill_name ILIKE :q
                    ORDER BY skill_name
                    LIMIT :limit
                """), {"q": f"%{q.strip()}%", "limit": limit}).fetchall()
            else:
                rows = conn.execute(text("""
                    SELECT skill_id, skill_name, COALESCE(category, 'Technical')
                    FROM skills
                    ORDER BY skill_name
                    LIMIT :limit
                """), {"limit": limit}).fetchall()

        return {
            "skills": [
                {"skill_id": row[0], "skill_name": row[1], "category": row[2]}
                for row in rows
            ]
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        skills = list(MEMORY_DB["skills"].values())
        if q.strip():
            skills = [skill for skill in skills if q.strip().lower() in skill["skill_name"].lower()]
        skills.sort(key=lambda row: row["skill_name"])
        return {"skills": skills[:limit]}


@app.post("/certificate-skills/confirm")
def confirm_certificate_skills(payload: ConfirmCertificateSkillsRequest):
    user_id = get_user_id()
    saved = []

    try:
        with db_connection() as conn:
            cert_exists = conn.execute(
                text("SELECT certificate_id FROM certificates WHERE certificate_id = :cid AND user_id = :uid"),
                {"cid": payload.certificate_id, "uid": user_id},
            ).fetchone()
            if not cert_exists:
                return {"status": "error", "message": "Certificate not found"}

            conn.execute(
                text("DELETE FROM certificate_skills WHERE certificate_id = :cid"),
                {"cid": payload.certificate_id},
            )

            for selected in payload.selected_skills:
                skill_name = (selected.skill_name or "").strip()
                if not skill_name:
                    continue

                skill_id = selected.skill_id
                if not skill_id:
                    skill_id = _resolve_skill_id(conn, skill_name, selected.category)

                conn.execute(text("""
                    INSERT INTO certificate_skills (certificate_id, skill_id)
                    VALUES (:cid, :sid)
                """), {"cid": payload.certificate_id, "sid": skill_id})

                conn.execute(text("""
                    INSERT INTO user_skills
                        (user_id, skill_id, proficiency_level, verified_by_certificate, certificate_id)
                    VALUES (:uid, :sid, :level, true, :cid)
                    ON CONFLICT (user_id, skill_id)
                    DO UPDATE SET
                        proficiency_level = EXCLUDED.proficiency_level,
                        verified_by_certificate = true,
                        certificate_id = :cid
                """), {
                    "uid": user_id,
                    "sid": skill_id,
                    "level": selected.proficiency_level or "Verified",
                    "cid": payload.certificate_id,
                })

                saved.append({
                    "skill_id": skill_id,
                    "skill_name": skill_name,
                    "proficiency_level": selected.proficiency_level or "Verified",
                })

            conn.commit()
    except Exception as exc:
        if not _db_unavailable(exc):
            raise

        cert_exists = any(cert["certificate_id"] == payload.certificate_id for cert in MEMORY_DB["certificates"])
        if not cert_exists:
            return {"status": "error", "message": "Certificate not found"}

        MEMORY_DB["user_skills"].setdefault(user_id, {})

        for selected in payload.selected_skills:
            skill_name = (selected.skill_name or "").strip()
            if not skill_name:
                continue

            skill_id = selected.skill_id or _memory_resolve_skill(skill_name, selected.category)
            MEMORY_DB["user_skills"][user_id][skill_id] = {
                "proficiency_level": selected.proficiency_level or "Verified",
                "verified_by_certificate": True,
                "certificate_id": payload.certificate_id,
            }
            saved.append({
                "skill_id": skill_id,
                "skill_name": skill_name,
                "proficiency_level": selected.proficiency_level or "Verified",
            })

    return {
        "status": "success",
        "certificate_id": payload.certificate_id,
        "saved_skills": saved,
        "total_saved": len(saved),
    }


@app.get("/dashboard")
def dashboard():
    user_id = get_user_id()
    try:
        with db_connection() as conn:
            total = conn.execute(text("SELECT COUNT(*) FROM certificates WHERE user_id = :uid"), {"uid": user_id}).scalar()
            skills_count = conn.execute(text("""
                SELECT COUNT(*) FROM user_skills
                WHERE user_id = :uid AND verified_by_certificate = true
            """), {"uid": user_id}).scalar()
            recent = conn.execute(text(
                "SELECT certificate_id, certificate_title FROM certificates WHERE user_id = :uid ORDER BY certificate_id DESC LIMIT 5"
            ), {"uid": user_id}).fetchall()

        return {
            "total_certificates": total or 0,
            "verified_skills": skills_count or 0,
            "recent_certificates": [{"id": r[0], "title": r[1]} for r in recent],
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        return _memory_dashboard()


@app.get("/user-skills")
def get_user_skills():
    try:
        with db_connection() as conn:
            result = conn.execute(text("""
                SELECT s.skill_name, u.proficiency_level
                FROM user_skills u
                JOIN skills s ON s.skill_id = u.skill_id
                ORDER BY u.user_id DESC
            """)).fetchall()
        return {"skills": [{"name": r[0], "level": r[1]} for r in result]}
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        return {"skills": [{"name": row["skill_name"], "level": row["proficiency_level"]} for row in _memory_user_skill_rows(get_user_id())]}


@app.get("/skill-overview")
def skill_overview():
    try:
        with db_connection() as conn:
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
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        return _memory_skill_overview()


@app.get("/roles")
def get_roles():
    user_id = get_user_id()
    try:
        with db_connection() as conn:
            result = conn.execute(text("""
                SELECT
                    jr.role_id,
                    jr.role_name,
                    COUNT(rrs.skill_id) AS required_skills_count,
                    COALESCE(jr.required_skills, '{}') AS required_skills,
                    CASE WHEN u.target_role_id = jr.role_id THEN true ELSE false END AS is_target_role
                FROM job_roles jr
                LEFT JOIN users u ON u.user_id = :uid
                LEFT JOIN role_required_skills rrs ON rrs.role_id = jr.role_id
                GROUP BY jr.role_id, jr.role_name, jr.required_skills, u.target_role_id
                ORDER BY jr.role_name
            """), {"uid": user_id}).fetchall()
        return {
            "roles": [
                {
                    "id": r[0],
                    "title": r[1],
                    "required_skills_count": r[2] or len(r[3] or []),
                    "required_skills": r[3] or [],
                    "is_target_role": bool(r[4]),
                }
                for r in result
            ]
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        roles_payload = _memory_roles()
        target_role_id = _memory_profile(user_id).get("target_role_id")
        for role in roles_payload["roles"]:
            memory_role = MEMORY_DB["roles"].get(role["id"], {})
            role["required_skills"] = memory_role.get("required_skills", [])
            role["is_target_role"] = role["id"] == target_role_id
        return roles_payload


@app.post("/admin/roles")
def create_role(payload: AdminCreateRolePayload):
    role_name = (payload.role_name or "").strip()
    if not role_name:
        return {"status": "error", "message": "Role name is required"}

    try:
        with db_connection() as conn:
            existing = conn.execute(
                text("SELECT role_id FROM job_roles WHERE LOWER(role_name) = LOWER(:name)"),
                {"name": role_name},
            ).fetchone()
            if existing:
                return {"status": "error", "message": "Role already exists"}

            row = conn.execute(text("""
                INSERT INTO job_roles (role_name)
                VALUES (:name)
                RETURNING role_id, role_name
            """), {"name": role_name}).fetchone()
            conn.commit()

        return {
            "status": "success",
            "role": {"id": row[0], "title": row[1], "required_skills_count": 0},
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        if any(role["role_name"].lower() == role_name.lower() for role in MEMORY_DB["roles"].values()):
            return {"status": "error", "message": "Role already exists"}
        role_id = max(MEMORY_DB["roles"].keys(), default=0) + 1
        MEMORY_DB["roles"][role_id] = {"role_id": role_id, "role_name": role_name}
        MEMORY_DB["role_required_skills"].setdefault(role_id, [])
        return {"status": "success", "role": {"id": role_id, "title": role_name, "required_skills_count": 0}}


@app.put("/admin/roles/{role_id}")
def update_role(role_id: int, payload: AdminUpdateRolePayload):
    role_name = (payload.role_name or "").strip()
    if not role_name:
        return {"status": "error", "message": "Role name is required"}

    try:
        with db_connection() as conn:
            role_exists = conn.execute(
                text("SELECT role_id FROM job_roles WHERE role_id = :rid"),
                {"rid": role_id},
            ).fetchone()
            if not role_exists:
                return {"status": "error", "message": "Role not found"}

            duplicate = conn.execute(text("""
                SELECT role_id
                FROM job_roles
                WHERE LOWER(role_name) = LOWER(:name) AND role_id <> :rid
            """), {"name": role_name, "rid": role_id}).fetchone()
            if duplicate:
                return {"status": "error", "message": "Another role already uses that name"}

            conn.execute(
                text("UPDATE job_roles SET role_name = :name WHERE role_id = :rid"),
                {"name": role_name, "rid": role_id},
            )
            conn.commit()

        return {
            "status": "success",
            "role": {"id": role_id, "title": role_name},
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        if role_id not in MEMORY_DB["roles"]:
            return {"status": "error", "message": "Role not found"}
        if any(role["role_name"].lower() == role_name.lower() and key != role_id for key, role in MEMORY_DB["roles"].items()):
            return {"status": "error", "message": "Another role already uses that name"}
        MEMORY_DB["roles"][role_id]["role_name"] = role_name
        return {"status": "success", "role": {"id": role_id, "title": role_name}}


@app.get("/roles/{role_id}/required-skills")
def get_required_skills(role_id: int):
    try:
        with db_connection() as conn:
            rows = conn.execute(text("""
                SELECT s.skill_id, s.skill_name, COALESCE(s.category, 'Technical'), rrs.required_level
                FROM role_required_skills rrs
                JOIN skills s ON s.skill_id = rrs.skill_id
                WHERE rrs.role_id = :rid
                ORDER BY s.skill_name
            """), {"rid": role_id}).fetchall()

        return {
            "role_id": role_id,
            "skills": [
                {
                    "skill_id": row[0],
                    "skill_name": row[1],
                    "category": row[2],
                    "required_level": row[3] or "Intermediate",
                }
                for row in rows
            ],
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        return _memory_required_skills(role_id)


@app.post("/admin/roles/{role_id}/required-skills")
def add_required_skill(role_id: int, payload: AdminRoleSkillPayload):
    skill_name = (payload.skill_name or "").strip()
    if not skill_name:
        return {"status": "error", "message": "Skill name is required"}

    required_level = _sanitize_required_level(payload.required_level)

    try:
        with db_connection() as conn:
            role_exists = conn.execute(
                text("SELECT role_id FROM job_roles WHERE role_id = :rid"),
                {"rid": role_id},
            ).fetchone()
            if not role_exists:
                return {"status": "error", "message": "Role not found"}

            skill_id = _resolve_skill_id(conn, skill_name, payload.category)

            conn.execute(text("""
                INSERT INTO role_required_skills (role_id, skill_id, required_level)
                SELECT :rid, :sid, :lvl
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM role_required_skills
                    WHERE role_id = :rid AND skill_id = :sid
                )
            """), {"rid": role_id, "sid": skill_id, "lvl": required_level})

            conn.commit()

        return {
            "status": "success",
            "role_id": role_id,
            "skill_id": skill_id,
            "skill_name": skill_name,
            "required_level": required_level,
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        if role_id not in MEMORY_DB["roles"]:
            return {"status": "error", "message": "Role not found"}
        skill_id = _memory_resolve_skill(skill_name, payload.category)
        skills = MEMORY_DB["role_required_skills"].setdefault(role_id, [])
        if not any(skill["skill_id"] == skill_id for skill in skills):
            skills.append({
                "skill_id": skill_id,
                "skill_name": MEMORY_DB["skills"][skill_id]["skill_name"],
                "category": MEMORY_DB["skills"][skill_id]["category"],
                "required_level": required_level,
            })
        return {
            "status": "success",
            "role_id": role_id,
            "skill_id": skill_id,
            "skill_name": skill_name,
            "required_level": required_level,
        }


@app.put("/admin/roles/{role_id}/required-skills/{skill_id}")
def update_required_skill(role_id: int, skill_id: int, payload: AdminUpdateRoleSkillPayload):
    required_level = _sanitize_required_level(payload.required_level)

    try:
        with db_connection() as conn:
            existing = conn.execute(text("""
                SELECT 1
                FROM role_required_skills
                WHERE role_id = :rid AND skill_id = :sid
            """), {"rid": role_id, "sid": skill_id}).fetchone()
            if not existing:
                return {"status": "error", "message": "Role skill not found"}

            conn.execute(text("""
                UPDATE role_required_skills
                SET required_level = :lvl
                WHERE role_id = :rid AND skill_id = :sid
            """), {"lvl": required_level, "rid": role_id, "sid": skill_id})
            conn.commit()

        return {
            "status": "success",
            "role_id": role_id,
            "skill_id": skill_id,
            "required_level": required_level,
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        for skill in MEMORY_DB["role_required_skills"].get(role_id, []):
            if skill["skill_id"] == skill_id:
                skill["required_level"] = required_level
                return {"status": "success", "role_id": role_id, "skill_id": skill_id, "required_level": required_level}
        return {"status": "error", "message": "Role skill not found"}


@app.get("/roles/{role_id}/match-analysis")
def get_role_match_analysis(role_id: int):
    user_id = get_user_id()

    try:
        with db_connection() as conn:
            role = conn.execute(
                text("SELECT role_id, role_name FROM job_roles WHERE role_id = :rid"),
                {"rid": role_id},
            ).fetchone()
            if not role:
                return {"status": "error", "message": "Role not found"}

            required_rows = conn.execute(text("""
                SELECT
                    s.skill_id,
                    s.skill_name,
                    COALESCE(s.category, 'Technical'),
                    rrs.required_level,
                    CASE WHEN us.skill_id IS NULL THEN false ELSE true END AS is_matched,
                    COALESCE(us.proficiency_level, '') AS user_level
                FROM role_required_skills rrs
                JOIN skills s ON s.skill_id = rrs.skill_id
                LEFT JOIN user_skills us
                    ON us.skill_id = rrs.skill_id AND us.user_id = :uid
                WHERE rrs.role_id = :rid
                ORDER BY s.skill_name
            """), {"rid": role_id, "uid": user_id}).fetchall()

            extracted_rows = conn.execute(text("""
                SELECT DISTINCT s.skill_id, s.skill_name, COALESCE(s.category, 'Technical')
                FROM user_skills us
                JOIN skills s ON s.skill_id = us.skill_id
                WHERE us.user_id = :uid
                ORDER BY s.skill_name
            """), {"uid": user_id}).fetchall()

        required_skills = [
            {
                "skill_id": row[0],
                "skill_name": row[1],
                "category": row[2],
                "required_level": row[3] or "Intermediate",
                "matched": bool(row[4]),
                "user_level": row[5] or None,
            }
            for row in required_rows
        ]

        matched_skills = [skill for skill in required_skills if skill["matched"]]
        missing_skills = [skill for skill in required_skills if not skill["matched"]]
        total_required = len(required_skills)
        match_percentage = round((len(matched_skills) / total_required) * 100) if total_required else 0

        return {
            "status": "success",
            "role": {"id": role[0], "title": role[1]},
            "match_percentage": match_percentage,
            "matched_skills_count": len(matched_skills),
            "missing_skills_count": len(missing_skills),
            "required_skills_count": total_required,
            "matched_skills": matched_skills,
            "missing_skills": missing_skills,
            "required_skills": required_skills,
            "user_extracted_skills": [
                {"skill_id": row[0], "skill_name": row[1], "category": row[2]}
                for row in extracted_rows
            ],
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        return _memory_match_analysis(role_id)


@app.patch("/users/me/target-role")
def set_target_role(payload: TargetRolePayload):
    user_id = get_user_id()

    try:
        with db_connection() as conn:
            role = conn.execute(
                text("SELECT role_id, role_name FROM job_roles WHERE role_id = :rid"),
                {"rid": payload.role_id},
            ).fetchone()
            if not role:
                return {"status": "error", "message": "Role not found"}

            conn.execute(
                text("UPDATE users SET target_role_id = :rid WHERE user_id = :uid"),
                {"rid": payload.role_id, "uid": user_id},
            )
            conn.commit()
        return {"status": "success", "target_role_id": payload.role_id, "role_name": role[1]}
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        if payload.role_id not in MEMORY_DB["roles"]:
            return {"status": "error", "message": "Role not found"}
        profile = _memory_profile(user_id)
        profile["target_role_id"] = payload.role_id
        return {
            "status": "success",
            "target_role_id": payload.role_id,
            "role_name": MEMORY_DB["roles"][payload.role_id]["role_name"],
        }


@app.get("/match-analysis")
def get_match_analysis(role_id: int = Query(...), user_id: int | None = Query(default=None)):
    resolved_user_id = user_id or get_user_id()

    try:
        with db_connection() as conn:
            role = conn.execute(text("""
                SELECT role_id, role_name, COALESCE(required_skills, '{}')
                FROM job_roles
                WHERE role_id = :rid
            """), {"rid": role_id}).fetchone()
            if not role:
                return {"status": "error", "message": "Role not found"}

            user_row = conn.execute(text("""
                SELECT COALESCE(verified_skills, '{}')
                FROM users
                WHERE user_id = :uid
            """), {"uid": resolved_user_id}).fetchone()

            required_skills = _dedupe_skills(list(role[2] or []))
            verified_skills = _dedupe_skills(list(user_row[0] or [])) if user_row else []
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        role = MEMORY_DB["roles"].get(role_id)
        if not role:
            return {"status": "error", "message": "Role not found"}
        required_skills = _dedupe_skills(role.get("required_skills", []))
        verified_skills = _memory_verified_skills(resolved_user_id)

    verified_lookup = {skill.lower() for skill in verified_skills}
    matched_skills = [skill for skill in required_skills if skill.lower() in verified_lookup]
    missing_skills = [skill for skill in required_skills if skill.lower() not in verified_lookup]
    total_required = len(required_skills)
    match_percentage = round((len(matched_skills) / total_required) * 100, 2) if total_required else 0.0

    role_name = role[1] if isinstance(role, tuple) or isinstance(role, list) else role["role_name"]

    return {
        "status": "success",
        "role_id": role_id,
        "role_name": role_name,
        "verified_skills": verified_skills,
        "required_skills": required_skills,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "match_percentage": match_percentage,
        "recommendations": _learning_recommendations(missing_skills),
    }


@app.post("/roles/{role_id}/skill-requests")
def create_role_skill_request(role_id: int, payload: RoleSkillRequestPayload):
    user_id = get_user_id()
    skill_name = (payload.skill_name or "").strip()
    if not skill_name:
        return {"status": "error", "message": "Skill name is required"}

    try:
        with db_connection() as conn:
            role_exists = conn.execute(
                text("SELECT role_id FROM job_roles WHERE role_id = :rid"),
                {"rid": role_id},
            ).fetchone()
            if not role_exists:
                return {"status": "error", "message": "Role not found"}

            already_required = conn.execute(text("""
                SELECT 1
                FROM role_required_skills rrs
                JOIN skills s ON s.skill_id = rrs.skill_id
                WHERE rrs.role_id = :rid
                  AND LOWER(s.skill_name) = LOWER(:skill_name)
                LIMIT 1
            """), {"rid": role_id, "skill_name": skill_name}).fetchone()
            if already_required:
                return {"status": "error", "message": "Skill already exists for this role"}

            duplicate_pending = conn.execute(text("""
                SELECT request_id
                FROM role_skill_requests
                WHERE role_id = :rid
                  AND requested_by_user_id = :uid
                  AND LOWER(skill_name) = LOWER(:skill_name)
                  AND status = 'Pending'
                LIMIT 1
            """), {"rid": role_id, "uid": user_id, "skill_name": skill_name}).fetchone()
            if duplicate_pending:
                return {"status": "error", "message": "A pending request already exists"}

            row = conn.execute(text("""
                INSERT INTO role_skill_requests
                    (role_id, requested_by_user_id, skill_name, category, reason, status)
                VALUES
                    (:rid, :uid, :skill_name, :category, :reason, 'Pending')
                RETURNING request_id, created_at
            """), {
                "rid": role_id,
                "uid": user_id,
                "skill_name": skill_name,
                "category": (payload.category or "Technical").strip() or "Technical",
                "reason": (payload.reason or "").strip() or None,
            }).fetchone()

            conn.commit()

        return {
            "status": "success",
            "request": {
                "request_id": row[0],
                "role_id": role_id,
                "skill_name": skill_name,
                "category": (payload.category or "Technical").strip() or "Technical",
                "reason": (payload.reason or "").strip(),
                "status": "Pending",
                "created_at": str(row[1]),
            },
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        if role_id not in MEMORY_DB["roles"]:
            return {"status": "error", "message": "Role not found"}
        if any(skill["skill_name"].lower() == skill_name.lower() for skill in MEMORY_DB["role_required_skills"].get(role_id, [])):
            return {"status": "error", "message": "Skill already exists for this role"}
        if any(
            request["role_id"] == role_id
            and request["requested_by_user_id"] == user_id
            and request["skill_name"].lower() == skill_name.lower()
            and request["status"] == "Pending"
            for request in MEMORY_DB["skill_requests"]
        ):
            return {"status": "error", "message": "A pending request already exists"}
        request_id = MEMORY_DB["next_request_id"]
        MEMORY_DB["next_request_id"] += 1
        request = {
            "request_id": request_id,
            "role_id": role_id,
            "role_name": MEMORY_DB["roles"][role_id]["role_name"],
            "requested_by_user_id": user_id,
            "skill_name": skill_name,
            "category": (payload.category or "Technical").strip() or "Technical",
            "reason": (payload.reason or "").strip(),
            "status": "Pending",
            "created_at": "now",
            "reviewed_at": None,
        }
        MEMORY_DB["skill_requests"].append(request)
        return {"status": "success", "request": request}


@app.post("/request-skill")
def request_skill(payload: RequestSkillPayload):
    user_id = get_user_id()
    suggested_skill = re.sub(r"\s+", " ", (payload.suggested_skill or "").strip())
    justification = (payload.justification or "").strip()

    if not suggested_skill:
        return {"status": "error", "message": "Suggested skill is required"}
    if not justification:
        return {"status": "error", "message": "Justification is required"}

    try:
        with db_connection() as conn:
            role = conn.execute(
                text("SELECT role_id FROM job_roles WHERE role_id = :rid"),
                {"rid": payload.role_id},
            ).fetchone()
            if not role:
                return {"status": "error", "message": "Role not found"}

            duplicate = conn.execute(text("""
                SELECT request_id
                FROM skill_requests
                WHERE user_id = :uid
                  AND role_id = :rid
                  AND LOWER(suggested_skill) = LOWER(:skill)
                  AND status = 'pending'
            """), {"uid": user_id, "rid": payload.role_id, "skill": suggested_skill}).fetchone()
            if duplicate:
                return {"status": "error", "message": "A pending request for this skill already exists"}

            row = conn.execute(text("""
                INSERT INTO skill_requests (user_id, role_id, suggested_skill, justification, status)
                VALUES (:uid, :rid, :skill, :justification, 'pending')
                RETURNING request_id, status, created_at
            """), {
                "uid": user_id,
                "rid": payload.role_id,
                "skill": suggested_skill,
                "justification": justification,
            }).fetchone()
            conn.commit()

        return {
            "status": "success",
            "request": {
                "id": row[0],
                "user_id": user_id,
                "role_id": payload.role_id,
                "suggested_skill": suggested_skill,
                "justification": justification,
                "status": row[1],
                "created_at": str(row[2]),
            },
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise

        duplicate = next((
            request for request in MEMORY_DB["skill_requests"]
            if request["requested_by_user_id"] == user_id
            and request["role_id"] == payload.role_id
            and request.get("status", "").lower() == "pending"
            and request["skill_name"].lower() == suggested_skill.lower()
        ), None)
        if duplicate:
            return {"status": "error", "message": "A pending request for this skill already exists"}

        request_id = MEMORY_DB["next_request_id"]
        MEMORY_DB["next_request_id"] += 1
        row = {
            "request_id": request_id,
            "requested_by_user_id": user_id,
            "role_id": payload.role_id,
            "role_name": MEMORY_DB["roles"].get(payload.role_id, {}).get("role_name", f"Role {payload.role_id}"),
            "skill_name": suggested_skill,
            "suggested_skill": suggested_skill,
            "justification": justification,
            "reason": justification,
            "status": "pending",
            "created_at": "now",
        }
        MEMORY_DB["skill_requests"].append(row)
        return {"status": "success", "request": row}


@app.get("/roles/{role_id}/skill-requests/mine")
def get_my_role_skill_requests(role_id: int):
    user_id = get_user_id()
    try:
        with db_connection() as conn:
            rows = conn.execute(text("""
                SELECT request_id, skill_name, COALESCE(category, 'Technical'), COALESCE(reason, ''),
                       status, created_at, reviewed_at
                FROM role_skill_requests
                WHERE role_id = :rid AND requested_by_user_id = :uid
                ORDER BY request_id DESC
            """), {"rid": role_id, "uid": user_id}).fetchall()

        return {
            "role_id": role_id,
            "requests": [
                {
                    "request_id": row[0],
                    "skill_name": row[1],
                    "category": row[2],
                    "reason": row[3],
                    "status": row[4],
                    "created_at": str(row[5]),
                    "reviewed_at": str(row[6]) if row[6] else None,
                }
                for row in rows
            ],
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        return {"role_id": role_id, "requests": _memory_request_history(role_id, only_mine=True)}


@app.get("/admin/skill-requests")
def get_admin_skill_requests(
    status: str = Query(default="Pending"),
    role_id: int | None = Query(default=None),
):
    requested_status = (status or "Pending").strip().lower()
    try:
        with db_connection() as conn:
            filters = []
            params = {}
            if role_id is not None:
                filters.append("sr.role_id = :rid")
                params["rid"] = role_id
            if requested_status != "all":
                filters.append("LOWER(sr.status::text) = :status")
                params["status"] = requested_status

            where_clause = f"WHERE {' AND '.join(filters)}" if filters else ""
            rows = conn.execute(text(f"""
                SELECT sr.request_id, sr.role_id, jr.role_name, sr.suggested_skill,
                       COALESCE(sr.justification, ''), sr.status::text, sr.created_at,
                       sr.reviewed_at, sr.user_id
                FROM skill_requests sr
                JOIN job_roles jr ON jr.role_id = sr.role_id
                {where_clause}
                ORDER BY sr.request_id DESC
            """), params).fetchall()

        return {
            "requests": [
                {
                    "request_id": row[0],
                    "id": row[0],
                    "role_id": row[1],
                    "role_name": row[2],
                    "skill_name": row[3],
                    "suggested_skill": row[3],
                    "category": "Technical",
                    "reason": row[4],
                    "justification": row[4],
                    "status": str(row[5]).lower(),
                    "created_at": str(row[6]),
                    "reviewed_at": str(row[7]) if row[7] else None,
                    "requested_by_user_id": row[8],
                }
                for row in rows
            ]
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        requests = list(MEMORY_DB["skill_requests"])
        if role_id is not None:
            requests = [request for request in requests if request["role_id"] == role_id]
        if requested_status != "all":
            requests = [request for request in requests if str(request.get("status", "")).lower() == requested_status]
        requests.sort(key=lambda row: row["request_id"], reverse=True)
        return {
            "requests": [
                {
                    **request,
                    "id": request["request_id"],
                    "suggested_skill": request.get("suggested_skill", request.get("skill_name", "")),
                    "justification": request.get("justification", request.get("reason", "")),
                    "status": str(request.get("status", "")).lower(),
                }
                for request in requests
            ]
        }


@app.post("/admin/skill-requests/{request_id}/approve")
def approve_skill_request(request_id: int, payload: AdminReviewRequestPayload):
    reviewer_id = get_user_id()
    required_level = _sanitize_required_level(payload.required_level)

    try:
        with db_connection() as conn:
            req = conn.execute(text("""
                SELECT role_id, skill_name, COALESCE(category, 'Technical'), status
                FROM role_skill_requests
                WHERE request_id = :rid
            """), {"rid": request_id}).fetchone()
            if not req:
                return {"status": "error", "message": "Request not found"}
            if req[3] != "Pending":
                return {"status": "error", "message": "Only pending requests can be approved"}

            skill_id = _resolve_skill_id(conn, req[1], req[2])

            conn.execute(text("""
                INSERT INTO role_required_skills (role_id, skill_id, required_level)
                SELECT :role_id, :skill_id, :required_level
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM role_required_skills
                    WHERE role_id = :role_id AND skill_id = :skill_id
                )
            """), {
                "role_id": req[0],
                "skill_id": skill_id,
                "required_level": required_level,
            })

            conn.execute(text("""
                UPDATE role_skill_requests
                SET
                    status = 'Approved',
                    approved_skill_id = :skill_id,
                    reviewed_by_user_id = :reviewer_id,
                    reviewed_at = NOW()
                WHERE request_id = :request_id
            """), {
                "skill_id": skill_id,
                "reviewer_id": reviewer_id,
                "request_id": request_id,
            })

            conn.commit()

        return {
            "status": "success",
            "request_id": request_id,
            "required_level": required_level,
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        for request in MEMORY_DB["skill_requests"]:
            if request["request_id"] == request_id:
                if request["status"] != "Pending":
                    return {"status": "error", "message": "Only pending requests can be approved"}
                skill_id = _memory_resolve_skill(request["skill_name"], request["category"])
                skills = MEMORY_DB["role_required_skills"].setdefault(request["role_id"], [])
                if not any(skill["skill_id"] == skill_id for skill in skills):
                    skills.append({
                        "skill_id": skill_id,
                        "skill_name": MEMORY_DB["skills"][skill_id]["skill_name"],
                        "category": MEMORY_DB["skills"][skill_id]["category"],
                        "required_level": required_level,
                    })
                request["status"] = "Approved"
                request["reviewed_at"] = "now"
                return {"status": "success", "request_id": request_id, "required_level": required_level}
        return {"status": "error", "message": "Request not found"}


@app.patch("/admin/approve-skill/{request_id}")
def approve_skill_request_v2(request_id: int):
    try:
        with db_connection() as conn:
            req = conn.execute(text("""
                SELECT request_id, role_id, suggested_skill, status
                FROM skill_requests
                WHERE request_id = :rid
            """), {"rid": request_id}).fetchone()
            if not req:
                return {"status": "error", "message": "Skill request not found"}
            if str(req[3]).lower() != "pending":
                return {"status": "error", "message": "Only pending requests can be approved"}

            conn.execute(text("""
                UPDATE job_roles
                SET required_skills = CASE
                    WHEN NOT (:skill = ANY(COALESCE(required_skills, '{}')))
                    THEN array_append(COALESCE(required_skills, '{}'), :skill)
                    ELSE COALESCE(required_skills, '{}')
                END
                WHERE role_id = :role_id
            """), {"skill": req[2], "role_id": req[1]})

            conn.execute(text("""
                UPDATE skill_requests
                SET status = 'approved', reviewed_at = NOW()
                WHERE request_id = :rid
            """), {"rid": request_id})
            conn.commit()

        return {"status": "success", "request_id": request_id, "suggested_skill": req[2]}
    except Exception as exc:
        if not _db_unavailable(exc):
            raise

        for request in MEMORY_DB["skill_requests"]:
            if request["request_id"] != request_id:
                continue
            if str(request.get("status", "")).lower() != "pending":
                return {"status": "error", "message": "Only pending requests can be approved"}
            role = MEMORY_DB["roles"].setdefault(request["role_id"], {"role_id": request["role_id"], "role_name": f"Role {request['role_id']}", "required_skills": []})
            required_skills = role.setdefault("required_skills", [])
            if request["skill_name"] not in required_skills:
                required_skills.append(request["skill_name"])
            request["status"] = "approved"
            request["reviewed_at"] = "now"
            return {"status": "success", "request_id": request_id, "suggested_skill": request["skill_name"]}

        return {"status": "error", "message": "Skill request not found"}


@app.post("/admin/skill-requests/{request_id}/reject")
def reject_skill_request(request_id: int):
    reviewer_id = get_user_id()
    try:
        with db_connection() as conn:
            req = conn.execute(text("""
                SELECT request_id, status
                FROM role_skill_requests
                WHERE request_id = :rid
            """), {"rid": request_id}).fetchone()
            if not req:
                return {"status": "error", "message": "Request not found"}
            if req[1] != "Pending":
                return {"status": "error", "message": "Only pending requests can be rejected"}

            conn.execute(text("""
                UPDATE role_skill_requests
                SET
                    status = 'Rejected',
                    reviewed_by_user_id = :reviewer_id,
                    reviewed_at = NOW()
                WHERE request_id = :request_id
            """), {
                "reviewer_id": reviewer_id,
                "request_id": request_id,
            })

            conn.commit()

        return {
            "status": "success",
            "request_id": request_id,
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        for request in MEMORY_DB["skill_requests"]:
            if request["request_id"] == request_id:
                if request["status"] != "Pending":
                    return {"status": "error", "message": "Only pending requests can be rejected"}
                request["status"] = "Rejected"
                request["reviewed_at"] = "now"
                return {"status": "success", "request_id": request_id}
        return {"status": "error", "message": "Request not found"}


@app.patch("/admin/reject-skill/{request_id}")
def reject_skill_request_v2(request_id: int):
    try:
        with db_connection() as conn:
            row = conn.execute(text("""
                SELECT request_id, status
                FROM skill_requests
                WHERE request_id = :rid
            """), {"rid": request_id}).fetchone()
            if not row:
                return {"status": "error", "message": "Skill request not found"}
            if str(row[1]).lower() != "pending":
                return {"status": "error", "message": "Only pending requests can be rejected"}

            conn.execute(text("""
                UPDATE skill_requests
                SET status = 'rejected', reviewed_at = NOW()
                WHERE request_id = :rid
            """), {"rid": request_id})
            conn.commit()
        return {"status": "success", "request_id": request_id}
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        for request in MEMORY_DB["skill_requests"]:
            if request["request_id"] == request_id:
                if str(request.get("status", "")).lower() != "pending":
                    return {"status": "error", "message": "Only pending requests can be rejected"}
                request["status"] = "rejected"
                request["reviewed_at"] = "now"
                return {"status": "success", "request_id": request_id}
        return {"status": "error", "message": "Skill request not found"}


@app.get("/role-skills/{role_id}")
def get_role_skills(role_id: int):
    user_id = get_user_id()

    required_level_map = {
        "Beginner": 40, "Intermediate": 70, "Advanced": 90, "Expert": 100,
    }
    user_level_map = {
        "Verified": 75, "Beginner": 30, "Intermediate": 60, "Advanced": 85, "Expert": 100,
    }

    try:
        with db_connection() as conn:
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
                    "skill": row[0],
                    "target": required_level_map.get(row[1] or "Intermediate", 70),
                    "current": user_level_map.get(row[2], 0) if row[2] else 0,
                }
                for row in result
            ]
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        user_skill_map = {row["skill_name"].lower(): row for row in _memory_user_skill_rows(user_id)}
        return {
            "role_id": role_id,
            "skills": [
                {
                    "skill": skill["skill_name"],
                    "target": required_level_map.get(skill["required_level"] or "Intermediate", 70),
                    "current": user_level_map.get(user_skill_map.get(skill["skill_name"].lower(), {}).get("proficiency_level"), 0)
                    if user_skill_map.get(skill["skill_name"].lower())
                    else 0,
                }
                for skill in sorted(MEMORY_DB["role_required_skills"].get(role_id, []), key=lambda row: row["skill_name"])
            ],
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

    try:
        with db_connection() as conn:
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
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        user = _memory_profile(user_id)
        return {
            "name": user["full_name"],
            "email": user["email"],
            "title": user["title"],
            "location": user["location"],
            "bio": user["bio"],
        }


# ---------- SAVE PROFILE ----------
@app.post("/profile")
def save_profile(profile: ProfileUpdate):

    user_id = 1

    try:
        with db_connection() as conn:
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
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        MEMORY_DB["profiles"][user_id] = {
            "full_name": profile.name,
            "email": profile.email,
            "title": profile.title,
            "location": profile.location,
            "bio": profile.bio,
            "portfolio_slug": profile.name.lower().replace(" ", "-"),
        }
        return {"status": "saved"}


@app.get("/portfolio")
def get_portfolio():
    user_id = 1
    try:
        with db_connection() as conn:
            user = conn.execute(text("""
                SELECT full_name, email, title, location, bio
                FROM users
                WHERE user_id = :uid
            """), {"uid": user_id}).fetchone()

            skills = conn.execute(text("""
                SELECT s.skill_name, us.verified_by_certificate
                FROM user_skills us
                JOIN skills s ON s.skill_id = us.skill_id
                WHERE us.user_id = :uid
                ORDER BY s.skill_name
            """), {"uid": user_id}).fetchall()

            certs = conn.execute(text("""
                SELECT certificate_title, issuer
                FROM certificates
                WHERE user_id = :uid
                ORDER BY certificate_id DESC
                LIMIT 10
            """), {"uid": user_id}).fetchall()

        return {
            "name": user[0] if user else "SkillArc User",
            "email": user[1] if user else "",
            "title": user[2] if user else "",
            "location": user[3] if user else "",
            "bio": user[4] if user else "",
            "skills": [
                {"name": row[0], "verified": bool(row[1])}
                for row in skills
            ],
            "certificates": [
                {
                    "title": row[0],
                    "platform": row[1] or "NPTEL",
                    "date": "",
                }
                for row in certs
            ],
        }
    except Exception as exc:
        if not _db_unavailable(exc):
            raise
        user = _memory_profile(user_id)
        return {
            "name": user["full_name"],
            "email": user["email"],
            "title": user["title"],
            "location": user["location"],
            "bio": user["bio"],
            "skills": [
                {"name": row["skill_name"], "verified": row["verified_by_certificate"]}
                for row in _memory_user_skill_rows(user_id)
            ],
            "certificates": [
                {"title": cert["certificate_title"], "platform": cert["issuer"], "date": ""}
                for cert in sorted(MEMORY_DB["certificates"], key=lambda item: item["certificate_id"], reverse=True)[:10]
            ],
        }
