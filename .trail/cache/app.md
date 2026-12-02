# app.py

- ApiResponse · class · L33-L36 — class ApiResponse(BaseModel)
- health · function · L40-L41 — def health() -> dict[str, str]
- get_instrument · function · L49-L68 — def get_instrument( code: str, type: InstrumentType = Query( "stock", description="标的类型：stock（A 股）或 fund（基金）", ), ) -> ApiResponse
- LookupRequest · class · L71-L73 — class LookupRequest(BaseModel)
- lookup_instrument · function · L81-L94 — def lookup_instrument(body: LookupRequest) -> ApiResponse
- get_fund_holdings · function · L102-L118 — def get_fund_holdings( code: str, year: str | None = Query( None, description="报告年份，如 2024；默认自动尝试当前年与上一年", ), ) -> ApiResponse
- get_trading_day · function · L126-L142 — def get_trading_day( date: str = Query(..., description="日期，格式 YYYY-MM-DD"), ) -> ApiResponse
- get_trading_days · function · L150-L161 — def get_trading_days( start: str = Query(..., description="起始日期 YYYY-MM-DD（含）"), end: str = Query(..., description="结束日期 YYYY-MM-DD（含）"), ) -> ApiResponse
