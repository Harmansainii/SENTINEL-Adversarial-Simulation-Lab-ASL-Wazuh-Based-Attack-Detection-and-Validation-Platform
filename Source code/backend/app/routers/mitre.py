from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from .. import models, database

router = APIRouter()

@router.get("/heatmap")
def get_mitre_heatmap(db: Session = Depends(database.get_db)):
    # This simulates MITRE ATT&CK technique tracking for the heatmap.
    # In a real app, this would aggregate data from alerts linked to MITRE IDs.
    
    heatmap_data = [
        {"technique": "T1486", "name": "Data Encrypted for Impact", "count": 12, "severity": "critical"},
        {"technique": "T1003", "name": "OS Credential Dumping", "count": 34, "severity": "high"},
        {"technique": "T1110", "name": "Brute Force", "count": 89, "severity": "medium"},
        {"technique": "T1082", "name": "System Information Discovery", "count": 150, "severity": "low"},
        {"technique": "T1046", "name": "Network Service Discovery", "count": 210, "severity": "low"},
        {"technique": "T1021", "name": "Remote Services", "count": 5, "severity": "high"},
        {"technique": "T1547", "name": "Boot or Logon Autostart Execution", "count": 22, "severity": "medium"},
        {"technique": "T1562", "name": "Impair Defenses", "count": 8, "severity": "critical"},
    ]
    
    return heatmap_data
