from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base, SessionLocal
from .seed import seed_database
from . import models

# Create tables with database readiness retry loop
import time
from sqlalchemy.exc import OperationalError

db_connected = False
retries = 15
while not db_connected and retries > 0:
    try:
        Base.metadata.create_all(bind=engine)
        db_connected = True
    except OperationalError as e:
        retries -= 1
        print(f"Database not ready yet, retrying in 2 seconds... ({retries} retries left)")
        time.sleep(2)

if not db_connected:
    raise RuntimeError("Failed to establish connection to database.")

# Seed database with presentation demo data
db = SessionLocal()
try:
    seed_database(db)
finally:
    db.close()

app = FastAPI(title="SENTINEL ASL API")

# Configure CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to SENTINEL ASL API"}

from .routers import auth, sessions, rules, alerts, validate, reports, mitre, config, evidence, verdicts

app.include_router(auth.router, prefix="/auth", tags=["Auth"])
app.include_router(sessions.router, prefix="/sessions", tags=["Sessions"])
app.include_router(rules.router, prefix="/rules", tags=["Rules"])
app.include_router(alerts.router, prefix="/alerts", tags=["Alerts"])
app.include_router(validate.router, prefix="/validate", tags=["Validate"])
app.include_router(reports.router, prefix="/reports", tags=["Reports"])
app.include_router(mitre.router, prefix="/mitre", tags=["MITRE"])
app.include_router(config.router, prefix="/config", tags=["Config"])
app.include_router(evidence.router, prefix="/evidence", tags=["Evidence"])
app.include_router(verdicts.router, prefix="/verdicts", tags=["Verdicts"])
