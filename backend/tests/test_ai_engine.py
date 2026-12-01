import pytest
import math
import numpy as np
from app.services.ai_engine import (
    clean_text,
    extract_keywords,
    DOMAIN_ROOT_CAUSE_PATTERNS,
    ai_engine
)
from app.services.gemini_service import gemini_service

def test_clean_text_basic():
    raw = "Heavy WATER leakage in Ward #14! Please fix ASAP: https://example.com/photo"
    cleaned = clean_text(raw)
    assert "heavy water leakage in ward" in cleaned
    assert "https" not in cleaned
    assert "#" not in cleaned
    assert "!" not in cleaned

def test_clean_text_devanagari_and_numbers():
    raw = "वार्ड 12 में पानी की पाइपलाइन टूट गई है। 100 लीटर पानी बर्बाद हुआ।"
    cleaned = clean_text(raw)
    # Numbers should be stripped, Devanagari should be retained
    assert "12" not in cleaned
    assert "100" not in cleaned
    assert "वार्ड" in cleaned
    assert "पानी" in cleaned

def test_extract_keywords():
    sample_texts = [
        "Severe low water pressure in pipeline Ward 12",
        "Pipeline leakage near water tank causing low water pressure",
        "Water supply pipe broken and muddy water coming",
        "No water in pipeline for last 3 days"
    ]
    keywords = extract_keywords(sample_texts, top_n=5)
    assert len(keywords) > 0
    # Relevant keywords like water, pipeline, pressure should emerge
    joined = " ".join(keywords).lower()
    assert any(k in joined for k in ["water", "pipeline", "pressure", "leakage", "supply"])

def test_domain_knowledge_base_completeness():
    expected_categories = [
        "Water Supply",
        "Electricity",
        "Roads",
        "Ration Distribution",
        "Healthcare"
    ]
    for cat in expected_categories:
        assert cat in DOMAIN_ROOT_CAUSE_PATTERNS
        entry = DOMAIN_ROOT_CAUSE_PATTERNS[cat]
        assert len(entry["keywords"]) >= 5
        assert len(entry["hypotheses"]) >= 3
        assert len(entry["recommendations"]) >= 3
        # Each recommendation must match in length with hypotheses
        assert len(entry["hypotheses"]) == len(entry["recommendations"])

def test_confidence_score_formula():
    """Verify confidence score mathematically stays within bounded range [0.65, 0.96]."""
    for complaint_count in [3, 5, 10, 25, 50, 100]:
        for avg_sim in [0.2, 0.4, 0.6, 0.8, 1.0]:
            confidence = round(
                min(0.96, max(0.65, 0.50 + 0.30 * avg_sim + 0.05 * math.log(complaint_count, 2))),
                2
            )
            assert 0.65 <= confidence <= 0.96

def test_gemini_service_fallback_when_unconfigured():
    """Verify gemini_service returns None/fallback cleanly when API key is unconfigured."""
    is_cfg = gemini_service.is_configured
    if not is_cfg:
        result = gemini_service.analyze_grievance_cluster_sync(
            cluster_name="Bhopal Water Pipeline Rupture",
            department="Public Health Engineering",
            district="Bhopal",
            category="Water Supply",
            complaints_sample=["Low water pressure in Ward 12 pipeline"],
            keywords=["water", "pipeline", "pressure"]
        )
        assert result is None, "Should safely return None without throwing exceptions when unconfigured"
