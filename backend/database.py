import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Locally: SQLite file, zero setup. In production: set DATABASE_URL to a
# real Postgres connection string (Render and most hosts inject this
# automatically once you attach a database, or you paste it in manually).
_database_url = os.environ.get("DATABASE_URL", "sqlite:///./data/moneymap.db")

# Some providers hand out "postgres://" URLs, but SQLAlchemy 2.x requires
# the explicit "postgresql://" form — normalize it so either works.
if _database_url.startswith("postgres://"):
    _database_url = _database_url.replace("postgres://", "postgresql://", 1)

_connect_args = {"check_same_thread": False} if _database_url.startswith("sqlite") else {}

engine = create_engine(_database_url, connect_args=_connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
