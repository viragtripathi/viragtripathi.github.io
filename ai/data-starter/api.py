"""Minimal order API. Every caller is a trusted service in this single-tenant lab."""
import os
import re
from datetime import timezone

import psycopg
from flask import Flask, request
from psycopg.rows import dict_row

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 4096
IDENTIFIER = re.compile(r"[A-Za-z0-9_-]{1,64}")


def connect():
    # Each worker thread holds at most one connection for a short transaction.
    return psycopg.connect(
        host=os.environ["PGHOST"], dbname="orders", user="orders_app",
        password=os.environ["PGPASSWORD"], connect_timeout=4,
        options="-c statement_timeout=4000 -c lock_timeout=2000",
        row_factory=dict_row,
    )


def find(db, order_id):
    return db.execute(
        "SELECT order_id, sku, amount_cents, created_at FROM public.orders WHERE order_id = %s",
        (order_id,),
    ).fetchone()


def response(row, status):
    row["created_at"] = row["created_at"].astimezone(timezone.utc).isoformat()
    return row, status


@app.errorhandler(psycopg.Error)
def unavailable(exc):
    app.logger.error("Database request failed (%s)", exc.sqlstate or type(exc).__name__)
    return {"error": "Database unavailable. Retry with the same order ID."}, 503


@app.get("/healthz")
def health():
    # Process liveness is separate from database readiness.
    return {"ok": True}


@app.get("/orders/<order_id>")
def get_order(order_id):
    if not IDENTIFIER.fullmatch(order_id):
        return {"error": "Invalid order ID."}, 400
    with connect() as db:
        row = find(db, order_id)
    if row is None:
        return {"error": "Order not found."}, 404
    return response(row, 200)


@app.post("/orders")
def create_order():
    order = request.get_json(silent=True)
    if not isinstance(order, dict) or set(order) != {"order_id", "sku", "amount_cents"}:
        return {"error": "Send order_id, sku and amount_cents as JSON."}, 400
    for key in ("order_id", "sku"):
        if not isinstance(order[key], str) or not IDENTIFIER.fullmatch(order[key]):
            return {"error": f"Invalid {key}."}, 400
    amount = order["amount_cents"]
    if type(amount) is not int or not 1 <= amount <= 2_147_483_647:
        return {"error": "Use positive integer cents within the PostgreSQL integer range."}, 400

    with connect() as db:
        # The primary key arbitrates concurrent first writes. Under READ COMMITTED
        # the subsequent SELECT gets a fresh snapshot if another writer won.
        created = db.execute(
            """INSERT INTO public.orders (order_id, sku, amount_cents)
               VALUES (%(order_id)s, %(sku)s, %(amount_cents)s)
               ON CONFLICT (order_id) DO NOTHING RETURNING order_id""",
            order,
        ).fetchone()
        saved = find(db, order["order_id"])
    if saved["sku"] != order["sku"] or saved["amount_cents"] != amount:
        return {"error": "That order ID already has a different payload."}, 409
    return response(saved, 201 if created else 200)
