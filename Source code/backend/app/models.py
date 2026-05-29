from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Enum, JSON, Boolean
from sqlalchemy.orm import relationship
import datetime
from .database import Base
import enum

class RoleEnum(str, enum.Enum):
    admin = "Admin"
    analyst = "Analyst"
    viewer = "Viewer"

class SessionStatusEnum(str, enum.Enum):
    pending = "Pending"
    running = "Running"
    completed = "Completed"
    failed = "Failed"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), default=RoleEnum.viewer)

class Session(Base):
    __tablename__ = "sessions"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    type = Column(String, nullable=False)
    status = Column(Enum(SessionStatusEnum), default=SessionStatusEnum.pending)
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    
    expected_rules = relationship("ExpectedRule", back_populates="session", cascade="all, delete")
    alerts = relationship("Alert", back_populates="session", cascade="all, delete")
    verdicts = relationship("Verdict", back_populates="session", cascade="all, delete")
    evidence = relationship("Evidence", back_populates="session", cascade="all, delete")

class ExpectedRule(Base):
    __tablename__ = "expected_rules"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"))
    rule_id = Column(String, index=True, nullable=False)
    description = Column(String)
    severity = Column(String)
    mitre = Column(String)
    
    session = relationship("Session", back_populates="expected_rules")

class Alert(Base):
    __tablename__ = "alerts"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=True) # Can be null if it's just a general alert
    rule_id = Column(String, index=True)
    description = Column(Text)
    level = Column(Integer)
    timestamp = Column(DateTime)
    agent = Column(String)
    
    session = relationship("Session", back_populates="alerts")

class Verdict(Base):
    __tablename__ = "verdicts"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"))
    run_id = Column(String, index=True)
    checkpoint_statuses = Column(JSON) # e.g. {"pre_check": "PASS", "execution": "PASS", "telemetry": "PASS", "detection": "FAIL", "response": "NOT RUN"}
    final_status = Column(String) # PASS, PARTIAL, FAIL, NOT RUN
    
    session = relationship("Session", back_populates="verdicts")

class Evidence(Base):
    __tablename__ = "evidence"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=True)
    run_id = Column(String, index=True)
    artifact_type = Column(String)
    content = Column(Text)
    hash = Column(String)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    session = relationship("Session", back_populates="evidence")

class WazuhConfig(Base):
    __tablename__ = "wazuh_config"
    id = Column(Integer, primary_key=True, index=True)
    api_url = Column(String, default="https://172.16.20.62:55000")
    username = Column(String, default="admin")
    password = Column(String, default="yr0b06biyk2O.P*ALu585QQXPQLpj3t6")
    agent_filter = Column(String, nullable=True)
    enable_mock = Column(Boolean, default=True)
