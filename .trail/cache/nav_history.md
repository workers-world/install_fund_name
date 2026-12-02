# nav_history.py

- InvalidFundCodeError · class · L24-L25 — class InvalidFundCodeError(ValueError)
- InvalidRangeError · class · L28-L29 — class InvalidRangeError(ValueError)
- FundNavNotFoundError · class · L32-L33 — class FundNavNotFoundError(LookupError)
- FundNavUpstreamError · class · L36-L37 — class FundNavUpstreamError(RuntimeError)
- clear_nav_cache · function · L40-L41 — def clear_nav_cache() -> None
- shanghai_today · function · L44-L48 — def shanghai_today(now: datetime | None = None) -> date
- normalize_fund_code · function · L51-L55 — def normalize_fund_code(code: str) -> str
- range_window · function · L58-L64 — def range_window(range_id: str, today: date) -> tuple[date, date]
- _as_date · function · L67-L73 — def _as_date(value: Any) -> date
- build_nav_payload · function · L76-L113 — def build_nav_payload( rows: list[dict[str, Any]], *, code: str, range_id: str, today: date, name: str | None = None, ) -> dict[str, Any]
- rows_from_em_frame · function · L116-L125 — def rows_from_em_frame(frame: Any) -> list[dict[str, Any]]
- fetch_open_fund_nav_rows · function · L128-L140 — def fetch_open_fund_nav_rows(code: str) -> list[dict[str, Any]]
- get_nav_history · function · L143-L172 — def get_nav_history( code: str, range_id: str = "1y", *, today: date | None = None, fetcher: RowFetcher | None = None, now_sec: float | None = None, use_cache: bool = True, ) -> dict[str, Any]
- register_nav_history_routes · function · L175-L197 — def register_nav_history_routes(app: Any) -> None
- get_fund_nav_history · function · L183-L197 — def get_fund_nav_history( code: str, range_id: str = Query("1y", alias="range", description="1m | 3m | 6m | 1y | ytd"), ) -> dict[str, Any]
