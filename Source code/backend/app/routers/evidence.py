from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas, database

router = APIRouter()

@router.get("/", response_model=List[schemas.EvidenceResponse])
def get_all_evidence(db: Session = Depends(database.get_db)):
    evidence = db.query(models.Evidence).order_by(models.Evidence.timestamp.desc()).all()
    return evidence

@router.get("/session/{session_id}", response_model=List[schemas.EvidenceResponse])
def get_session_evidence(session_id: int, db: Session = Depends(database.get_db)):
    evidence = db.query(models.Evidence).filter(models.Evidence.session_id == session_id).order_by(models.Evidence.timestamp.desc()).all()
    return evidence
