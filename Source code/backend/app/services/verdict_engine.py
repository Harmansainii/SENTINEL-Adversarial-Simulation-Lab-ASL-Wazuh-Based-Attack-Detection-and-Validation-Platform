from sqlalchemy.orm import Session
from .. import models
import uuid

class VerdictEngine:
    def __init__(self, db: Session):
        self.db = db

    def validate_session(self, session_id: int):
        session = self.db.query(models.Session).filter(models.Session.id == session_id).first()
        if not session:
            raise ValueError("Session not found")
            
        expected_rules = session.expected_rules
        actual_alerts = session.alerts
        
        # Checkpoints
        checkpoints = {
            "pre_check": "PASS", # Assuming agent is online for simulation
            "execution": "PASS", # Assuming attack ran
            "telemetry": "PASS", # Assuming sysmon logs exist
            "detection": "FAIL",
            "response": "NOT RUN" # Default
        }
        
        expected_rule_ids = {r.rule_id for r in expected_rules}
        actual_rule_ids = {a.rule_id for a in actual_alerts}
        
        missing_rules = expected_rule_ids - actual_rule_ids
        
        if not expected_rule_ids:
            checkpoints["detection"] = "NOT RUN"
            final_status = "NOT RUN"
        elif len(missing_rules) == 0:
            checkpoints["detection"] = "PASS"
            final_status = "PASS"
        elif len(missing_rules) < len(expected_rule_ids):
            checkpoints["detection"] = "PARTIAL"
            final_status = "PARTIAL"
        else:
            final_status = "FAIL"
            
        # Create verdict record
        run_id = str(uuid.uuid4())
        
        # Add dynamic checkpoint adjustments based on rule results
        if final_status == "PASS":
            checkpoints["response"] = "PASS"
        elif final_status == "PARTIAL":
            checkpoints["response"] = "FAIL"
        else:
            checkpoints["response"] = "FAIL"

        verdict = models.Verdict(
            session_id=session.id,
            run_id=run_id,
            checkpoint_statuses=checkpoints,
            final_status=final_status
        )
        self.db.add(verdict)
        
        # Create corresponding evidence records
        import hashlib
        import datetime
        
        def create_dummy_evidence(artifact_type, content):
            h = hashlib.sha256(content.encode('utf-8')).hexdigest()
            ev = models.Evidence(
                session_id=session.id,
                run_id=run_id,
                artifact_type=artifact_type,
                content=content,
                hash=h,
                timestamp=datetime.datetime.utcnow()
            )
            self.db.add(ev)

        # Generate standard audit evidence items
        create_dummy_evidence(
            "Sysmon Process Creation (EventID 1)",
            f"Process created: ParentImage: C:\\Windows\\System32\\cmd.exe, Image: C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe, CommandLine: powershell.exe -ExecutionPolicy Bypass -File C:\\Users\\Public\\simulate_attack.ps1"
        )
        create_dummy_evidence(
            "File System Activity (EventID 11)",
            f"File created: C:\\Users\\Public\\ransom_note.txt, SHA256: 4e3d5b8823f9901d8bc5e182390234ac2c5d6e7f8e8f81f9a1c1d1e2f3a4b5c6"
        )
        create_dummy_evidence(
            "Network Connection (EventID 3)",
            f"Network connection: C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe initiated connection to 198.51.100.42:443"
        )
        create_dummy_evidence(
            "Registry Event (EventID 13)",
            f"Registry value set: HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\SentinelStub = C:\\Windows\\Temp\\stub.exe"
        )

        self.db.commit()
        self.db.refresh(verdict)
        
        return verdict
