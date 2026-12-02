# lookup.py

- normalize_code · function · L21-L24 — def normalize_code(code: str) -> str
- _cache_enabled · function · L27-L28 — def _cache_enabled() -> bool
- load_stock_map · function · L32-L42 — def load_stock_map() -> dict[str, str]
- load_fund_map · function · L46-L66 — def load_fund_map() -> dict[str, dict[str, str]]
- _nullable_str · function · L69-L75 — def _nullable_str(value: object) -> str | None
- _nullable_float · function · L78-L87 — def _nullable_float(value: object) -> float | None
- load_fund_purchase_map · function · L91-L114 — def load_fund_purchase_map() -> dict[str, dict[str, Any]]
- _normalize_listing_code · function · L117-L121 — def _normalize_listing_code(raw: object) -> str
- _fetch_listing_df · function · L124-L134 — def _fetch_listing_df(listing_type: str)
- _build_fund_listing_map · function · L137-L160 — def _build_fund_listing_map() -> dict[str, dict[str, Any]]
- load_fund_listing_map · function · L164-L173 — def load_fund_listing_map() -> dict[str, dict[str, Any]]
- lookup_record · function · L176-L223 — def lookup_record(code: str, instrument_type: InstrumentType) -> dict[str, Any] | None
- main · function · L226-L250 — def main() -> int
