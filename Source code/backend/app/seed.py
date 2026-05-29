import datetime
import hashlib
import os
from sqlalchemy.orm import Session
from . import models, database
from .routers.auth import get_password_hash

def seed_database(db: Session):
    # Check if we already have users
    if db.query(models.User).first() is not None:
        print("Database already seeded/initialized. Skipping.")
        return

    print("Initializing database...")

    # 1. Create a default admin user if not exists
    admin_user = db.query(models.User).filter(models.User.username == "admin").first()
    if not admin_user:
        admin_user = models.User(
            username="admin",
            password_hash=get_password_hash("admin"),
            role=models.RoleEnum.admin
        )
        db.add(admin_user)
        print("Created default user: admin/admin")

    # 2. Setup default WazuhConfig if not exists
    config = db.query(models.WazuhConfig).first()
    if not config:
        config = models.WazuhConfig(
            api_url="https://172.16.20.62:55000",
            username="admin",
            password="yr0b06biyk2O.P*ALu585QQXPQLpj3t6",
            agent_filter=None,
            enable_mock=True
        )
        db.add(config)

    # If CLEAN_START is requested, commit the basic user/config and skip mock sessions
    if os.getenv("CLEAN_START") == "true":
        db.commit()
        print("Database initialized with default credentials and config (clean mode). Mock data skipped.")
        return

    print("Seeding database with demo data for presentation...")

    # 3. Create Session 1: PASS verdict (Credential Dumping)
    session1 = models.Session(
        name="T1003 - LSASS Credential Dumping",
        type="Credential Access",
        status=models.SessionStatusEnum.completed,
        start_time=datetime.datetime.utcnow() - datetime.timedelta(hours=2),
        end_time=datetime.datetime.utcnow() - datetime.timedelta(hours=1, minutes=50)
    )
    db.add(session1)
    db.commit()
    db.refresh(session1)

    # Expected Rules for Session 1
    rules1 = [
        models.ExpectedRule(session_id=session1.id, rule_id="5710", description="SSHD attempted login by invalid user", severity="high", mitre="T1110"),
        models.ExpectedRule(session_id=session1.id, rule_id="60122", description="Logon failure - bad password", severity="medium", mitre="T1110"),
        models.ExpectedRule(session_id=session1.id, rule_id="92032", description="Suspicious PowerShell command execution", severity="critical", mitre="T1059")
    ]
    for r in rules1:
        db.add(r)

    # Alerts triggered for Session 1 (100% matched)
    alerts1 = [
        models.Alert(session_id=session1.id, rule_id="5710", description="SSHD attempted login by invalid user", level=7, timestamp=session1.start_time + datetime.timedelta(minutes=2), agent="win-agent-01"),
        models.Alert(session_id=session1.id, rule_id="60122", description="Logon failure - unknown user or bad password", level=5, timestamp=session1.start_time + datetime.timedelta(minutes=3), agent="win-agent-01"),
        models.Alert(session_id=session1.id, rule_id="92032", description="Suspicious PowerShell command execution", level=13, timestamp=session1.start_time + datetime.timedelta(minutes=5), agent="win-agent-01")
    ]
    for a in alerts1:
        db.add(a)

    # Verdict for Session 1 (PASS)
    verdict1 = models.Verdict(
        session_id=session1.id,
        run_id="run-uuid-1111-2222-333333333333",
        checkpoint_statuses={
            "pre_check": "PASS",
            "execution": "PASS",
            "telemetry": "PASS",
            "detection": "PASS",
            "response": "PASS"
        },
        final_status="PASS"
    )
    db.add(verdict1)

    # Evidence for Session 1
    ev_content1 = "Process created: ParentImage: C:\\Windows\\System32\\cmd.exe, Image: C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe, CommandLine: powershell.exe -ExecutionPolicy Bypass -File C:\\Users\\Public\\mimikatz_dump.ps1"
    ev1 = models.Evidence(
        session_id=session1.id,
        run_id="run-uuid-1111-2222-333333333333",
        artifact_type="Sysmon Process Creation (EventID 1)",
        content=ev_content1,
        hash=hashlib.sha256(ev_content1.encode('utf-8')).hexdigest(),
        timestamp=session1.start_time + datetime.timedelta(minutes=4)
    )
    db.add(ev1)


    # 4. Create Session 2: PARTIAL verdict (Ransomware Execution)
    session2 = models.Session(
        name="T1486 - Ransomware Simulation",
        type="Impact",
        status=models.SessionStatusEnum.completed,
        start_time=datetime.datetime.utcnow() - datetime.timedelta(hours=1),
        end_time=datetime.datetime.utcnow() - datetime.timedelta(minutes=45)
    )
    db.add(session2)
    db.commit()
    db.refresh(session2)

    # Expected Rules for Session 2
    rules2 = [
        models.ExpectedRule(session_id=session2.id, rule_id="1002", description="Unknown problem somewhere in the system", severity="low", mitre="T1486"),
        models.ExpectedRule(session_id=session2.id, rule_id="92032", description="Suspicious PowerShell command execution", severity="critical", mitre="T1059")
    ]
    for r in rules2:
        db.add(r)

    # Alerts triggered for Session 2 (Only PowerShell rule triggered, 1002 missed)
    alerts2 = [
        models.Alert(session_id=session2.id, rule_id="92032", description="Suspicious PowerShell command execution", level=13, timestamp=session2.start_time + datetime.timedelta(minutes=3), agent="linux-agent-02")
    ]
    for a in alerts2:
        db.add(a)

    # Verdict for Session 2 (PARTIAL)
    verdict2 = models.Verdict(
        session_id=session2.id,
        run_id="run-uuid-4444-5555-666666666666",
        checkpoint_statuses={
            "pre_check": "PASS",
            "execution": "PASS",
            "telemetry": "PASS",
            "detection": "PARTIAL",
            "response": "FAIL"
        },
        final_status="PARTIAL"
    )
    db.add(verdict2)

    # Evidence for Session 2
    ev_content2 = "File created: C:\\Users\\Public\\ransom_note.txt, SHA256: 4e3d5b8823f9901d8bc5e182390234ac2c5d6e7f8e8f81f9a1c1d1e2f3a4b5c6"
    ev2 = models.Evidence(
        session_id=session2.id,
        run_id="run-uuid-4444-5555-666666666666",
        artifact_type="File System Activity (EventID 11)",
        content=ev_content2,
        hash=hashlib.sha256(ev_content2.encode('utf-8')).hexdigest(),
        timestamp=session2.start_time + datetime.timedelta(minutes=2)
    )
    db.add(ev2)


    # 5. Create Session 3: Running status (Network Discovery)
    session3 = models.Session(
        name="T1046 - Network Service Discovery",
        type="Discovery",
        status=models.SessionStatusEnum.running,
        start_time=datetime.datetime.utcnow() - datetime.timedelta(minutes=15),
        end_time=None
    )
    db.add(session3)
    db.commit()
    db.refresh(session3)

    # Expected Rules for Session 3
    rules3 = [
        models.ExpectedRule(session_id=session3.id, rule_id="92032", description="Suspicious PowerShell command execution", severity="critical", mitre="T1059")
    ]
    for r in rules3:
        db.add(r)

    db.commit()
    print("Database seeding completed successfully!")
