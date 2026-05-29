from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas, database

router = APIRouter()

@router.post("/{session_id}", response_model=schemas.ExpectedRuleResponse)
def add_expected_rule(session_id: int, rule: schemas.ExpectedRuleCreate, db: Session = Depends(database.get_db)):
    session = db.query(models.Session).filter(models.Session.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    db_rule = models.ExpectedRule(**rule.model_dump(), session_id=session_id)
    db.add(db_rule)
    db.commit()
    db.refresh(db_rule)
    return db_rule

@router.get("/{session_id}", response_model=List[schemas.ExpectedRuleResponse])
def get_expected_rules(session_id: int, db: Session = Depends(database.get_db)):
    rules = db.query(models.ExpectedRule).filter(models.ExpectedRule.session_id == session_id).all()
    return rules

@router.put("/rule/{rule_id}", response_model=schemas.ExpectedRuleResponse)
def update_expected_rule(rule_id: int, rule_data: schemas.ExpectedRuleCreate, db: Session = Depends(database.get_db)):
    db_rule = db.query(models.ExpectedRule).filter(models.ExpectedRule.id == rule_id).first()
    if not db_rule:
        raise HTTPException(status_code=404, detail="Expected rule not found")
    
    for key, value in rule_data.model_dump().items():
        setattr(db_rule, key, value)
    
    db.commit()
    db.refresh(db_rule)
    return db_rule

@router.delete("/rule/{rule_id}")
def delete_expected_rule(rule_id: int, db: Session = Depends(database.get_db)):
    db_rule = db.query(models.ExpectedRule).filter(models.ExpectedRule.id == rule_id).first()
    if not db_rule:
        raise HTTPException(status_code=404, detail="Expected rule not found")
    
    db.delete(db_rule)
    db.commit()
    return {"message": "Expected rule deleted successfully"}
