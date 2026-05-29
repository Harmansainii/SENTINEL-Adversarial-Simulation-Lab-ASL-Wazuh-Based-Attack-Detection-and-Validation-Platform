from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas, database

router = APIRouter()

@router.get("/", response_model=List[schemas.VerdictResponse])
def get_all_verdicts(db: Session = Depends(database.get_db)):
    verdicts = db.query(models.Verdict).order_by(models.Verdict.id.desc()).all()
    return verdicts
