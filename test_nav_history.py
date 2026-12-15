"""nav_history 区间切片与涨跌幅（不访问 akshare）。"""

from __future__ import annotations

import threading
import time
import unittest
from datetime import date

from nav_history import (
    InvalidFundCodeError,
    InvalidRangeError,
    build_nav_payload,
    clear_nav_cache,
    get_nav_history,
    reset_nav_concurrency_for_tests,
    rows_from_em_frame,
)


def _rows() -> list[dict]:
    return [
        {"date": "2025-12-01", "value": 1.0},
        {"date": "2026-01-02", "value": 1.1},
        {"date": "2026-10-16", "value": 1.2},
    ]


class NavHistoryTests(unittest.TestCase):
    def tearDown(self) -> None:
        clear_nav_cache()
        reset_nav_concurrency_for_tests(concurrency=3)

    def test_ytd_slices_from_jan_1(self) -> None:
        payload = build_nav_payload(
            _rows(),
            code="015692",
            range_id="ytd",
            today=date(2026, 10, 16),
        )
        self.assertEqual([p["date"] for p in payload["points"]], ["2026-01-02", "2026-10-16"])
        self.assertAlmostEqual(payload["summary"]["changePct"], 9.0909, places=3)
        self.assertEqual(payload["summary"]["startValue"], 1.1)
        self.assertEqual(payload["unit"], "nav")

    def test_one_month_keeps_recent_point(self) -> None:
        payload = build_nav_payload(
            _rows(),
            code="015692",
            range_id="1m",
            today=date(2026, 10, 16),
        )
        self.assertEqual([p["date"] for p in payload["points"]], ["2026-10-16"])
        self.assertEqual(payload["summary"]["changePct"], 0)

    def test_rejects_bad_code_and_range(self) -> None:
        with self.assertRaises(InvalidFundCodeError):
            get_nav_history("60051", "1y", today=date(2026, 10, 16), fetcher=lambda _c: _rows())
        with self.assertRaises(InvalidRangeError):
            get_nav_history("015692", "2y", today=date(2026, 10, 16), fetcher=lambda _c: _rows())

    def test_cache_skips_second_fetch(self) -> None:
        calls = {"n": 0}

        def fetch(_code: str) -> list[dict]:
            calls["n"] += 1
            return _rows()

        get_nav_history("015692", "1y", today=date(2026, 10, 16), fetcher=fetch, now_sec=1000)
        get_nav_history("015692", "1y", today=date(2026, 10, 16), fetcher=fetch, now_sec=1001)
        self.assertEqual(calls["n"], 1)

    def test_otc_style_fund_codes_accepted(self) -> None:
        """形似 A 股代码的场外基金（如 000041 / 004243）仍按 6 位基金代码处理。"""
        for fund_code in ("000041", "004243"):
            payload = get_nav_history(
                fund_code,
                "1y",
                today=date(2026, 10, 16),
                fetcher=lambda _c: _rows(),
            )
            self.assertEqual(payload["code"], fund_code)
            self.assertTrue(payload["points"])

    def test_em_frame_columns(self) -> None:
        class Frame:
            columns = ["净值日期", "单位净值", "日增长率"]
            empty = False

            def iterrows(self):
                yield 0, {"净值日期": "2026-10-16", "单位净值": 1.25, "日增长率": 0.1}

        rows = rows_from_em_frame(Frame())
        self.assertEqual(rows, [{"date": "2026-10-16", "value": 1.25}])

    def test_singleflight_same_code_range_fetches_once(self) -> None:
        """并发同 (code, range) miss：只打一次上游。"""
        barrier = threading.Barrier(8)
        calls = {"n": 0}
        lock = threading.Lock()

        def fetch(_code: str) -> list[dict]:
            with lock:
                calls["n"] += 1
            time.sleep(0.05)
            return _rows()

        results: list[dict] = []
        errors: list[BaseException] = []

        def worker() -> None:
            barrier.wait()
            try:
                results.append(
                    get_nav_history(
                        "015692",
                        "1y",
                        today=date(2026, 10, 16),
                        fetcher=fetch,
                        now_sec=2000,
                        use_cache=False,
                    )
                )
            except BaseException as exc:  # noqa: BLE001
                errors.append(exc)

        threads = [threading.Thread(target=worker) for _ in range(8)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=5)

        self.assertEqual(errors, [])
        self.assertEqual(len(results), 8)
        self.assertEqual(calls["n"], 1)
        self.assertEqual({r["code"] for r in results}, {"015692"})

    def test_akshare_semaphore_caps_concurrent_fetches(self) -> None:
        """不同 code 并发时出站不超过信号量上限。"""
        reset_nav_concurrency_for_tests(concurrency=2)
        barrier = threading.Barrier(6)
        active = {"n": 0, "peak": 0}
        lock = threading.Lock()

        def fetch(_code: str) -> list[dict]:
            with lock:
                active["n"] += 1
                active["peak"] = max(active["peak"], active["n"])
            time.sleep(0.08)
            with lock:
                active["n"] -= 1
            return _rows()

        codes = [f"{i:06d}" for i in range(1, 7)]
        errors: list[BaseException] = []

        def worker(code: str) -> None:
            barrier.wait()
            try:
                get_nav_history(
                    code,
                    "1y",
                    today=date(2026, 10, 16),
                    fetcher=fetch,
                    now_sec=3000 + int(code),
                    use_cache=False,
                )
            except BaseException as exc:  # noqa: BLE001
                errors.append(exc)

        threads = [threading.Thread(target=worker, args=(code,)) for code in codes]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=10)

        self.assertEqual(errors, [])
        self.assertLessEqual(active["peak"], 2)
        self.assertGreaterEqual(active["peak"], 1)


if __name__ == "__main__":
    unittest.main()
