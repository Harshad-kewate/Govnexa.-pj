import os
import json
import logging
from typing import Optional, Dict, Any, List
import httpx
from app.config import settings

logger = logging.getLogger(__name__)

class GeminiService:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
        self.model = settings.GEMINI_MODEL or "gemini-1.5-flash"
        self.base_url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key and len(self.api_key.strip()) > 10)

    async def analyze_grievance_cluster(
        self,
        cluster_name: str,
        department: str,
        district: str,
        category: str,
        complaints_sample: List[str],
        keywords: List[str]
    ) -> Optional[Dict[str, Any]]:
        """
        Sends aggregated, anonymized grievance cluster data to Gemini API
        for Hindi/English synthesis, root cause hypothesis generation, and preventive recommendations.
        Data minimization applied: no citizen names, phone numbers, or PII.
        """
        if not self.is_configured:
            return None

        prompt = f"""
You are an expert Public Administration and Infrastructure Intelligence AI for Madhya Pradesh Government.
Analyze the following aggregated recurring grievance cluster (CM Helpline 181 synthetic evidence).

Metadata:
- Cluster: {cluster_name}
- Department: {department}
- District: {district}
- Category: {category}
- Extracted Keywords: {', '.join(keywords)}

Representative Complaints (Anonymized Hindi/English):
{json.dumps(complaints_sample[:8], ensure_ascii=False, indent=2)}

Task:
Generate a structured JSON response with:
1. "observed_pattern": Concise empirical summary of what citizens are experiencing.
2. "possible_root_cause": Evidence-backed systemic hypothesis (e.g. equipment aging, distributor schedule breakdown, pipeline rupture). Note this is a hypothesis, not confirmed fact.
3. "confidence_score": Float between 0.60 and 0.95 reflecting evidence strength.
4. "preventive_recommendation": Actionable governance recommendation for the department head to prevent recurrence.
5. "expected_outcome": Quantifiable operational expectation (e.g. 40% reduction in downtime).

Return ONLY valid JSON matching this schema:
{{
  "observed_pattern": "string",
  "possible_root_cause": "string",
  "confidence_score": 0.85,
  "preventive_recommendation": "string",
  "expected_outcome": "string"
}}
"""
        try:
            headers = {"Content-Type": "application/json"}
            url = f"{self.base_url}?key={self.api_key}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {
                    "responseMimeType": "application/json",
                    "temperature": 0.2
                }
            }
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(url, headers=headers, json=payload)
                if res.status_code == 200:
                    data = res.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        text_content = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                        parsed = json.loads(text_content)
                        return parsed
                else:
                    logger.warning(f"Gemini API returned status {res.status_code}: {res.text}")
                    return None
        except Exception as e:
            logger.error(f"Error querying Gemini API: {e}")
            return None

    def analyze_grievance_cluster_sync(
        self,
        cluster_name: str,
        department: str,
        district: str,
        category: str,
        complaints_sample: List[str],
        keywords: List[str]
    ) -> Optional[Dict[str, Any]]:
        """Synchronous wrapper for pipeline execution."""
        if not self.is_configured:
            return None

        prompt = f"""
You are an expert Public Administration and Infrastructure Intelligence AI for Madhya Pradesh Government.
Analyze the following aggregated recurring grievance cluster (CM Helpline 181 synthetic evidence).

Metadata:
- Cluster: {cluster_name}
- Department: {department}
- District: {district}
- Category: {category}
- Extracted Keywords: {', '.join(keywords)}

Representative Complaints (Anonymized Hindi/English):
{json.dumps(complaints_sample[:6], ensure_ascii=False, indent=2)}

Task:
Generate a structured JSON response with:
1. "observed_pattern": Concise empirical summary of what citizens are experiencing.
2. "possible_root_cause": Evidence-backed systemic hypothesis.
3. "confidence_score": Float between 0.65 and 0.95.
4. "preventive_recommendation": Actionable governance recommendation for the department head to prevent recurrence.
5. "expected_outcome": Quantifiable operational expectation.

Return ONLY valid JSON:
{{
  "observed_pattern": "string",
  "possible_root_cause": "string",
  "confidence_score": 0.85,
  "preventive_recommendation": "string",
  "expected_outcome": "string"
}}
"""
        try:
            headers = {"Content-Type": "application/json"}
            url = f"{self.base_url}?key={self.api_key}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {
                    "responseMimeType": "application/json",
                    "temperature": 0.2
                }
            }
            with httpx.Client(timeout=10.0) as client:
                res = client.post(url, headers=headers, json=payload)
                if res.status_code == 200:
                    data = res.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        text_content = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                        return json.loads(text_content)
                else:
                    logger.warning(f"Gemini API returned status {res.status_code}: {res.text}")
                    return None
        except Exception as e:
            logger.error(f"Error querying Gemini API synchronously: {e}")
            return None

gemini_service = GeminiService()
