from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas, database
from ..services.verdict_engine import VerdictEngine

router = APIRouter()

@router.post("/{session_id}", response_model=schemas.VerdictResponse)
def run_validation(session_id: int, db: Session = Depends(database.get_db)):
    engine = VerdictEngine(db)
    try:
        verdict = engine.validate_session(session_id)
        # Update session status
        session = db.query(models.Session).filter(models.Session.id == session_id).first()
        session.status = models.SessionStatusEnum.completed
        db.commit()
        return verdict
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/{session_id}", response_model=list[schemas.VerdictResponse])
def get_verdicts(session_id: int, db: Session = Depends(database.get_db)):
    verdicts = db.query(models.Verdict).filter(models.Verdict.session_id == session_id).all()
    return verdicts
