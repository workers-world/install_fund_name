# test_nav_history.py

- _rows · function · L18-L23 — def _rows() -> list[dict]
- NavHistoryTests · class · L26-L90 — class NavHistoryTests(unittest.TestCase)
- tearDown · method · L27-L28 — def tearDown(self) -> None
- test_ytd_slices_from_jan_1 · method · L30-L40 — def test_ytd_slices_from_jan_1(self) -> None
- test_one_month_keeps_recent_point · method · L42-L50 — def test_one_month_keeps_recent_point(self) -> None
- test_rejects_bad_code_and_range · method · L52-L56 — def test_rejects_bad_code_and_range(self) -> None
- test_cache_skips_second_fetch · method · L58-L67 — def test_cache_skips_second_fetch(self) -> None
- fetch · function · L61-L63 — def fetch(_code: str) -> list[dict]
- test_otc_style_fund_codes_accepted · method · L69-L79 — def test_otc_style_fund_codes_accepted(self) -> None
- test_em_frame_columns · method · L81-L90 — def test_em_frame_columns(self) -> None
- Frame · class · L82-L87 — class Frame
- iterrows · method · L86-L87 — def iterrows(self)
