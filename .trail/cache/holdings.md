# holdings.py

- FundNotFoundError · class · L19-L20 — class FundNotFoundError(ValueError)
- HoldingsCacheNotFoundError · class · L23-L24 — class HoldingsCacheNotFoundError(FileNotFoundError)
- InvalidHoldingsPathError · class · L27-L28 — class InvalidHoldingsPathError(ValueError)
- _holdings_live_on_miss · function · L31-L37 — def _holdings_live_on_miss() -> bool
- _holdings_cache_filename · function · L40-L45 — def _holdings_cache_filename(code: str) -> str
- _holdings_cache_path · function · L48-L56 — def _holdings_cache_path(code: str) -> Path
- _parse_quarter_key · function · L59-L64 — def _parse_quarter_key(period: str) -> tuple[int, int]
- _normalize_stock_code · function · L67-L71 — def _normalize_stock_code(raw: object) -> str
- _fetch_holdings_from_api · function · L74-L108 — def _fetch_holdings_from_api(code: str, year: str) -> dict[str, Any]
- _fetch_live_holdings · function · L111-L141 — def _fetch_live_holdings(code: str, year: str | None = None) -> dict[str, Any]
- _write_holdings_cache · function · L144-L147 — def _write_holdings_cache(data: dict[str, Any]) -> None
- fetch_top_holdings · function · L150-L175 — def fetch_top_holdings(code: str, year: str | None = None) -> dict[str, Any]
