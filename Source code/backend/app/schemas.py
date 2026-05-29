from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime
from .models import RoleEnum, SessionStatusEnum

# User Schemas
class UserBase(BaseModel):
    username: str
    role: RoleEnum = RoleEnum.viewer

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    class Config:
        from_attributes = True

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

# Expected Rule Schemas
class ExpectedRuleBase(BaseModel):
    rule_id: str
    description: str
    severity: str
    mitre: str

class ExpectedRuleCreate(ExpectedRuleBase):
    pass

class ExpectedRuleResponse(ExpectedRuleBase):
    id: int
    session_id: int
    class Config:
        from_attributes = True

# Alert Schemas
class AlertBase(BaseModel):
    rule_id: str
    description: str
    level: int
    timestamp: datetime
    agent: str

class AlertResponse(AlertBase):
    id: int
    session_id: Optional[int]
    class Config:
        from_attributes = True

# Verdict Schemas
class VerdictBase(BaseModel):
    run_id: str
    checkpoint_statuses: Dict[str, str]
    final_status: str

class VerdictResponse(VerdictBase):
    id: int
    session_id: int
    class Config:
        from_attributes = True

# WazuhConfig Schemas
class WazuhConfigBase(BaseModel):
    api_url: str
    username: str
    agent_filter: Optional[str] = None
    enable_mock: Optional[bool] = True

class WazuhConfigCreate(WazuhConfigBase):
    password: Optional[str] = ""

class WazuhConfigResponse(WazuhConfigBase):
    id: Optional[int] = None
    class Config:
        from_attributes = True

# Evidence Schemas
class EvidenceBase(BaseModel):
    run_id: str
    artifact_type: str
    content: str
    hash: str
    timestamp: datetime

class EvidenceCreate(EvidenceBase):
    session_id: Optional[int] = None

class EvidenceResponse(EvidenceBase):
    id: int
    session_id: Optional[int]
    class Config:
        from_attributes = True

# Session Schemas
class SessionBase(BaseModel):
    name: str
    type: str

class SessionCreate(SessionBase):
    pass

class SessionUpdate(BaseModel):
    status: Optional[SessionStatusEnum] = None
    end_time: Optional[datetime] = None

class SessionResponse(SessionBase):
    id: int
    status: SessionStatusEnum
    start_time: Optional[datetime]
    end_time: Optional[datetime]
    expected_rules: List[ExpectedRuleResponse] = []
    class Config:
        from_attributes = True
