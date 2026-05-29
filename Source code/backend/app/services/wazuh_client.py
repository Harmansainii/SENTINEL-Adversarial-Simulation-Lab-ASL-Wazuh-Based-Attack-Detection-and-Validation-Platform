import httpx
import logging
from datetime import datetime
import random
import asyncio
from ..config import settings
from ..database import SessionLocal
from .. import models

logger = logging.getLogger(__name__)

class WazuhClient:
    def __init__(self):
        self.base_url = settings.WAZUH_API_URL
        self.user = settings.WAZUH_API_USER
        self.password = settings.WAZUH_API_PASSWORD
        self.token = None
        self.mock_mode = True # Default to mock mode, will auto-detect
        self.agent_filter = None
        self.enable_mock = True

    def load_config(self):
        db = SessionLocal()
        try:
            db_config = db.query(models.WazuhConfig).order_by(models.WazuhConfig.id.desc()).first()
            if db_config:
                self.base_url = db_config.api_url
                self.user = db_config.username
                self.password = db_config.password
                self.agent_filter = db_config.agent_filter
                self.enable_mock = db_config.enable_mock
            else:
                self.base_url = settings.WAZUH_API_URL
                self.user = settings.WAZUH_API_USER
                self.password = settings.WAZUH_API_PASSWORD
                self.agent_filter = None
                self.enable_mock = True
        except Exception as e:
            logger.error(f"Error loading WazuhConfig from DB: {e}")
            self.base_url = settings.WAZUH_API_URL
            self.user = settings.WAZUH_API_USER
            self.password = settings.WAZUH_API_PASSWORD
            self.agent_filter = None
            self.enable_mock = True
        finally:
            db.close()

    async def authenticate(self, retries=3):
        self.load_config()
        if self.base_url.endswith("/"):
            self.base_url = self.base_url.rstrip("/")

        print(f"Attempting authentication with Wazuh API at {self.base_url} (user: {self.user})...", flush=True)
        # Try to authenticate with real Wazuh API
        delay = 0.5
        for attempt in range(retries):
            try:
                async with httpx.AsyncClient(verify=False, timeout=2.0) as client:
                    auth_url = f"{self.base_url}/security/user/authenticate"
                    response = await client.post(auth_url, auth=(self.user, self.password))
                    if response.status_code == 200:
                        self.token = response.json()["data"]["token"]
                        self.mock_mode = False
                        logger.info("Successfully authenticated with Wazuh API.")
                        print("Successfully authenticated with Wazuh API.", flush=True)
                        return True
                    else:
                        logger.warning(f"Wazuh API authentication attempt {attempt + 1} returned status {response.status_code}: {response.text}")
                        print(f"Wazuh API auth attempt {attempt + 1} returned status {response.status_code}.", flush=True)
                        if response.status_code in (401, 403):
                            break
            except Exception as e:
                logger.error(f"Authentication attempt {attempt + 1} failed: {e}")
                print(f"Authentication attempt {attempt + 1} failed: {e}", flush=True)
                if attempt < retries - 1:
                    await asyncio.sleep(delay)
                    delay *= 2

        if not self.enable_mock:
            self.mock_mode = False
            self.token = None
            raise RuntimeError(f"Failed to authenticate with Wazuh API at {self.base_url}. Mock fallback is disabled.")

        logger.warning("Failed to authenticate with Wazuh API. Falling back to mock mode.")
        print("Failed to authenticate with Wazuh API. Falling back to mock mode.", flush=True)
        self.mock_mode = True
        self.token = None
        return False

    def _generate_mock_alerts(self, rule_ids: list[str] = None):
        mock_alerts = []
        rules = rule_ids if rule_ids else ["1002", "5710", "60122", "92032"]
        for r_id in rules:
            if random.random() > 0.3: # 70% chance to generate the expected alert
                # Match description
                desc = f"Mock Alert for rule {r_id}"
                if r_id == "1002":
                    desc = "Unknown problem somewhere in the system."
                elif r_id == "5710":
                    desc = "SSHD attempted login by invalid user."
                elif r_id == "60122":
                    desc = "Logon failure - unknown user or bad password."
                elif r_id == "92032":
                    desc = "Suspicious PowerShell command execution."
                
                mock_alerts.append({
                    "rule_id": r_id,
                    "description": desc,
                    "level": random.randint(5, 12) if r_id != "92032" else 13,
                    "timestamp": datetime.utcnow(),
                    "agent": self.agent_filter or "mock-agent-01"
                })
        return mock_alerts

    async def get_alerts(self, time_start: datetime, rule_ids: list[str] = None):
        self.load_config()
        
        # If we haven't tried to authenticate yet, attempt a single quick check
        if not self.token:
            await self.authenticate(retries=1)
            
        # If mock mode is active, return mock alerts
        if self.mock_mode:
            if not self.enable_mock:
                raise RuntimeError("Failed to connect to Wazuh API and Mock mode is disabled.")
            return self._generate_mock_alerts(rule_ids)

        # Real API logic with retry
        retries = 3
        delay = 1.0
        for attempt in range(retries):
            try:
                if not self.token:
                    await self.authenticate()
                    if self.mock_mode:
                        return self._generate_mock_alerts(rule_ids)

                headers = {"Authorization": f"Bearer {self.token}"}
                params = {} # Add timeframe filtering
                async with httpx.AsyncClient(verify=False, timeout=5.0) as client:
                    url = f"{self.base_url}/alerts"
                    response = await client.get(url, headers=headers, params=params)
                    if response.status_code == 200:
                        alerts_data = response.json().get("data", {}).get("affected_items", [])
                        # Transform real alerts to match our schema if needed
                        formatted_alerts = []
                        for item in alerts_data:
                            # Map wazuh standard fields
                            rule_info = item.get("rule", {})
                            formatted_alerts.append({
                                "rule_id": str(rule_info.get("id")),
                                "description": rule_info.get("description", "No description"),
                                "level": int(rule_info.get("level", 0)),
                                "timestamp": datetime.strptime(item.get("timestamp")[:19], "%Y-%m-%dT%H:%M:%S") if item.get("timestamp") else datetime.utcnow(),
                                "agent": item.get("agent", {}).get("name", "wazuh-agent")
                            })
                        return formatted_alerts
                    elif response.status_code == 404:
                        # Wazuh Manager API doesn't support direct GET /alerts on port 55000.
                        # Try to fallback to Wazuh Indexer on port 9200.
                        logger.info("GET /alerts returned 404. Attempting fallback to Wazuh Indexer on port 9200...")
                        print("GET /alerts returned 404. Attempting fallback to Wazuh Indexer on port 9200...", flush=True)
                        indexer_url = self.base_url.replace(":55000", ":9200")
                        if ":9200" in indexer_url:
                            try:
                                async with httpx.AsyncClient(verify=False, timeout=3.0) as indexer_client:
                                    search_url = f"{indexer_url}/wazuh-alerts-*/_search"
                                    # Query for recent alerts matching rule IDs
                                    time_str = time_start.strftime("%Y-%m-%dT%H:%M:%S")
                                    query = {
                                        "size": 50,
                                        "sort": [{"timestamp": {"order": "desc"}}],
                                        "query": {
                                            "bool": {
                                                "must": [
                                                    {"range": {"timestamp": {"gte": time_str}}}
                                                ]
                                            }
                                        }
                                    }
                                    if rule_ids:
                                        query["query"]["bool"]["must"].append({
                                            "terms": {"rule.id": rule_ids}
                                        })
                                    if self.agent_filter:
                                        query["query"]["bool"]["must"].append({
                                            "match": {"agent.name": self.agent_filter}
                                        })

                                    print(f"Sending search query to Wazuh Indexer: {search_url} (user: {self.user})...", flush=True)
                                    response_idx = await indexer_client.post(
                                        search_url,
                                        auth=(self.user, self.password),
                                        json=query
                                    )
                                    print(f"Wazuh Indexer response status code: {response_idx.status_code}", flush=True)
                                    if response_idx.status_code in (401, 403) and (self.user != settings.WAZUH_API_USER or self.password != settings.WAZUH_API_PASSWORD):
                                        logger.info("Auth failed for Wazuh Indexer with current UI credentials. Trying default environment credentials...")
                                        print(f"Auth failed for Wazuh Indexer (401/403). Retrying with default settings credentials ({settings.WAZUH_API_USER})...", flush=True)
                                        response_idx = await indexer_client.post(
                                            search_url,
                                            auth=(settings.WAZUH_API_USER, settings.WAZUH_API_PASSWORD),
                                            json=query
                                        )
                                        print(f"Wazuh Indexer secondary response status code: {response_idx.status_code}", flush=True)

                                    if response_idx.status_code == 200:
                                        hits = response_idx.json().get("hits", {}).get("hits", [])
                                        formatted_alerts = []
                                        for hit in hits:
                                            source = hit.get("_source", {})
                                            rule_info = source.get("rule", {})
                                            formatted_alerts.append({
                                                "rule_id": str(rule_info.get("id")),
                                                "description": rule_info.get("description", "No description"),
                                                "level": int(rule_info.get("level", 0)),
                                                "timestamp": datetime.strptime(source.get("timestamp")[:19], "%Y-%m-%dT%H:%M:%S") if source.get("timestamp") else datetime.utcnow(),
                                                "agent": source.get("agent", {}).get("name", "wazuh-agent")
                                            })
                                        logger.info(f"Successfully fetched {len(formatted_alerts)} alerts from Wazuh Indexer fallback.")
                                        print(f"Successfully fetched {len(formatted_alerts)} alerts from Wazuh Indexer fallback.", flush=True)
                                        return formatted_alerts
                                    else:
                                        logger.warning(f"Wazuh Indexer fallback returned status {response_idx.status_code}: {response_idx.text}")
                                        print(f"Wazuh Indexer fallback returned status {response_idx.status_code}.", flush=True)
                            except Exception as idx_err:
                                logger.warning(f"Failed to query Wazuh Indexer fallback: {idx_err}")
                                print(f"Failed to query Wazuh Indexer fallback: {idx_err}", flush=True)
                        # If indexer search failed/not configured, break and fall back to mock data
                        break
                    else:
                        logger.warning(f"Wazuh fetch alerts attempt {attempt + 1} returned status {response.status_code}: {response.text}")
                        print(f"Wazuh fetch alerts attempt {attempt + 1} returned status {response.status_code}.", flush=True)
                        if response.status_code in (401, 403):
                            self.token = None # Clear token for re-authentication next time
                            break
            except Exception as e:
                logger.error(f"Fetch alerts attempt {attempt + 1} failed: {e}")
                print(f"Fetch alerts attempt {attempt + 1} failed: {e}", flush=True)
                self.token = None # Clear token to re-authenticate on retry
                if attempt < retries - 1:
                    await asyncio.sleep(delay)
                    delay *= 2

        if not self.enable_mock:
            raise RuntimeError("Fetching alerts from Wazuh API failed. Mock fallback is disabled.")

        logger.warning("Fetching alerts from Wazuh API failed. Returning simulated alerts while keeping connection active.")
        print("Fetching alerts from Wazuh API failed. Returning simulated alerts while keeping connection active.", flush=True)
        return self._generate_mock_alerts(rule_ids)

    async def test_connection(self, api_url: str, user: str, password: str):
        if api_url.endswith("/"):
            api_url = api_url.rstrip("/")
        try:
            async with httpx.AsyncClient(verify=False, timeout=5.0) as client:
                auth_url = f"{api_url}/security/user/authenticate"
                response = await client.post(auth_url, auth=(user, password))
                if response.status_code == 200:
                    token = response.json()["data"]["token"]
                    headers = {"Authorization": f"Bearer {token}"}
                    # Test checking API version or active agents info
                    sys_response = await client.get(f"{api_url}/sysinfo/hardware", headers=headers, params={"limit": 1})
                    return True, "Successfully connected to Wazuh API!"
                else:
                    return False, f"Authentication failed with status {response.status_code}: {response.text}"
        except Exception as e:
            return False, f"Connection failed: {str(e)}"

wazuh_client = WazuhClient()
