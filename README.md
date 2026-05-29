# SENTINEL — Adversarial Simulation Lab (ASL): Wazuh-Based Attack Detection and Validation Platform

This repository contains the project submission deliverables for the Bachelor of Engineering (Computer Science & Engineering) at Chitkara University Institute of Engineering and Technology.

---

## 📋 Submission Details

* **Project Title:** SENTINEL — Adversarial Simulation Lab (ASL): Wazuh-Based Attack Detection and Validation Platform
* **Type of Project:** Copyright / Research / Patent (Security Control Validation Dashboard)
* **Academic Year:** 2026
* **Supervisor:** Dr. Simarjit Kaur (Associate Professor, Department of CSE, CUIET)
* **Current Status:** Completed / Ready for Submission

### 👥 Team Details & Credentials

| Name | Roll Number | Role / Contribution |
| :--- | :--- | :--- |
| **Harman Saini** | 2210990XXX | Lead Backend Developer & Wazuh Integrations |
| **[Teammate 2 Name]** | [Teammate 2 Roll No, e.g. 2210990XXX] | Frontend UX/UI & Dashboard Panels |
| **[Teammate 3 Name]** | [Teammate 3 Roll No, e.g. 2210990XXX] | Telemetry Logic & Testing Catalog |

> [!NOTE]
> Please update the table above with your teammate's actual names and roll numbers before finalize.

---

## 📂 Repository Structure

The repository is structured exactly in accordance with the university submission guidelines:

```
├── IPR Submission Proof/      # Contains Research Paper / Patent / Copyright Screenshots
├── Report and PPT/            # Contains Final Project Report (.docx) and Presentation (.pptx)
│   ├── SENTINEL_Project_Report.docx
│   └── SentinelEdge_Final_Edited.pptx
└── Source code/               # Contains the complete Sentinel ASL Web Application codebase
    ├── backend/               # FastAPI + SQLite Backend service
    ├── frontend/              # React + Vite UI Dashboard service
    ├── docker-compose.yml     # Orchestration file to run the app using Docker
    ├── README_Source.md       # Technical setup guidelines for running the source code
    └── run_local.sh           # Local shell launcher script
```

---

## 🚀 Technical Highlights

**SENTINEL** is a security validation dashboard designed to benchmark EDR/XDR controls and SIEM rules against adversarial threat simulations. It acts as a validator linking simulation frameworks (like MITRE Caldera/Atomic Red Team) with Wazuh SIEM telemetry to evaluate detections:
1. **Attack Simulation Logging:** Tracks Mitre ATT&CK technique runs.
2. **Verdict Engine:** Automatically correlates Wazuh active telemetry with expected rules configurations to yield **PASS**, **PARTIAL**, or **FAIL** verdicts.
3. **Forensic Evidence Collection:** Collects sysmon processes, file activities, and hashes associated with threat executions.
