import os
from pathlib import Path

from sqlalchemy import ForeignKey, String, create_engine
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker


def _load_env_file() -> None:
    candidates = [
        Path.cwd() / ".env",
        Path(__file__).resolve().parent / ".env",
        Path(__file__).resolve().parent.parent / ".env",
    ]

    for env_path in candidates:
        if not env_path.exists():
            continue

        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue

            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))
        break


_load_env_file()

DATABASE_URL = (
    os.getenv("DATABASE_URL")
    or os.getenv("SUPABASE_DB_URL")
    or os.getenv("SUPABASE_DATABASE_URL")
)
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")


def get_database_url() -> str | None:
    return DATABASE_URL


def get_supabase_settings() -> dict[str, str | None]:
    return {
        "url": SUPABASE_URL,
        "anon_key": SUPABASE_ANON_KEY,
        "service_role_key": SUPABASE_SERVICE_ROLE_KEY,
        "database_url": DATABASE_URL,
    }


engine = (
    create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        pool_recycle=300,
        pool_size=5,
        max_overflow=10,
    )
    if DATABASE_URL
    else None
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine) if engine else None


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column("user_id", primary_key=True)
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    target_role_id: Mapped[int | None] = mapped_column(ForeignKey("job_roles.role_id"), nullable=True)
    verified_skills: Mapped[list[str]] = mapped_column(ARRAY(String), default=list, nullable=False)

    target_role: Mapped["JobRole | None"] = relationship("JobRole", back_populates="users")
    skill_requests: Mapped[list["SkillRequest"]] = relationship("SkillRequest", back_populates="user")


class JobRole(Base):
    __tablename__ = "job_roles"

    id: Mapped[int] = mapped_column("role_id", primary_key=True)
    role_name: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    required_skills: Mapped[list[str]] = mapped_column(ARRAY(String), default=list, nullable=False)

    users: Mapped[list[User]] = relationship("User", back_populates="target_role")
    skill_requests: Mapped[list["SkillRequest"]] = relationship("SkillRequest", back_populates="role")


class SkillRequest(Base):
    __tablename__ = "skill_requests"

    id: Mapped[int] = mapped_column("request_id", primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"), nullable=False)
    role_id: Mapped[int] = mapped_column(ForeignKey("job_roles.role_id"), nullable=False)
    suggested_skill: Mapped[str] = mapped_column(String, nullable=False)
    justification: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, default="pending")

    user: Mapped[User] = relationship("User", back_populates="skill_requests")
    role: Mapped[JobRole] = relationship("JobRole", back_populates="skill_requests")
