import os
import threading
from datetime import datetime, timezone
from types import SimpleNamespace

import boto3
import pytest
from moto import mock_aws

from src.config import Config
from src.repositories.dynamodb import DynamoStore, ensure_tables
from src.repositories.memory import MemoryStore
from src.services import inventory, registry, shelter_requests as reqs
from src.services.context import Actor, Context
from src.utils.clock import FixedClock

T0 = datetime(2026, 12, 17, 10, 0, tzinfo=timezone.utc)


class SerializedClient:
    """moto is not thread-safe, whereas real DynamoDB serialises conflicting transactions server-side.
    This proxy emulates that by running one client call at a time, so concurrency tests exercise OUR conditional
    logic (the part we control). Memory-store tests are genuinely concurrent (its own lock)."""

    def __init__(self, client):
        self._c, self._lock = client, threading.RLock()

    def __getattr__(self, name):
        attr = getattr(self._c, name)
        if not callable(attr):
            return attr

        def locked(*a, **kw):
            with self._lock:
                return attr(*a, **kw)
        return locked


def make_ctx(store, **cfg):
    return Context(store, FixedClock(T0), Config(**cfg))


@pytest.fixture(params=["memory", "dynamodb"])
def ctx(request, monkeypatch):
    if request.param == "memory":
        yield make_ctx(MemoryStore())
        return
    for k, v in {"AWS_ACCESS_KEY_ID": "test", "AWS_SECRET_ACCESS_KEY": "test", "AWS_DEFAULT_REGION": "ap-south-1"}.items():
        monkeypatch.setenv(k, v)
    with mock_aws():
        client = SerializedClient(boto3.client("dynamodb", region_name="ap-south-1"))
        ensure_tables(client, "test")
        yield make_ctx(DynamoStore(client, "test"))


@pytest.fixture
def mctx():
    """Memory-only context for tests that don't need to exercise both stores."""
    return make_ctx(MemoryStore())


def build_world(ctx, n_vols=12):
    admin = Actor("adm1", "admin")
    centre = registry.create_centre(ctx, admin, dict(name="Test Centre", address="1 Test Rd", city="Vellore", lat=12.9714, lng=79.1389, contact_name="C", contact_phone="+91 00000 00000"))
    shelter = registry.create_shelter(ctx, admin, dict(name="Test Shelter", address="2 Test Rd", city="Vellore", lat=12.95, lng=79.14, contact_name="S", contact_phone="+91 00000 00001"))
    w = SimpleNamespace(
        admin=admin, centre=centre, shelter=shelter,
        cm=Actor("cm1", "centre_manager", centre_id=centre["id"]), sm=Actor("sm1", "shelter_manager", shelter_id=shelter["id"]),
        vols=[Actor(f"vol{i}", "volunteer") for i in range(n_vols)],
    )
    w.donation = inventory.register_donation(ctx, w.cm, dict(centre_id=centre["id"], category="blankets", quantity=10, condition="new"))
    w.request = make_request(ctx, w, 8)
    return w


def make_request(ctx, w, qty, category="blankets", urgency="critical", **kw):
    return reqs.create_request(ctx, w.sm, dict(shelter_id=w.shelter["id"], category=category, quantity=qty, urgency=urgency, **kw))


def assert_invariants(ctx):
    """Conservation laws that must hold after ANY sequence of operations."""
    for d in ctx.store.scan("donations"):
        assert min(d["qty_available"], d["qty_reserved"], d["qty_delivered"], d["qty_discarded"]) >= 0, d
        assert d["qty_total"] == d["qty_available"] + d["qty_reserved"] + d["qty_delivered"] + d["qty_discarded"], d
    for r in ctx.store.scan("requests"):
        assert min(r["qty_open"], r["qty_reserved"], r["qty_delivered"]) >= 0, r
        assert r["qty_needed"] == r["qty_open"] + r["qty_reserved"] + r["qty_delivered"], r
    active = {}
    for res in ctx.store.scan("reservations"):
        if res["status"] in ("active", "collected"):
            active[res["donation_id"]] = active.get(res["donation_id"], 0) + res["qty"]
    for d in ctx.store.scan("donations"):
        assert d["qty_reserved"] == active.get(d["id"], 0), "reserved stock must equal live reservations"


def run_concurrently(fns):
    """Run callables simultaneously (barrier-synchronised). Returns [(ok, value_or_exception)]."""
    barrier, out = threading.Barrier(len(fns)), [None] * len(fns)

    def runner(i, fn):
        barrier.wait()
        try:
            out[i] = (True, fn())
        except Exception as e:  # noqa: BLE001 - we want to classify every failure
            out[i] = (False, e)
    ts = [threading.Thread(target=runner, args=(i, f)) for i, f in enumerate(fns)]
    [t.start() for t in ts]
    [t.join(timeout=60) for t in ts]
    return out
