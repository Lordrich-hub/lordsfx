from typing import List, Optional

def ema(series: List[float], period: int) -> List[Optional[float]]:
    if not series or period <= 0:
        return []
    k = 2 / (period + 1)
    res: List[Optional[float]] = []
    prev = None
    for v in series:
        if prev is None:
            prev = v
        else:
            prev = (v - prev) * k + prev
        res.append(prev)
    return res


def rsi(series: List[float], period: int) -> List[Optional[float]]:
    n = len(series)
    if n < 2:
        return [None] * n
    gains = [0.0]
    losses = [0.0]
    for i in range(1, n):
        diff = series[i] - series[i - 1]
        gains.append(max(diff, 0.0))
        losses.append(max(-diff, 0.0))
    res: List[Optional[float]] = [None] * n
    avg_gain = sum(gains[1 : period + 1]) / period if n > period else sum(gains) / max(1, n - 1)
    avg_loss = sum(losses[1 : period + 1]) / period if n > period else sum(losses) / max(1, n - 1)
    if n > period:
        rs = (avg_gain / avg_loss) if avg_loss != 0 else float('inf')
        res[period] = 100 - (100 / (1 + rs))
        for i in range(period + 1, n):
            avg_gain = (avg_gain * (period - 1) + gains[i]) / period
            avg_loss = (avg_loss * (period - 1) + losses[i]) / period
            if avg_loss == 0:
                res[i] = 100.0
            else:
                rs = avg_gain / avg_loss
                res[i] = 100 - (100 / (1 + rs))
    else:
        res[-1] = 50.0
    return res


def atr(highs: List[float], lows: List[float], closes: List[float], period: int) -> List[Optional[float]]:
    n = len(highs)
    if n == 0:
        return []
    trs: List[float] = []
    for i in range(n):
        if i == 0:
            trs.append(highs[i] - lows[i])
        else:
            tr = max(highs[i] - lows[i], abs(highs[i] - closes[i - 1]), abs(lows[i] - closes[i - 1]))
            trs.append(tr)
    res: List[Optional[float]] = []
    for i in range(n):
        if i + 1 < period:
            res.append(sum(trs[: i + 1]) / (i + 1))
        else:
            res.append(sum(trs[i + 1 - period : i + 1]) / period)
    return res
