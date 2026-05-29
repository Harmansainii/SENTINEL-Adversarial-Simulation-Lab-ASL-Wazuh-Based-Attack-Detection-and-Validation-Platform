from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas, database
from ..services.wazuh_client import wazuh_client
import asyncio
from datetime import datetime, timedelta

router = APIRouter()

@router.post("/poll/{session_id}")
async def poll_alerts(session_id: int, db: Session = Depends(database.get_db)):
    session = db.query(models.Session).filter(models.Session.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    expected_rules = [r.rule_id for r in session.expected_rules]
    # Look back 2 hours to catch attacks run just before the session was initialized/synced
    time_start = (session.start_time or datetime.utcnow()) - timedelta(hours=2)
    
    # Fetch alerts
    fetched_alerts = await wazuh_client.get_alerts(time_start, expected_rules)
    
    # Fetch existing alerts to deduplicate
    existing_alerts = db.query(models.Alert).filter(models.Alert.session_id == session_id).all()
    existing_keys = {(a.rule_id, a.timestamp.isoformat(), a.agent) for a in existing_alerts}
    
    saved_alerts = []
    for alert_data in fetched_alerts:
        alert_timestamp = alert_data["timestamp"]
        # Deduplication check
        key = (alert_data["rule_id"], alert_timestamp.isoformat(), alert_data["agent"])
        if key in existing_keys:
            continue
            
        alert = models.Alert(
            session_id=session_id,
            rule_id=alert_data["rule_id"],
            description=alert_data["description"],
            level=alert_data["level"],
            timestamp=alert_timestamp,
            agent=alert_data["agent"]
        )
        db.add(alert)
        saved_alerts.append(alert)
        existing_keys.add(key)
        
    db.commit()
    return {"message": f"Polled and saved {len(saved_alerts)} alerts."}

@router.get("/", response_model=List[schemas.AlertResponse])
def get_all_alerts(db: Session = Depends(database.get_db)):
    return db.query(models.Alert).all()

@router.get("/{session_id}", response_model=List[schemas.AlertResponse])
def get_alerts(session_id: int, db: Session = Depends(database.get_db)):
    alerts = db.query(models.Alert).filter(models.Alert.session_id == session_id).all()
    return alerts

