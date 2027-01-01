"""HTTP integration tests against the local lab only. Adds two synthetic orders."""
import json
import unittest
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from uuid import uuid4


def request(path, data=None):
    body = json.dumps(data).encode() if data is not None else None
    req = Request("http://127.0.0.1:8080" + path, data=body,
                  headers={"Content-Type": "application/json"})
    try:
        result = urlopen(req, timeout=10)
    except HTTPError as error:
        result = error
    with result:
        return result.status, json.load(result)


class Orders(unittest.TestCase):
    def setUp(self):
        self.order = {"order_id": uuid4().hex, "sku": "tea", "amount_cents": 1299}
        self.path = "/orders/" + self.order["order_id"]

    def test_liveness_and_validation(self):
        self.assertEqual(request("/healthz"), (200, {"ok": True}))
        for value in (True, 0, -200, 1.25, 2**31, "1299"):
            self.assertEqual(request("/orders", dict(self.order, amount_cents=value))[0], 400)
        self.assertEqual(request("/orders", dict(self.order, sku=""))[0], 400)
        self.assertEqual(request(self.path)[0], 404)

    def test_retry_and_conflict(self):
        status, row = request("/orders", self.order)
        self.assertEqual(status, 201)
        self.assertIn("created_at", row)
        for key, value in self.order.items():
            self.assertEqual(row[key], value)
        self.assertEqual(request("/orders", self.order), (200, row))
        self.assertEqual(request("/orders", dict(self.order, amount_cents=9))[0], 409)
        self.assertEqual(request(self.path), (200, row))

    def test_parallel_retries(self):
        with ThreadPoolExecutor(max_workers=4) as workers:
            replies = list(workers.map(lambda _: request("/orders", self.order), range(8)))
        self.assertEqual(sorted(status for status, _ in replies), [200] * 7 + [201])
        self.assertTrue(all(row == replies[0][1] for _, row in replies))


if __name__ == "__main__":
    unittest.main(verbosity=2)
