from datetime import datetime, timezone
from typing import Dict, List
from .models import Candle, Tick

class CandleBuilder:
    def __init__(self):
        self._current: Dict[str, Candle] = {}
        self._finished: Dict[str, List[Candle]] = {}

    def add_tick(self, tick: Tick):
        pair = tick.pair
        ts = tick.ts.astimezone(timezone.utc)
        bucket = ts.replace(second=0, microsecond=0)
        key = f"{pair}:{bucket.isoformat()}"
        if pair not in self._finished:
            self._finished[pair] = []
        if key not in self._current:
            c = Candle(pair=pair, start=bucket, open=tick.price, high=tick.price, low=tick.price, close=tick.price)
            self._current[key] = c
        else:
            c = self._current[key]
            if tick.price > c.high:
                c.high = tick.price
            if tick.price < c.low:
                c.low = tick.price
            c.close = tick.price

    def roll_minute(self, now: datetime):
        bucket_now = now.astimezone(timezone.utc).replace(second=0, microsecond=0)
        to_close = [k for k in list(self._current.keys()) if datetime.fromisoformat(k.split(":",1)[1]) < bucket_now]
        for key in to_close:
            pair = key.split(":",1)[0]
            c = self._current.pop(key)
            self._finished[pair].append(c)
            if len(self._finished[pair]) > 600:
                self._finished[pair] = self._finished[pair][-600:]

    def get_recent(self, pair: str, n: int) -> List[Candle]:
        return self._finished.get(pair, [])[-n:]
