from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from .. import models, schemas, database
from ..services.wazuh_client import wazuh_client

router = APIRouter()

@router.get("/", response_model=schemas.WazuhConfigResponse)
def get_config(db: Session = Depends(database.get_db)):
    config = db.query(models.WazuhConfig).order_by(models.WazuhConfig.id.desc()).first()
    if not config:
        # Return default placeholder
        config = models.WazuhConfig(
            id=0,
            api_url="https://172.16.20.62:55000",
            username="admin",
            password="yr0b06biyk2O.P*ALu585QQXPQLpj3t6",
            agent_filter=None,
            enable_mock=True
        )
    return config

@router.post("/", response_model=schemas.WazuhConfigResponse)
def save_config(config_in: schemas.WazuhConfigCreate, db: Session = Depends(database.get_db)):
    # Retrieve existing config to reuse password if not provided
    existing_config = db.query(models.WazuhConfig).order_by(models.WazuhConfig.id.desc()).first()
    password = config_in.password
    if not password and existing_config:
        password = existing_config.password

    config = models.WazuhConfig(
        api_url=config_in.api_url,
        username=config_in.username,
        password=password,
        agent_filter=config_in.agent_filter,
        enable_mock=config_in.enable_mock
    )
    db.add(config)
    db.commit()
    db.refresh(config)
    # Trigger authentication reload in client
    wazuh_client.token = None
    wazuh_client.load_config()
    return config

@router.post("/test")
async def test_config(config_in: schemas.WazuhConfigCreate, db: Session = Depends(database.get_db)):
    password = config_in.password
    if not password:
        existing_config = db.query(models.WazuhConfig).order_by(models.WazuhConfig.id.desc()).first()
        if existing_config:
            password = existing_config.password

    success, message = await wazuh_client.test_connection(
        api_url=config_in.api_url,
        user=config_in.username,
        password=password
    )
    if not success:
        return {"success": False, "message": message}
    return {"success": True, "message": message}

@router.get("/status")
async def get_connection_status():
    # If not authenticated, attempt a single quick check
    if not wazuh_client.token:
        await wazuh_client.authenticate(retries=1)
    
    return {
        "connected": not wazuh_client.mock_mode,
        "mode": "Real" if not wazuh_client.mock_mode else "Mock Fallback",
        "api_url": wazuh_client.base_url,
        "last_sync": datetime.datetime.utcnow().isoformat()
    }

import datetime
