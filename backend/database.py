from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

DATABASE_URL = "postgresql+psycopg2://postgres.yjqtllgfhsvcexbulqmx:skillarc-123@aws-1-ap-southeast-2.pooler.supabase.com:5432/postgres"

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,      # checks if connection is alive
    pool_recycle=300,        # recreates connection every 5 minutes
    pool_size=5,
    max_overflow=10
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
