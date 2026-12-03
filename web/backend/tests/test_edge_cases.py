from datetime import date, timedelta

import pytest
from sqlalchemy.exc import SQLAlchemyError

from app.routers import health as health_router
from app.services.streaks import current_streak, longest_streak

API = "/api/v1"


async def test_health_reports_healthy_when_database_connects(client, monkeypatch):
    class FakeConnection:
        async def execute(self, _statement):
            return 1

    class FakeConnectContext:
        async def __aenter__(self):
            return FakeConnection()

        async def __aexit__(self, exc_type, exc, tb):
            return False

    class FakeEngine:
        def connect(self):
            return FakeConnectContext()

    monkeypatch.setattr(health_router, "engine", FakeEngine())

    response = await client.get(f"{API}/health")

    assert response.status_code == 200
    assert response.json() == {"status": "healthy", "database": "connected"}


async def test_health_reports_degraded_when_database_fails(client, monkeypatch):
    class BrokenEngine:
        def connect(self):
            raise SQLAlchemyError("connection refused")

    monkeypatch.setattr(health_router, "engine", BrokenEngine())

    response = await client.get(f"{API}/health")

    assert response.status_code == 200
    assert response.json() == {"status": "degraded", "database": "unavailable"}


@pytest.mark.parametrize(
    ("offsets", "expected_current", "expected_longest"),
    [
        ([0], 1, 1),
        ([1], 1, 1),
        ([0, 2, 4, 6], 1, 1),
        ([5, 1, 3, 2, 0], 4, 4),
        ([3, 1, 2, 10, 9, 8, 7], 3, 4),
    ],
    ids=["single-today", "single-yesterday", "every-other-day", "unsorted-inputs", "past-run-longer"],
)
def test_streak_edge_cases(offsets, expected_current, expected_longest):
    anchor = date(2026, 6, 15)
    days = (anchor - timedelta(days=offset) for offset in offsets)
    day_list = list(days)

    assert current_streak(iter(day_list), anchor) == expected_current
    assert longest_streak(iter(day_list)) == expected_longest


def test_streak_handles_year_boundary():
    anchor = date(2026, 1, 2)
    days = [date(2025, 12, 30), date(2025, 12, 31), date(2026, 1, 1), date(2026, 1, 2)]

    assert current_streak(days, anchor) == 4
    assert longest_streak(days) == 4


async def test_journal_pagination_and_search_edge_cases(client, auth_headers):
    empty = await client.get(f"{API}/journal", headers=auth_headers)
    assert empty.status_code == 200
    assert empty.json() == {
        "success": True,
        "data": [],
        "total": 0,
        "page": 1,
        "page_size": 20,
        "total_pages": 0,
    }

    for i in range(5):
        res = await client.post(
            f"{API}/journal",
            json={"title": f"Entry {i}", "content": f"Note body {i}"},
            headers=auth_headers,
        )
        assert res.status_code == 201

    page_one = (await client.get(f"{API}/journal", params={"page": 1, "page_size": 2}, headers=auth_headers)).json()
    page_three = (await client.get(f"{API}/journal", params={"page": 3, "page_size": 2}, headers=auth_headers)).json()
    past_end = (await client.get(f"{API}/journal", params={"page": 4, "page_size": 2}, headers=auth_headers)).json()

    assert (page_one["total"], page_one["total_pages"], len(page_one["data"])) == (5, 3, 2)
    assert (page_three["page"], len(page_three["data"])) == (3, 1)
    assert past_end["data"] == []

    trimmed_search = (
        await client.get(f"{API}/journal", params={"search": "  Entry 2  "}, headers=auth_headers)
    ).json()
    assert trimmed_search["total"] == 1
    assert trimmed_search["data"][0]["title"] == "Entry 2"


@pytest.mark.parametrize(
    "params",
    [{"page": 0}, {"page_size": 0}, {"page_size": 101}],
)
async def test_journal_rejects_out_of_bounds_pagination(client, auth_headers, params):
    response = await client.get(f"{API}/journal", params=params, headers=auth_headers)
    assert response.status_code == 422


async def test_journal_rejects_empty_content(client, auth_headers):
    response = await client.post(f"{API}/journal", json={"title": "Empty", "content": ""}, headers=auth_headers)
    assert response.status_code == 422


@pytest.mark.parametrize(
    "payload",
    [
        {"mood_score": 0, "energy_score": 3},
        {"mood_score": 6, "energy_score": 3},
        {"mood_score": 3, "energy_score": 0},
        {"mood_score": 3, "energy_score": 6},
        {"mood_score": 4, "energy_score": 4, "checkin_date": (date.today() + timedelta(days=1)).isoformat()},
    ],
)
async def test_checkin_endpoint_rejects_invalid_payloads(client, auth_headers, payload):
    response = await client.post(f"{API}/checkins", json=payload, headers=auth_headers)
    assert response.status_code == 422


async def test_checkin_range_and_query_bounds(client, auth_headers):
    today = date.today()
    for offset in (0, 2, 5):
        day = (today - timedelta(days=offset)).isoformat()
        res = await client.post(
            f"{API}/checkins",
            json={"mood_score": 1 if offset == 5 else 5, "energy_score": 5 if offset == 0 else 1, "checkin_date": day},
            headers=auth_headers,
        )
        assert res.status_code == 200

    bounded = await client.get(
        f"{API}/checkins",
        params={"start": (today - timedelta(days=3)).isoformat(), "end": today.isoformat()},
        headers=auth_headers,
    )
    assert bounded.status_code == 200
    assert len(bounded.json()["data"]) == 2

    assert (await client.get(f"{API}/checkins", params={"days": 0}, headers=auth_headers)).status_code == 422
    assert (await client.get(f"{API}/checkins", params={"days": 366}, headers=auth_headers)).status_code == 422


async def test_tag_and_habit_validation_edge_cases(client, auth_headers):
    assert (await client.post(f"{API}/tags", json={"name": "focus", "color": "blue"}, headers=auth_headers)).status_code == 422
    assert (await client.post(f"{API}/tags", json={"name": "   "}, headers=auth_headers)).status_code == 422

    short_hex = await client.post(f"{API}/tags", json={"name": "calm", "color": "#abc"}, headers=auth_headers)
    assert short_hex.status_code == 201
    assert short_hex.json()["data"]["color"] == "#abc"

    assert (await client.post(f"{API}/habits", json={"name": "Run", "target_per_week": 0}, headers=auth_headers)).status_code == 422
    assert (await client.post(f"{API}/habits", json={"name": "Run", "target_per_week": 8}, headers=auth_headers)).status_code == 422

    habit = (await client.post(f"{API}/habits", json={"name": "Walk", "target_per_week": 5}, headers=auth_headers)).json()["data"]
    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    assert (await client.post(f"{API}/habits/{habit['id']}/log", json={"completed_date": tomorrow}, headers=auth_headers)).status_code == 422


async def test_dashboard_and_insights_validate_days_window(client, auth_headers):
    for endpoint in ("/dashboard/summary", "/insights/summary"):
        assert (await client.get(f"{API}{endpoint}", params={"days": 6}, headers=auth_headers)).status_code == 422
        assert (await client.get(f"{API}{endpoint}", params={"days": 366}, headers=auth_headers)).status_code == 422
        assert (await client.get(f"{API}{endpoint}", params={"days": 7}, headers=auth_headers)).status_code == 200


async def test_cross_user_resource_isolation(client, auth_headers):
    checkin = (
        await client.post(f"{API}/checkins", json={"mood_score": 4, "energy_score": 4}, headers=auth_headers)
    ).json()["data"]
    entry = (
        await client.post(f"{API}/journal", json={"title": "Private", "content": "Secret"}, headers=auth_headers)
    ).json()["data"]
    habit = (
        await client.post(f"{API}/habits", json={"name": "Meditate"}, headers=auth_headers)
    ).json()["data"]
    tag = (
        await client.post(f"{API}/tags", json={"name": "sleep"}, headers=auth_headers)
    ).json()["data"]

    second_user = await client.post(
        f"{API}/auth/register",
        json={"email": "other@test.dev", "password": "TestPass123", "full_name": "Other User"},
    )
    other_headers = {"Authorization": f"Bearer {second_user.json()['data']['access_token']}"}

    assert (await client.patch(f"{API}/checkins/{checkin['id']}", json={"mood_score": 1}, headers=other_headers)).status_code == 404
    assert (await client.delete(f"{API}/checkins/{checkin['id']}", headers=other_headers)).status_code == 404
    assert (await client.get(f"{API}/journal/{entry['id']}", headers=other_headers)).status_code == 404
    assert (await client.delete(f"{API}/journal/{entry['id']}", headers=other_headers)).status_code == 404
    assert (await client.get(f"{API}/habits/{habit['id']}", headers=other_headers)).status_code == 404
    assert (await client.post(f"{API}/habits/{habit['id']}/log", json={}, headers=other_headers)).status_code == 404
    assert (await client.patch(f"{API}/tags/{tag['id']}", json={"name": "hijack"}, headers=other_headers)).status_code == 404
    assert (await client.delete(f"{API}/tags/{tag['id']}", headers=other_headers)).status_code == 404
