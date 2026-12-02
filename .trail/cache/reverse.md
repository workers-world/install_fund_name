# reverse.py

- InvalidStockCodeError · class · L17-L18 — class InvalidStockCodeError(ValueError)
- StockNotFoundError · class · L21-L22 — class StockNotFoundError(LookupError)
- ReverseUpstreamError · class · L25-L26 — class ReverseUpstreamError(RuntimeError)
- clear_reverse_cache · function · L29-L30 — def clear_reverse_cache() -> None
- normalize_stock_code · function · L33-L37 — def normalize_stock_code(code: str) -> str
- _as_date_str · function · L40-L46 — def _as_date_str(value: object) -> str | None
- rows_from_sina_frame · function · L49-L69 — def rows_from_sina_frame(frame: Any) -> list[dict[str, Any]]
- build_reverse_payload · function · L72-L81 — def build_reverse_payload(stock_code: str, funds: list[dict[str, Any]]) -> dict[str, Any]
- fetch_fund_holders_frame · function · L84-L92 — def fetch_fund_holders_frame(stock_code: str) -> Any
- get_reverse_funds · function · L95-L128 — def get_reverse_funds( stock_code: str, *, fetcher: FrameFetcher | None = None, now_sec: float | None = None, use_cache: bool = True, ) -> dict[str, Any]
- register_reverse_routes · function · L131-L152 — def register_reverse_routes(app: Any) -> None
- reverse_funds · function · L139-L152 — def reverse_funds( stock: str = Query(..., description="A 股代码，如 600519"), ) -> dict[str, Any]
