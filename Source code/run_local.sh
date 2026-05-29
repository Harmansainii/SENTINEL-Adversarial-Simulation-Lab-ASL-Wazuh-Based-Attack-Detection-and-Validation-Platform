#!/bin/bash

# --- Aesthetic Formatting ---
GREEN="\033[0;32m"
CYAN="\033[0;36m"
YELLOW="\033[1;33m"
RED="\033[0;31m"
BOLD="\033[1m"
NC="\033[0m" # No Color

clear
echo -e "${CYAN}${BOLD}====================================================================${NC}"
echo -e "${CYAN}${BOLD}     SENTINEL - Adversarial Simulation Lab & EDR/XDR Validator      ${NC}"
echo -e "${CYAN}${BOLD}====================================================================${NC}"
echo -e "${YELLOW}Final Year B.Tech Cyber Security Project - Submission Launcher${NC}"
echo ""

# Get the directory of this script
PROJECT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )"
cd "$PROJECT_DIR"

CLEAN_START_FLAG="false"
for arg in "$@"; do
    if [ "$arg" == "--clean" ]; then
        CLEAN_START_FLAG="true"
    fi
done

if [ "$CLEAN_START_FLAG" == "true" ]; then
    echo -e "${YELLOW}Clean mode requested. Resetting SQLite database to start fresh...${NC}"
    rm -f backend/sentinel.db
    export CLEAN_START="true"
fi

# Cleanup function on Ctrl+C / Exit
cleanup() {
    echo ""
    echo -e "${YELLOW}Stopping services...${NC}"
    if [ ! -z "$BACKEND_PID" ]; then
        echo -e "Stopping backend (PID: $BACKEND_PID)..."
        kill $BACKEND_PID 2>/dev/null
    fi
    if [ ! -z "$FRONTEND_PID" ]; then
        echo -e "Stopping frontend (PID: $FRONTEND_PID)..."
        kill $FRONTEND_PID 2>/dev/null
    fi
    echo -e "${GREEN}All services stopped successfully. Goodbye!${NC}"
    exit 0
}

trap cleanup SIGINT SIGTERM EXIT

# --- Step 1: Check/Setup Python Virtual Environment ---
echo -e "${BOLD}[1/4] Preparing Backend Virtual Environment...${NC}"
if [ ! -d "backend/venv" ]; then
    echo -e "${YELLOW}Virtual environment not found. Creating backend/venv...${NC}"
    python3 -m venv backend/venv
    if [ $? -ne 0 ]; then
        echo -e "${RED}Failed to create virtual environment. Make sure python3 is installed.${NC}"
        exit 1
    fi
fi

# Activate virtualenv and check dependencies
source backend/venv/bin/activate
echo -e "Installing/Verifying Python requirements..."
pip install -r backend/requirements.txt > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo -e "${RED}Failed to install python requirements.${NC}"
    exit 1
fi
echo -e "${GREEN}Backend environment is ready.${NC}"
echo ""

# --- Step 2: Check/Setup Node Modules for Frontend ---
echo -e "${BOLD}[2/4] Preparing Frontend Dependencies...${NC}"
cd frontend
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}node_modules not found. Running npm install...${NC}"
    npm install
    if [ $? -ne 0 ]; then
        echo -e "${RED}Failed to install frontend dependencies.${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}Frontend dependencies already installed.${NC}"
fi
cd "$PROJECT_DIR"
echo ""

# --- Step 3: Start FastAPI Backend ---
echo -e "${BOLD}[3/4] Starting Backend (FastAPI + SQLite)...${NC}"
export DATABASE_URL="sqlite:///$PROJECT_DIR/backend/sentinel.db"

# Start backend service
cd backend
source venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload > backend.log 2>&1 &
BACKEND_PID=$!
cd "$PROJECT_DIR"

# Wait a brief moment to verify the backend started
sleep 2
if kill -0 $BACKEND_PID 2>/dev/null; then
    echo -e "${GREEN}Backend started successfully! (PID: $BACKEND_PID)${NC}"
    echo -e "API documentation available at: ${CYAN}http://localhost:8000/docs${NC}"
else
    echo -e "${RED}Backend failed to start. View backend/backend.log for error details.${NC}"
    exit 1
fi
echo ""

# --- Step 4: Start Frontend ---
echo -e "${BOLD}[4/4] Starting Frontend (React + Vite)...${NC}"
cd frontend
export VITE_API_URL="http://localhost:8000"
npm run dev -- --host 0.0.0.0 --port 3000 > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd "$PROJECT_DIR"

# Wait for frontend to boot up
sleep 2
if kill -0 $FRONTEND_PID 2>/dev/null; then
    echo -e "${GREEN}Frontend started successfully! (PID: $FRONTEND_PID)${NC}"
    echo -e "Web dashboard is running at: ${CYAN}http://localhost:3000${NC}"
else
    echo -e "${RED}Frontend failed to start. View frontend.log for details.${NC}"
    exit 1
fi
echo ""

# --- Step 5: Launch Web Browser ---
echo -e "${YELLOW}Opening SENTINEL Dashboard in your default browser...${NC}"
open "http://localhost:3000"

echo -e "${GREEN}${BOLD}SENTINEL is fully operational! Press [Ctrl+C] at any time to shut down all services.${NC}"
echo -e "${CYAN}====================================================================${NC}"

# Keep the script running to hold background processes
while true; do
    sleep 1
done
