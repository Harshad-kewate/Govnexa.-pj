import pytest

def test_district_map_enhanced_metrics(client):
    """Verify /dashboard/districts returns real DB spatial & risk breakdown."""
    res = client.get("/api/v1/dashboard/districts")
    assert res.status_code == 200
    data = res.json()
    assert len(data) >= 12
    sample = data[0]
    for key in [
        "district", "total", "recurring", "pending", "resolved",
        "lat", "lng", "recurrence_rate", "risk_level", "top_categories", "has_data"
    ]:
        assert key in sample
    assert sample["has_data"] is True
    assert sample["risk_level"] in ("Critical", "High", "Medium", "Low")

def test_district_map_department_filter(client):
    """Verify department query filter accurately scopes district results."""
    res = client.get("/api/v1/dashboard/districts?department=Public%20Health%20Engineering")
    assert res.status_code == 200
    data = res.json()
    assert len(data) > 0
    for d in data:
        assert d["total"] > 0

def test_dashboard_recent_activities(client):
    res = client.get("/api/v1/dashboard/activities?limit=5")
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "action" in data[0]
    assert "details" in data[0]

def test_grievance_detail_and_patch(client, auth_headers):
    """Verify grievance detail structure and PATCH /grievances/{id} status update."""
    list_res = client.get("/api/v1/grievances?page=1&page_size=1")
    assert list_res.status_code == 200
    first = list_res.json()["items"][0]
    gid = first["id"]

    detail_res = client.get(f"/api/v1/grievances/{gid}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert "grievance" in detail
    assert detail["grievance"]["id"] == gid
    assert "similar_grievances" in detail

    patch_res = client.patch(
        f"/api/v1/grievances/{gid}",
        json={"status": first["status"], "officer_feedback": "Verified during audit"},
        headers=auth_headers
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["officer_feedback"] == "Verified during audit"

def test_notifications_lifecycle_and_roles(client, auth_headers, officer_token, analyst_token):
    """Verify notifications list, unread count, mark read, and analyst clear restriction."""
    # Admin gets notifications
    res = client.get("/api/v1/notifications", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert "unread_count" in data
    assert "items" in data
    assert len(data["items"]) > 0

    # Mark first notification read
    first_id = data["items"][0]["id"]
    mark_res = client.patch(f"/api/v1/notifications/{first_id}/read", headers=auth_headers)
    assert mark_res.status_code == 200
    assert mark_res.json()["is_read"] is True

    # Analyst cannot clear notification history (403)
    analyst_headers = {"Authorization": f"Bearer {analyst_token}"}
    clear_res = client.delete("/api/v1/notifications/clear", headers=analyst_headers)
    assert clear_res.status_code == 403

def test_intervention_workflow_transitions(client, auth_headers):
    """Verify Pending -> Approved -> In Progress -> Completed workflow transitions."""
    create_res = client.post(
        "/api/v1/interventions",
        json={
            "title": "Test Workflow Transition Operation",
            "description": "Testing Pending -> Approved -> In Progress -> Completed",
            "department": "Public Health Engineering",
            "district": "Bhopal",
            "target_category": "Water Supply",
            "target_end_date": "2026-12-31T00:00:00",
            "status": "pending"
        },
        headers=auth_headers
    )
    assert create_res.status_code == 200
    itv = create_res.json()
    assert itv["status"] == "pending"
    itv_id = itv["id"]

    for target_stage in ["approved", "in_progress", "completed"]:
        st_res = client.patch(
            f"/api/v1/interventions/{itv_id}/status",
            json={"status": target_stage},
            headers=auth_headers
        )
        assert st_res.status_code == 200
        assert st_res.json()["status"] == target_stage

def test_forgot_password_endpoint(client):
    res = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "officer.phe@govnexa.mp.gov.in"}
    )
    assert res.status_code == 200
    assert res.json()["status"] == "accepted"
