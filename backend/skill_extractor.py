"""
skill_extractor.py
------------------
Universal certificate skill extractor. Works for:
  - Great Learning, NPTEL, HackerRank, Coursera, Udemy,
    LinkedIn Learning, edX, Simplilearn, and more.

Strategy:
  1. Extract text from PDF (pdfplumber → pypdf → Tesseract OCR)
  2. Extract the course title from the text
  3. Scan the ENTIRE extracted text + title for known skill tokens
     using a comprehensive master skill dictionary
  4. Apply platform-specific bonus skills (e.g. NPTEL Java → OOP)
  5. Fallback to filename scanning if PDF yields nothing
"""

import io
import json
import os
import re
from urllib import error, request
import pdfplumber
import pytesseract
from pdf2image import convert_from_bytes
from pypdf import PdfReader

# Windows: set your tesseract path
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"


# ─────────────────────────────────────────────────────────────────────────
# MASTER SKILL TOKEN DICTIONARY
# Key   = token to search for (lowercase)
# Value = (canonical skill name, category)
#
# Sorted longest-first so "machine learning" matches before "machine"
# ─────────────────────────────────────────────────────────────────────────

_RAW_SKILLS = [
    # ── Web / Frontend ──────────────────────────────────────────────────
    ("front end development",       "Frontend Development",      "Web Development"),
    ("frontend development",        "Frontend Development",      "Web Development"),
    ("back end development",        "Backend Development",       "Web Development"),
    ("backend development",         "Backend Development",       "Web Development"),
    ("full stack",                  "Full Stack Development",    "Web Development"),
    ("web development",             "Web Development",           "Web Development"),
    ("html5",                       "HTML",                      "Web Development"),
    ("html",                        "HTML",                      "Web Development"),
    ("css3",                        "CSS",                       "Web Development"),
    ("css",                         "CSS",                       "Web Development"),
    ("bootstrap",                   "Bootstrap",                 "Web Development"),
    ("tailwind",                    "Tailwind CSS",              "Web Development"),
    ("javascript",                  "JavaScript",                "Programming Languages"),
    ("typescript",                  "TypeScript",                "Programming Languages"),
    ("react.js",                    "React",                     "Web Development"),
    ("reactjs",                     "React",                     "Web Development"),
    ("react",                       "React",                     "Web Development"),
    ("angular",                     "Angular",                   "Web Development"),
    ("vue.js",                      "Vue.js",                    "Web Development"),
    ("vuejs",                       "Vue.js",                    "Web Development"),
    ("next.js",                     "Next.js",                   "Web Development"),
    ("node.js",                     "Node.js",                   "Web Development"),
    ("nodejs",                      "Node.js",                   "Web Development"),
    ("express",                     "Express.js",                "Web Development"),
    ("django",                      "Django",                    "Web Development"),
    ("flask",                       "Flask",                     "Web Development"),
    ("fastapi",                     "FastAPI",                   "Web Development"),
    ("spring boot",                 "Spring Boot",               "Web Development"),
    ("rest api",                    "REST API",                  "Web Development"),
    ("graphql",                     "GraphQL",                   "Web Development"),

    # ── Programming Languages ────────────────────────────────────────────
    ("python",                      "Python",                    "Programming Languages"),
    ("java",                        "Java",                      "Programming Languages"),
    ("c programming",               "C Language",                "Programming Languages"),
    ("c language",                  "C Language",                "Programming Languages"),
    ("c++",                         "C++",                       "Programming Languages"),
    ("c#",                          "C#",                        "Programming Languages"),
    ("r programming",               "R Programming",             "Programming Languages"),
    ("golang",                      "Go",                        "Programming Languages"),
    ("swift",                       "Swift",                     "Programming Languages"),
    ("kotlin",                      "Kotlin",                    "Programming Languages"),
    ("scala",                       "Scala",                     "Programming Languages"),
    ("ruby",                        "Ruby",                      "Programming Languages"),
    ("php",                         "PHP",                       "Programming Languages"),
    ("matlab",                      "MATLAB",                    "Programming Languages"),
    ("shell scripting",             "Shell Scripting",           "Programming Languages"),
    ("bash",                        "Bash",                      "Programming Languages"),
    ("object oriented",             "Object Oriented Programming","Programming Languages"),
    ("oop",                         "Object Oriented Programming","Programming Languages"),
    ("data structures",             "Data Structures",           "Programming Languages"),
    ("algorithms",                  "Algorithms",                "Programming Languages"),

    # ── Data Science / ML / AI ───────────────────────────────────────────
    ("machine learning",            "Machine Learning",          "Data Science & ML"),
    ("deep learning",               "Deep Learning",             "Data Science & ML"),
    ("neural network",              "Neural Networks",           "Data Science & ML"),
    ("natural language processing", "NLP",                       "Data Science & ML"),
    ("nlp",                         "NLP",                       "Data Science & ML"),
    ("computer vision",             "Computer Vision",           "Data Science & ML"),
    ("data science",                "Data Science",              "Data Science & ML"),
    ("data analysis",               "Data Analysis",             "Data Science & ML"),
    ("data analytics",              "Data Analysis",             "Data Science & ML"),
    ("data mining",                 "Data Mining",               "Data Science & ML"),
    ("data visualization",          "Data Visualization",        "Data Science & ML"),
    ("business analytics",          "Business Analytics",        "Data Science & ML"),
    ("predictive modeling",         "Machine Learning",          "Data Science & ML"),
    ("reinforcement learning",      "Reinforcement Learning",    "Data Science & ML"),
    ("generative ai",               "Generative AI",             "Data Science & ML"),
    ("large language model",        "Large Language Models",     "Data Science & ML"),
    ("prompt engineering",          "Prompt Engineering",        "Data Science & ML"),
    ("tensorflow",                  "TensorFlow",                "AI Frameworks & Tools"),
    ("pytorch",                     "PyTorch",                   "AI Frameworks & Tools"),
    ("keras",                       "Keras",                     "AI Frameworks & Tools"),
    ("scikit-learn",                "Scikit-learn",              "AI Frameworks & Tools"),
    ("scikit learn",                "Scikit-learn",              "AI Frameworks & Tools"),
    ("pandas",                      "Pandas",                    "AI Frameworks & Tools"),
    ("numpy",                       "NumPy",                     "AI Frameworks & Tools"),
    ("matplotlib",                  "Matplotlib",                "AI Frameworks & Tools"),
    ("opencv",                      "OpenCV",                    "AI Frameworks & Tools"),
    ("hugging face",                "Hugging Face",              "AI Frameworks & Tools"),
    ("xgboost",                     "XGBoost",                   "AI Frameworks & Tools"),

    # ── Databases ────────────────────────────────────────────────────────
    ("sql",                         "SQL",                       "Databases"),
    ("mysql",                       "MySQL",                     "Databases"),
    ("postgresql",                  "PostgreSQL",                "Databases"),
    ("mongodb",                     "MongoDB",                   "Databases"),
    ("redis",                       "Redis",                     "Databases"),
    ("sqlite",                      "SQLite",                    "Databases"),
    ("oracle",                      "Oracle",                    "Databases"),
    ("firebase",                    "Firebase",                  "Databases"),
    ("dynamodb",                    "DynamoDB",                  "Databases"),
    ("database management",         "Database Management",       "Databases"),
    ("database design",             "Database Design",           "Databases"),
    ("nosql",                       "NoSQL",                     "Databases"),

    # ── Cloud / DevOps ───────────────────────────────────────────────────
    ("amazon web services",         "AWS",                       "Cloud & DevOps"),
    ("aws",                         "AWS",                       "Cloud & DevOps"),
    ("microsoft azure",             "Azure",                     "Cloud & DevOps"),
    ("azure",                       "Azure",                     "Cloud & DevOps"),
    ("google cloud",                "Google Cloud",              "Cloud & DevOps"),
    ("gcp",                         "Google Cloud",              "Cloud & DevOps"),
    ("cloud computing",             "Cloud Computing",           "Cloud & DevOps"),
    ("docker",                      "Docker",                    "Cloud & DevOps"),
    ("kubernetes",                  "Kubernetes",                "Cloud & DevOps"),
    ("jenkins",                     "Jenkins",                   "Cloud & DevOps"),
    ("terraform",                   "Terraform",                 "Cloud & DevOps"),
    ("devops",                      "DevOps",                    "Cloud & DevOps"),
    ("ci/cd",                       "CI/CD",                     "Cloud & DevOps"),
    ("linux",                       "Linux",                     "Cloud & DevOps"),
    ("microservices",               "Microservices",             "Cloud & DevOps"),

    # ── Cybersecurity ─────────────────────────────────────────────────────
    ("cybersecurity",               "Cybersecurity",             "Cybersecurity"),
    ("cyber security",              "Cybersecurity",             "Cybersecurity"),
    ("ethical hacking",             "Ethical Hacking",           "Cybersecurity"),
    ("penetration testing",         "Penetration Testing",       "Cybersecurity"),
    ("network security",            "Network Security",          "Cybersecurity"),
    ("information security",        "Cybersecurity",             "Cybersecurity"),
    ("cryptography",                "Cryptography",              "Cybersecurity"),
    ("privacy and security",        "Cybersecurity",             "Cybersecurity"),
    ("security",                    "Cybersecurity",             "Cybersecurity"),

    # ── Networking ───────────────────────────────────────────────────────
    ("computer network",            "Computer Networks",         "Networking"),
    ("networking",                  "Networking",                "Networking"),
    ("tcp/ip",                      "TCP/IP",                    "Networking"),
    ("cisco",                       "Cisco",                     "Networking"),

    # ── Mathematics / Statistics ─────────────────────────────────────────
    ("statistics",                  "Statistics",                "Mathematics & Statistics"),
    ("probability",                 "Probability",               "Mathematics & Statistics"),
    ("linear algebra",              "Linear Algebra",            "Mathematics & Statistics"),
    ("calculus",                    "Calculus",                  "Mathematics & Statistics"),
    ("mathematics",                 "Mathematics",               "Mathematics & Statistics"),

    # ── Version Control ───────────────────────────────────────────────────
    ("git",                         "Git",                       "Version Control & Collaboration"),
    ("github",                      "GitHub",                    "Version Control & Collaboration"),
    ("agile",                       "Agile",                     "Version Control & Collaboration"),
    ("scrum",                       "Scrum",                     "Version Control & Collaboration"),

    # ── Mobile ───────────────────────────────────────────────────────────
    ("android",                     "Android Development",       "Mobile Development"),
    ("ios development",             "iOS Development",           "Mobile Development"),
    ("react native",                "React Native",              "Mobile Development"),
    ("flutter",                     "Flutter",                   "Mobile Development"),

    # ── Design ───────────────────────────────────────────────────────────
    ("ui design",                   "UI Design",                 "Design & UX"),
    ("ux design",                   "UX Design",                 "Design & UX"),
    ("figma",                       "Figma",                     "Design & UX"),
    ("graphic design",              "Graphic Design",            "Design & UX"),

    # ── Business / Soft Skills ────────────────────────────────────────────
    ("project management",          "Project Management",        "Project Management"),
    ("communication",               "Communication",             "Soft Skills"),
    ("leadership",                  "Leadership",                "Soft Skills"),
    ("digital marketing",           "Digital Marketing",         "Business & Finance"),
    ("excel",                       "Excel",                     "Business & Finance"),
    ("tableau",                     "Tableau",                   "Data Science & ML"),
    ("power bi",                    "Power BI",                  "Data Science & ML"),

    # ── Emerging Tech ─────────────────────────────────────────────────────
    ("blockchain",                  "Blockchain",                "Domain Specific"),
    ("iot",                         "Internet of Things",        "Embedded & IoT"),
    ("internet of things",          "Internet of Things",        "Embedded & IoT"),
    ("robotics",                    "Robotics",                  "Domain Specific"),
    ("embedded",                    "Embedded Systems",          "Embedded & IoT"),
    ("arduino",                     "Arduino",                   "Embedded & IoT"),
]

# Build sorted lookup (longest token first to avoid partial matches)
SKILL_TOKENS = sorted(_RAW_SKILLS, key=lambda x: len(x[0]), reverse=True)


# ─────────────────────────────────────────────────────────────────────────
# PLATFORM-SPECIFIC BONUS SKILLS
# When a platform + course combination implies extra skills not in the title
# ─────────────────────────────────────────────────────────────────────────

PLATFORM_BONUS = {
    "nptel": {
        "java":    [("Object Oriented Programming", "Programming Languages"), ("Data Structures", "Programming Languages")],
        "python":  [("Data Structures", "Programming Languages")],
        "data science": [("Statistics", "Mathematics & Statistics"), ("Python", "Programming Languages")],
    },
    "hackerrank": {
        "python":     [],
        "java":       [("Object Oriented Programming", "Programming Languages")],
        "javascript": [("Web Development", "Web Development")],
        "sql":        [("Database Management", "Databases")],
        "rest api":   [("REST API", "Web Development")],
    },
    "coursera": {
        "machine learning": [("Python", "Programming Languages"), ("Statistics", "Mathematics & Statistics")],
        "data science":     [("Python", "Programming Languages"), ("Statistics", "Mathematics & Statistics")],
    },
}


# ─────────────────────────────────────────────────────────────────────────
# TEXT EXTRACTION  (3-layer fallback)
# ─────────────────────────────────────────────────────────────────────────

def extract_text_from_pdf(file_bytes: bytes) -> str:
    text = ""

    # Layer 1: pdfplumber
    try:
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                t = page.extract_text()
                if t:
                    text += t + "\n"
    except Exception:
        pass

    # Layer 2: pypdf
    if len(text.strip()) < 30:
        try:
            reader = PdfReader(io.BytesIO(file_bytes))
            for page in reader.pages:
                t = page.extract_text()
                if t:
                    text += t + "\n"
        except Exception:
            pass

    # Layer 3: OCR (for image-based PDFs)
    if len(text.strip()) < 30:
        try:
            images = convert_from_bytes(file_bytes, dpi=200)
            for image in images:
                text += pytesseract.image_to_string(image, lang="eng") + "\n"
        except Exception:
            pass

    return text.strip()


# ─────────────────────────────────────────────────────────────────────────
# PLATFORM DETECTION
# ─────────────────────────────────────────────────────────────────────────

def detect_platform(text: str) -> str:
    text_lower = text.lower()
    platforms = {
        "nptel":        ["nptel", "swayam", "iit", "indian institute of technology"],
        "hackerrank":   ["hackerrank"],
        "great learning": ["great learning", "greatlearning"],
        "coursera":     ["coursera"],
        "udemy":        ["udemy"],
        "linkedin":     ["linkedin learning"],
        "edx":          ["edx"],
        "simplilearn":  ["simplilearn"],
        "google":       ["google career", "google certificate"],
        "microsoft":    ["microsoft learn", "microsoft certified"],
        "aws":          ["amazon web services", "aws certified"],
        "cisco":        ["cisco", "ccna", "ccnp"],
    }
    for platform, keywords in platforms.items():
        if any(kw in text_lower for kw in keywords):
            return platform
    return "unknown"


# ─────────────────────────────────────────────────────────────────────────
# COURSE TITLE EXTRACTION
# ─────────────────────────────────────────────────────────────────────────

_NOISE_PHRASES = [
    "certificate of completion", "certificate of accomplishment",
    "certificate of achievement", "nptel online certification",
    "this certificate is awarded to", "this is to certify that",
    "for successfully completing", "for successfully completing a free online course",
    "presented to", "provided by", "great learning academy",
    "hackerrank", "nptel", "coursera", "udemy", "swayam",
    "indian institute of technology", "iit", "elite",
    "the bearer of this certificate has passed",
    "funded by", "govt of india", "skill india",
    "certificate", "accomplishment", "completion",
    "has successfully completed", "successfully completed",
    "issued to", "awarded to", "this certifies",
]

def extract_course_title(text: str) -> str:
    """Extract the most likely course title line from certificate text."""
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    candidates = []

    for line in lines:
        line_lower = line.lower()
        # Skip noise lines
        if any(noise in line_lower for noise in _NOISE_PHRASES):
            continue
        # Skip URLs
        if re.search(r'https?://', line_lower):
            continue
        # Skip lines with dates, scores, roll numbers
        if re.search(r'\b\d{4}\b|roll no|score|\b\d+%|credits|/\d+', line_lower):
            continue
        # Skip very short or very long lines
        if len(line) < 4 or len(line) > 100:
            continue
        # Skip lines that look like names (2-4 words all caps or title case with no known skill)
        words = line.split()
        if len(words) <= 4 and line.istitle() and not any(
            token in line_lower for token, _, _ in SKILL_TOKENS[:50]
        ):
            continue
        candidates.append(line)

    # Return first good candidate
    for line in candidates[:10]:
        return line

    return ""


# ─────────────────────────────────────────────────────────────────────────
# CORE SKILL SCANNER
# Scans any text for known skill tokens
# ─────────────────────────────────────────────────────────────────────────

def scan_for_skills(text: str) -> list:
    """
    Scans text for every skill token in the master dictionary.
    Uses word-boundary matching. Deduplicates by canonical skill name.
    """
    found = {}   # canonical_name → dict
    text_lower = text.lower()

    for token, skill_name, category in SKILL_TOKENS:
        if skill_name in found:
            continue  # already found a match for this skill
        # Word-boundary aware search
        escaped = re.escape(token)
        pattern = r'(?<![a-z0-9])' + escaped + r'(?![a-z0-9])'
        if re.search(pattern, text_lower):
            found[skill_name] = {"skill_name": skill_name, "category": category}

    return list(found.values())


def normalize_skill_name(skill_name: str) -> str:
    return re.sub(r"\s+", " ", (skill_name or "").strip())


def build_gemini_skill_prompt(certificate_text: str, filename: str) -> str:
    return f"""
You extract technical skills from course completion certificates.
Return only a JSON array of strings. No markdown. No explanation.

Rules:
- Focus on technical skills, tools, frameworks, platforms, and domain capabilities.
- Normalize synonyms to the broader employability skill when appropriate.
- Example: Pandas + NumPy can imply Data Analysis.
- Deduplicate.
- Keep the list concise and job-relevant.

Filename: {filename}
Certificate text:
{certificate_text[:12000]}
""".strip()


def _semantic_enrichment(skills: list[dict]) -> list[dict]:
    seen = {skill["skill_name"].lower() for skill in skills}

    def add(skill_name: str, category: str) -> None:
        key = skill_name.lower()
        if key not in seen:
            skills.append({"skill_name": skill_name, "category": category})
            seen.add(key)

    if {"pandas", "numpy"}.intersection(seen):
        add("Data Analysis", "Data Science & ML")
    if {"react", "typescript", "javascript"}.intersection(seen):
        add("Frontend Development", "Web Development")
    if {"docker", "kubernetes", "jenkins"}.intersection(seen):
        add("DevOps", "Cloud & DevOps")

    return skills


def extract_skills_with_gemini(certificate_text: str, filename: str) -> list[dict]:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or not certificate_text.strip():
        return []

    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": build_gemini_skill_prompt(certificate_text, filename),
                    }
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
        },
    }

    req = request.Request(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "X-goog-api-key": api_key,
        },
        method="POST",
    )

    try:
        with request.urlopen(req, timeout=25) as response:
            body = json.loads(response.read().decode("utf-8"))
    except (error.URLError, TimeoutError, ValueError):
        return []

    raw_text = ""
    for candidate in body.get("candidates", []):
        content = candidate.get("content", {})
        for part in content.get("parts", []):
            if isinstance(part, dict) and isinstance(part.get("text"), str):
                raw_text = part["text"]
                break
        if raw_text:
            break

    if not raw_text:
        return []

    try:
        parsed = json.loads(raw_text)
    except json.JSONDecodeError:
        return []

    if not isinstance(parsed, list):
        return []

    results = []
    for item in parsed:
        skill_name = normalize_skill_name(item if isinstance(item, str) else str(item))
        if not skill_name:
            continue
        results.append({"skill_name": skill_name, "category": "Technical"})

    return _semantic_enrichment(results)


# ─────────────────────────────────────────────────────────────────────────
# MAIN PIPELINE
# ─────────────────────────────────────────────────────────────────────────

def detect_skills_from_pdf(file_bytes: bytes, filename: str) -> list:
    """
    Full pipeline:
      1. Extract text
      2. Detect platform
      3. Extract course title
      4. Scan title + full text for skills
      5. Add platform bonus skills
      6. Fallback to filename if nothing found
    """
    raw_text = extract_text_from_pdf(file_bytes)
    print(f"[skill_extractor] Extracted {len(raw_text)} chars from '{filename}'")
    print(f"[skill_extractor] Preview: {raw_text[:250]!r}")

    gemini_skills = extract_skills_with_gemini(raw_text, filename)
    if gemini_skills:
        print(f"[skill_extractor] Gemini skills: {[s['skill_name'] for s in gemini_skills]}")
        return gemini_skills

    scan_text = raw_text

    # If PDF text extraction failed, use filename as scan text
    if len(raw_text.strip()) < 20:
        name_clean = re.sub(r'\.[^.]+$', '', filename).replace("_", " ").replace("-", " ")
        scan_text = name_clean
        print(f"[skill_extractor] Using filename as scan text: {scan_text!r}")

    # Detect platform
    platform = detect_platform(scan_text)
    print(f"[skill_extractor] Platform: {platform}")

    # Extract course title
    course_title = extract_course_title(scan_text)
    print(f"[skill_extractor] Course title: {course_title!r}")

    # Scan title first (higher precision), then full text
    skills_from_title = scan_for_skills(course_title) if course_title else []
    skills_from_text  = scan_for_skills(scan_text)

    # Merge: title skills first, then add any extra from full text
    seen = {s["skill_name"] for s in skills_from_title}
    merged = list(skills_from_title)
    for s in skills_from_text:
        if s["skill_name"] not in seen:
            merged.append(s)
            seen.add(s["skill_name"])

    # Add platform bonus skills based on what was found
    for found_skill in list(merged):
        skill_lower = found_skill["skill_name"].lower()
        bonus = PLATFORM_BONUS.get(platform, {}).get(skill_lower, [])
        for bname, bcat in bonus:
            if bname not in seen:
                merged.append({"skill_name": bname, "category": bcat})
                seen.add(bname)

    if merged:
        print(f"[skill_extractor] Found skills: {[s['skill_name'] for s in merged]}")
        return merged

    # Last resort: use filename as skill name
    name_clean = re.sub(r'\.[^.]+$', '', filename).replace("_", " ").replace("-", " ").strip().title()
    print(f"[skill_extractor] Fallback to filename: {name_clean!r}")
    return [{"skill_name": name_clean, "category": "Technical"}]
