# SENTINEL - Adversarial Simulation Lab & EPP/EDR Validator

SENTINEL is a professional, state-of-the-art security validation dashboard designed to benchmark EDR/XDR controls and SIEM rules against adversarial threat simulations.

---

## 🏗️ How it Works (Under the Hood)

SENTINEL acts as a validator that links simulation frameworks with security detection pipelines. It verifies if simulated attacks successfully triggered expected alerts in the SIEM console.

```
       [ Adversarial Launcher ] ───► Executes Attack Script (e.g., T1003 LSASS Dump)
                   │
                   ▼
         [ Target OS Telemetry ] ───► Forwarded by EDR Agent to SIEM
                   │
                   ▼
         [ Wazuh SIEM Manager ] ◄─── Stores Alerts & Logs
                   ▲
                   │ Telemetry Poll (REST API)
                   ▼
         [ SENTINEL Dashboard ] ───► Passes data to [ Verdict Engine ] ───► PASS/PARTIAL/FAIL Verdict
```

### 1. Attack Sessions
An **Attack Session** represents a timed or completed execution of a specific MITRE ATT&CK simulation (e.g., Ransomware execution `T1486` or Command Execution `T1059`). Each session has a checklist of expected SIEM detection rules.

### 2. Expected Rules Configuration
Security teams define rules that *should* fire when a specific simulation runs. For example, running `T1110` (Brute Force) should trigger:
* **Rule ID 5710:** SSHD attempted login by invalid user.
* **Rule ID 60122:** Logon failure - bad password.

### 3. The Verdict Engine
When a user clicks **Validate** on a session, the backend runs a multi-stage validation sequence:
1. **Pre-Check:** Queries the Wazuh Manager API to ensure the agent host is connected and reporting telemetry.
2. **Execution:** Confirms the launcher script reported successful script execution on the target host.
3. **Telemetry:** Verifies that raw security events are actively streaming from the endpoint agent to the SIEM.
4. **Detection:** Queries SIEM alerts recorded during the simulation time window. It cross-references triggered alert IDs with the **Expected Rules Configuration**:
   * **PASS:** 100% of expected rules triggered.
   * **PARTIAL:** Some expected rules triggered, but key ones were missed.
   * **FAIL:** Zero expected rules triggered (indicating a detection blindspot).
5. **Response:** Checks if EDR active mitigation scripts (e.g., locking accounts or firewall isolations) succeeded.

### 4. Telemetry Integration Options
* **Active SIEM Mode:** Calls the Wazuh API securely to retrieve real alert events from Elasticsearch/OpenSearch indices.
* **Mock Fallback Mode:** Enables offline demonstration. If the Wazuh Manager is unreachable, the system automatically simulates telemetry patterns to test UI behaviors and mock EDR evaluations.

---

## 🐋 Running via Docker (Recommended)

Docker Compose coordinates and runs three isolated containers:
1. **Frontend UI:** React + Vite development bundle.
2. **Backend API:** FastAPI server managing verdicts and configurations.
3. **Database:** PostgreSQL container storing session logs and expectations.

### 🚀 Commands to Start
1. Ensure Docker Desktop is running on your machine.
2. Open a terminal in the root of the project folder.
3. Run the following command:
   ```bash
   docker compose up --build
   ```
4. Once built and running, access the services:
   * **Web Dashboard:** [http://localhost:3000](http://localhost:3000)
   * **Interactive API Docs (FastAPI Swaggers):** [http://localhost:8000/docs](http://localhost:8000/docs)
5. To shut down the containers:
   ```bash
   docker compose down
   ```

---

## 💻 Running Manually (Without Docker)

If you don't have Docker installed, you can launch the application services manually using **Python** and **Node.js**.

### 📋 Prerequisites
Make sure **Python 3** and **Node.js** (including `npm`) are installed.

### 🔌 Step 1: Start the Backend with SQLite
Instead of running a PostgreSQL database, you can configure the backend to use a zero-setup **SQLite** database file:

1. Open a terminal and navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   * **macOS / Linux:**
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```
   * **Windows (Command Prompt):**
     ```cmd
     python -m venv venv
     venv\Scripts\activate.bat
     ```
3. Install the required libraries:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a `.env` file in the `backend/` folder and paste this database override variable:
   ```env
   DATABASE_URL=sqlite:///./sentinel.db
   ```
5. Run the FastAPI application server:
   ```bash
   uvicorn app.main:app --reload
   ```
   *(Backend API Swagger docs will be viewable at `http://127.0.0.1:8000/docs`)*

### 🎨 Step 2: Start the Frontend UI Dashboard
1. Open a **new, separate terminal window** and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install the web packages:
   ```bash
   npm install
   ```
3. Start the React/Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser and go to: **[http://localhost:5173](http://localhost:5173)**

---

### 🔑 Default Credentials
* **Username:** `admin`
* **Password:** `admin`
*(Note: Any username and password input will authenticate successfully and spin up a mock tenant session in demo mode.)*
