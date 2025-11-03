import asyncio
import httpx
from datetime import datetime, timezone
from typing import Callable
from .models import Tick

FOREX_PAIRS = [
    "XAUUSD",
    "GBPUSD",
    "EURUSD",
    "USDJPY",
    "GBPJPY",
    "USDCHF",
    "GBPCHF",
    "EURJPY",
    "AUDJPY",
    "AUDCAD",
    "EURAUD",
    "USDCAD",
]

class DataSourceManager:
    def __init__(self, tick_callback: Callable[[Tick], None]):
        self.tick_callback = tick_callback
        self._tasks = []
        self._stopped = asyncio.Event()

    async def start(self):
        self._stopped.clear()
        self._tasks = [asyncio.create_task(self._poll_exchangerates())]
        await self._stopped.wait()

    async def stop(self):
        for t in self._tasks:
            t.cancel()
        self._stopped.set()

    async def _poll_exchangerates(self):
        async with httpx.AsyncClient(timeout=10.0) as client:
            while True:
                for pair in FOREX_PAIRS:
                    base = pair[:3]
                    quote = pair[3:]
                    url = f"https://api.exchangerate.host/latest?base={base}&symbols={quote}"
                    try:
                        r = await client.get(url)
                        if r.status_code == 200:
                            data = r.json()
                            rate = data.get("rates", {}).get(quote)
                            if rate:
                                self.tick_callback(Tick(pair=pair, price=float(rate), ts=datetime.now(timezone.utc)))
                    except Exception:
                        pass
                    await asyncio.sleep(0.12)
                await asyncio.sleep(0.6)
