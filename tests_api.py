"""API endpoint tests for the FastAPI backend."""

import csv
import os
import subprocess
import sys
import uuid
from io import StringIO

import pytest
from httpx import ASGITransport, AsyncClient

from backend.main import app

REPO_ROOT = os.path.dirname(os.path.abspath(__file__))
VALID_GTINS = ["614141000012", "614141000029", "614141000036"]
INVALID_GTIN = "614141000019"  # bad check digit


@pytest.fixture
def client():
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://test")


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------


class TestHealth:
    @pytest.mark.anyio
    async def test_health(self, client):
        resp = await client.get("/api/health")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok"}


def test_production_hides_api_docs_and_schema():
    """ENVIRONMENT=production (set in fly.toml) turns off docs and the schema."""
    code = (
        "from backend.main import app; "
        "print(app.docs_url, app.redoc_url, app.openapi_url)"
    )
    env = {**os.environ, "ENVIRONMENT": "production"}
    out = subprocess.run(
        [sys.executable, "-c", code], env=env, capture_output=True, text=True, check=True,
        cwd=REPO_ROOT,
    )
    assert out.stdout.split() == ["None", "None", "None"]


def test_fly_sets_environment_production():
    """Removing [env] from fly.toml would silently re-expose /api/docs."""
    import tomllib

    with open(os.path.join(REPO_ROOT, "fly.toml"), "rb") as f:
        assert tomllib.load(f)["env"]["ENVIRONMENT"] == "production"


# ---------------------------------------------------------------------------
# Sample data + retailers
# ---------------------------------------------------------------------------


class TestSampleAndRetailers:
    @pytest.mark.anyio
    async def test_sample_data(self, client):
        resp = await client.get("/api/sample")
        assert resp.status_code == 200
        data = resp.json()
        assert "csv" in data
        assert "description" in data
        assert "GTIN" in data["csv"]

    @pytest.mark.anyio
    async def test_retailers(self, client):
        resp = await client.get("/api/retailers")
        assert resp.status_code == 200
        data = resp.json()
        assert "Walmart" in data
        assert "description" in data["Walmart"]


# ---------------------------------------------------------------------------
# Validation — text input
# ---------------------------------------------------------------------------


class TestValidateText:
    @pytest.mark.anyio
    async def test_own_data_gets_the_same_full_report_as_the_sample(self, client):
        resp = await client.post("/api/validate", json={"gtins": VALID_GTINS})
        assert resp.status_code == 200
        data = resp.json()
        sample = (await client.post("/api/sample/validate")).json()
        assert set(data.keys()) == set(sample.keys())
        assert data["token"]
        assert len(data["results"]) == 3
        assert data["summary"]["total_gtins"] == 3
        assert data["score"]["grade"] in ("A", "B", "C", "D", "F", "N/A")

    @pytest.mark.anyio
    async def test_invalid_gtin_counted(self, client):
        resp = await client.post("/api/validate", json={"gtins": [INVALID_GTIN]})
        assert resp.status_code == 200
        assert resp.json()["summary"]["critical_issues"] == 1

    @pytest.mark.anyio
    async def test_empty_list_rejected(self, client):
        resp = await client.post("/api/validate", json={"gtins": []})
        assert resp.status_code == 400

    @pytest.mark.anyio
    async def test_gtins_on_one_line_counted_separately(self, client):
        resp = await client.post(
            "/api/validate", json={"gtins": ["614141000012 614141000019, 12345"]}
        )
        assert resp.status_code == 200
        summary = resp.json()["summary"]
        assert summary["total_gtins"] == 3
        assert summary["critical_issues"] == 2

    @pytest.mark.anyio
    async def test_blank_entries_rejected(self, client):
        resp = await client.post("/api/validate", json={"gtins": ["", "  "]})
        assert resp.status_code == 400


# ---------------------------------------------------------------------------
# Validation — sample data (the only path that returns the full report)
# ---------------------------------------------------------------------------


class TestValidateSample:
    @pytest.mark.anyio
    async def test_sample_full_response(self, client):
        resp = await client.post("/api/sample/validate")
        assert resp.status_code == 200
        data = resp.json()
        assert data["token"]
        assert data["score"]["score"] == 82
        assert data["score"]["grade"] == "B"
        # Same summary locked in test_golden.py
        assert data["summary"] == {
            "total_gtins": 46,
            "valid": 40,
            "critical_issues": 6,
            "warnings": 4,
            "clean": 36,
            "duplicate_groups": 2,
            "unique_prefixes": 3,
        }
        assert len(data["results"]) == 46
        assert isinstance(data["executive_summary"], str)
        assert isinstance(data["fix_roadmap"], list)
        assert isinstance(data["before_after"], list)
        assert isinstance(data["gtin14_suggestions"], list)
        assert "checks" in data["retailer_checklists"]["Walmart"]
        assert "matched_pairs" in data["hierarchy"]
        assert data["cost_estimate"] is not None


# ---------------------------------------------------------------------------
# Validation — file upload
# ---------------------------------------------------------------------------


class TestValidateUpload:
    @pytest.mark.anyio
    async def test_csv_upload(self, client):
        csv_content = "GTIN,Product\n614141000012,Test Product\n614141000029,Another Product\n"
        files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
        resp = await client.post("/api/validate/upload", files=files)
        assert resp.status_code == 200
        data = resp.json()
        assert data["token"]
        assert len(data["results"]) == 2
        assert data["summary"]["total_gtins"] == 2

    @pytest.mark.anyio
    async def test_uploaded_file_report_downloads(self, client):
        csv_content = "GTIN,Product\n614141000012,Test Product\n614141000029,Another Product\n"
        files = {"file": ("test.csv", csv_content.encode(), "text/csv")}
        token = (await client.post("/api/validate/upload", files=files)).json()["token"]
        for path in ("csv", "corrected", "pdf"):
            resp = await client.get(f"/api/reports/{path}/{token}")
            assert resp.status_code == 200

    @pytest.mark.anyio
    async def test_csv_upload_auto_detect_column(self, client):
        csv_content = "SKU,UPC Code,Name\n1,614141000012,Widget\n2,614141000029,Gadget\n"
        files = {"file": ("items.csv", csv_content.encode(), "text/csv")}
        resp = await client.post("/api/validate/upload", files=files)
        assert resp.status_code == 200
        data = resp.json()
        assert data["summary"]["total_gtins"] == 2

    @pytest.mark.anyio
    async def test_unsupported_file_type(self, client):
        files = {"file": ("data.json", b'{"gtins":[]}', "application/json")}
        resp = await client.post("/api/validate/upload", files=files)
        assert resp.status_code == 400

    @pytest.mark.anyio
    async def test_column_override(self, client):
        csv_content = "ID,Barcode,Name\n1,614141000012,Widget\n2,614141000029,Gadget\n"
        files = {"file": ("items.csv", csv_content.encode(), "text/csv")}
        resp = await client.post(
            "/api/validate/upload", files=files, params={"gtin_column": "Barcode"}
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["summary"]["total_gtins"] == 2


# ---------------------------------------------------------------------------
# Report downloads
# ---------------------------------------------------------------------------


class TestReports:
    @pytest.fixture
    async def token(self, client):
        resp = await client.post("/api/sample/validate")
        return resp.json()["token"]

    @pytest.mark.anyio
    async def test_csv_report(self, client, token):
        resp = await client.get(f"/api/reports/csv/{token}")
        assert resp.status_code == 200
        assert resp.headers["content-type"] == "text/csv; charset=utf-8"
        reader = csv.reader(StringIO(resp.text))
        header = next(reader)
        assert "GTIN (Original)" in header

    @pytest.mark.anyio
    async def test_corrected_csv(self, client, token):
        resp = await client.get(f"/api/reports/corrected/{token}")
        assert resp.status_code == 200
        reader = csv.reader(StringIO(resp.text))
        header = next(reader)
        assert "Corrected GTIN" in header

    @pytest.mark.anyio
    async def test_pdf_report(self, client, token):
        resp = await client.get(f"/api/reports/pdf/{token}")
        assert resp.status_code == 200
        assert resp.headers["content-type"] == "application/pdf"
        assert resp.content[:4] == b"%PDF"

    @pytest.mark.anyio
    async def test_pdf_with_company_name(self, client, token):
        resp = await client.get(
            f"/api/reports/pdf/{token}", params={"company_name": "Acme Foods"}
        )
        assert resp.status_code == 200
        assert "Acme_Foods" in resp.headers.get("content-disposition", "")

    @pytest.mark.anyio
    async def test_expired_token(self, client):
        resp = await client.get("/api/reports/csv/nonexistent_token")
        assert resp.status_code == 404

    @pytest.mark.anyio
    @pytest.mark.parametrize(
        "path",
        [
            "/api/reports/csv/{t}",
            "/api/reports/corrected/{t}",
            "/api/reports/pdf/{t}",
            "/api/completeness/{t}",
        ],
    )
    async def test_unknown_token_404(self, client, path):
        # A token that was never issued (well-formed or not) must 404 on
        # every report endpoint.
        for t in ("not-a-token", uuid.uuid4().hex):
            resp = await client.get(path.format(t=t))
            assert resp.status_code == 404
            assert resp.json() == {"detail": "Validation result expired or not found."}


# ---------------------------------------------------------------------------
# Data completeness
# ---------------------------------------------------------------------------


class TestCompleteness:
    @pytest.mark.anyio
    async def test_completeness_sample_has_no_file_data(self, client):
        # The sample is validated from its GTIN column only, as before, so
        # there is no product data to analyze.
        token = (await client.post("/api/sample/validate")).json()["token"]
        resp = await client.get(f"/api/completeness/{token}")
        assert resp.status_code == 400

    @pytest.mark.anyio
    async def test_completeness_expired_token(self, client):
        resp = await client.get("/api/completeness/nonexistent")
        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Rate limit: one bucket per visitor
# ---------------------------------------------------------------------------


class TestRateLimitPerVisitor:
    CLOUDFLARE_EDGE = "172.64.10.1"  # inside Cloudflare's published 172.64.0.0/13

    @pytest.fixture(autouse=True)
    def empty_buckets(self):
        app.state.limiter.reset()
        yield
        app.state.limiter.reset()

    @staticmethod
    async def _statuses(client, headers, count):
        return [
            (await client.post("/api/sample/validate", headers=headers)).status_code
            for _ in range(count)
        ]

    @pytest.mark.anyio
    async def test_two_fly_clients_get_separate_limits(self, client):
        first = {"Fly-Client-IP": "203.0.113.10"}
        second = {"Fly-Client-IP": "203.0.113.20"}
        assert await self._statuses(client, first, 11) == [200] * 10 + [429]
        assert await self._statuses(client, second, 10) == [200] * 10
        assert await self._statuses(client, first, 1) == [429]

    @pytest.mark.anyio
    async def test_two_visitors_behind_one_cloudflare_address_get_separate_limits(self, client):
        first = {"Fly-Client-IP": self.CLOUDFLARE_EDGE, "CF-Connecting-IP": "203.0.113.10"}
        second = {"Fly-Client-IP": self.CLOUDFLARE_EDGE, "CF-Connecting-IP": "203.0.113.20"}
        assert await self._statuses(client, first, 11) == [200] * 10 + [429]
        assert await self._statuses(client, second, 10) == [200] * 10

    @pytest.mark.anyio
    async def test_a_direct_caller_cannot_forge_a_new_address(self, client):
        """CF-Connecting-IP counts only when the connection came from Cloudflare."""
        statuses = []
        for i in range(11):
            headers = {"Fly-Client-IP": "203.0.113.10", "CF-Connecting-IP": f"198.51.100.{i}"}
            statuses += await self._statuses(client, headers, 1)
        assert statuses == [200] * 10 + [429]


def test_pdf_report_prints_input_as_plain_text(monkeypatch):
    """Input values reach the PDF escaped, wherever they are printed."""
    import pdf_report
    from gtin_core import validate_batch

    texts = []
    real = pdf_report.Paragraph
    monkeypatch.setattr(
        pdf_report, "Paragraph", lambda text, *a, **k: texts.append(text) or real(text, *a, **k)
    )
    gtin, company = "<b>A & B</b>", "<i>C & D</i>"
    pdf = pdf_report.generate_pdf_report(validate_batch([gtin]), company).getvalue()

    assert pdf.startswith(b"%PDF")
    assert not [x for x in texts if gtin in x or company in x]
    assert "&lt;i&gt;C &amp; D&lt;/i&gt;" in texts
    assert sum("&lt;b&gt;A &amp; B&lt;/b&gt;" in x for x in texts) >= 3
