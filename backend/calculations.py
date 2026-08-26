"""
Core debt-freedom math: snowball and avalanche payoff simulations.

Snowball orders debts smallest-balance-first (psychological wins).
Avalanche orders debts highest-interest-rate-first (mathematically optimal).

Both simulations put every dollar of "extra payment" toward the top-priority
debt each month, while paying at least the minimum on every other debt.
"""
from datetime import date
from dateutil.relativedelta import relativedelta


def _simulate(debts: list[dict], extra_payment: float, order_key: str, reverse: bool):
    """
    debts: list of {name, balance, interest_rate, minimum_payment}
    order_key: 'balance' for snowball, 'interest_rate' for avalanche
    Returns (months, total_interest, timeline, payoff_order)
    """
    working = [dict(d) for d in debts]
    working.sort(key=lambda d: d[order_key], reverse=reverse)

    month = 0
    total_interest = 0.0
    timeline = []
    payoff_order = []
    max_months = 600  # 50-year safety cap to avoid infinite loops on bad data

    while any(d["balance"] > 0.01 for d in working) and month < max_months:
        month += 1
        available_extra = extra_payment

        for d in working:
            if d["balance"] <= 0.01:
                continue
            monthly_rate = (d["interest_rate"] / 100) / 12
            interest = d["balance"] * monthly_rate
            total_interest += interest
            d["balance"] += interest

        # Pay minimums on everything first
        for d in working:
            if d["balance"] <= 0.01:
                continue
            payment = min(d["minimum_payment"], d["balance"])
            d["balance"] -= payment

        # Dump all extra payment into the highest-priority remaining debt
        for d in working:
            if d["balance"] <= 0.01:
                continue
            if available_extra <= 0:
                break
            payment = min(available_extra, d["balance"])
            d["balance"] -= payment
            available_extra -= payment

        for d in working:
            if d["balance"] <= 0.01 and d["name"] not in payoff_order:
                payoff_order.append(d["name"])

        timeline.append(
            {"month": month, "total_balance": round(sum(max(d["balance"], 0) for d in working), 2)}
        )

    return month, round(total_interest, 2), timeline, payoff_order


def build_payoff_plan(debts: list[dict], strategy: str, extra_payment: float = 0.0):
    order_key = "balance" if strategy == "snowball" else "interest_rate"
    reverse = False if strategy == "snowball" else True

    months, total_interest, timeline, payoff_order = _simulate(
        debts, extra_payment, order_key, reverse
    )

    # Baseline: interest paid with $0 extra, for the "interest saved" comparison
    _, baseline_interest, _, _ = _simulate(debts, 0.0, order_key, reverse)
    interest_saved = round(baseline_interest - total_interest, 2)

    payoff_date = (date.today() + relativedelta(months=months)).strftime("%B %Y")

    return {
        "strategy": strategy,
        "months_to_payoff": months,
        "payoff_date": payoff_date,
        "total_interest_paid": total_interest,
        "interest_saved_vs_minimum": max(interest_saved, 0.0),
        "timeline": timeline,
        "payoff_order": payoff_order,
    }


def debt_freedom_score(debts: list[dict], months_to_payoff: int) -> int:
    """
    Simple, explainable heuristic (0-100):
    - Starts at 100
    - Penalized by average interest rate (higher APR = more penalty)
    - Penalized by how long payoff will take
    """
    if not debts:
        return 100

    avg_rate = sum(d["interest_rate"] for d in debts) / len(debts)
    score = 100 - (avg_rate * 1.4) - (months_to_payoff / 4)
    return max(0, min(100, round(score)))
