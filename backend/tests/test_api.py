import pytest

def test_health_check(client):
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert data["platform"] == "GOVNEXA"

def test_demo_login(client):
    res = client.post("/api/v1/auth/demo-login?role=admin")
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "admin"

def test_dashboard_kpis(client):
    res = client.get("/api/v1/dashboard/kpis")
    assert res.status_code == 200
    data = res.json()
    assert data["total_grievances"] >= 1000
    assert "recurrence_rate_pct" in data
    assert "active_interventions" in data

def test_dashboard_trends(client):
    res = client.get("/api/v1/dashboard/trends")
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)
    assert len(data) > 0

def test_list_grievances(client):
    res = client.get("/api/v1/grievances?page=1&page_size=10")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 1000
    assert len(data["items"]) == 10

def test_grievance_filter_options(client):
    res = client.get("/api/v1/grievances/meta/options")
    assert res.status_code == 200
    data = res.json()
    assert "Bhopal" in data["districts"]
    assert "Water Supply" in data["categories"]

def test_clusters_list(client):
    res = client.get("/api/v1/analysis/clusters")
    assert res.status_code == 200
    data = res.json()
    assert len(data) > 0
    first = data[0]
    assert "observed_pattern" in first
    assert "possible_root_cause" in first
    assert "confidence_score" in first

def test_predictive_risks(client):
    res = client.get("/api/v1/prediction/risks")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "success"
    assert "risk_items" in data
    assert len(data["risk_items"]) > 0

def test_preventive_recommendations(client):
    res = client.get("/api/v1/recommendations")
    assert res.status_code == 200
    data = res.json()
    assert len(data) > 0
    assert "recommended_action" in data[0]

def test_interventions_and_impact(client):
    res = client.get("/api/v1/interventions")
    assert res.status_code == 200
    data = res.json()
    assert len(data) > 0
    itv_id = data[0]["id"]
    
    # Detail check
    detail_res = client.get(f"/api/v1/interventions/{itv_id}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert "baseline_count" in detail
    assert "post_intervention_count" in detail
    assert "observed_reduction_pct" in detail

def test_reports_summary(client):
    res = client.get("/api/v1/reports/summary")
    assert res.status_code == 200
    data = res.json()
    assert "total_grievances" in data
    assert "key_root_causes" in data
    assert "disclaimer" in data

def test_reports_export_csv(client):
    res = client.get("/api/v1/reports/export-csv?report_type=grievances")
    assert res.status_code == 200
    assert "text/csv" in res.headers["content-type"]
    assert "Grievance ID" in res.text

def test_reports_export_html(client):
    res = client.get("/api/v1/reports/export-html")
    assert res.status_code == 200
    assert "text/html" in res.headers["content-type"]
    assert "GOVNEXA INTELLIGENCE PLATFORM" in res.text

def test_spa_frontend_serving(client):
    res = client.get("/")
    assert res.status_code == 200
    assert "text/html" in res.headers["content-type"]
    assert "GOVNEXA" in res.text
