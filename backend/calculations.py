"""
Core debt-freedom math: snowball and avalanche payoff simulations.

Snowball orders debts smallest-balance-first (psychological wins).
Avalanche orders debts highest-interest-rate-first (mathematically optimal).

Both simulations preserve the user's starting monthly debt-payment budget:
the sum of all original minimum payments plus any chosen extra payment.
When a debt is paid off, its freed minimum payment immediately rolls into
the next priority debt instead of disappearing from the plan.
"""
from datetime import date
from dateutil.relativedelta import relativedelta


def _simulate(debts: list[dict], extra_payment: float, order_key: str, reverse: bool):
    """
    debts: list of {name, balance, interest_rate, minimum_payment}
    order_key: 'balance' for snowball, 'interest_rate' for avalanche

    The monthly payment budget stays constant until all debts are gone.
    This models the defining snowball/avalanche behavior: once one debt is
    eliminated, its old minimum payment becomes attack money for the next
    priority debt.

    Returns (months, total_interest, timeline, payoff_order).
    """
    working = [dict(d) for d in debts]
    working.sort(key=lambda d: d[order_key], reverse=reverse)

    monthly_budget = sum(
        max(d["minimum_payment"], 0.0) for d in working
    ) + max(extra_payment, 0.0)

    month = 0
    total_interest = 0.0
    timeline = []
    payoff_order = []
    max_months = 600  # 50-year safety cap to avoid infinite loops on bad data

    while any(d["balance"] > 0.01 for d in working) and month < max_months:
        month += 1

        # Interest accrues before this month's payments.
        for d in working:
            if d["balance"] <= 0.01:
                continue
            monthly_rate = (d["interest_rate"] / 100) / 12
            interest = d["balance"] * monthly_rate
            total_interest += interest
            d["balance"] += interest

        amount_spent = 0.0

        # First satisfy each active debt's minimum payment. If a balance is
        # smaller than its minimum, only the remaining balance is paid.
        for d in working:
            if d["balance"] <= 0.01:
                continue
            payment = min(max(d["minimum_payment"], 0.0), d["balance"])
            d["balance"] -= payment
            amount_spent += payment

        # Everything left in the original monthly budget is attack money.
        # This includes the explicit extra payment plus minimum payments
        # freed by debts that are already gone (or paid off mid-month).
        available_attack_payment = max(monthly_budget - amount_spent, 0.0)

        # Apply attack money in strategy priority order. If the current target
        # is paid off with money still left, immediately cascade the remainder
        # to the next debt in the same month.
        for d in working:
            if d["balance"] <= 0.01:
                continue
            if available_attack_payment <= 0:
                break
            payment = min(available_attack_payment, d["balance"])
            d["balance"] -= payment
            available_attack_payment -= payment

        for d in working:
            if d["balance"] <= 0.01 and d["name"] not in payoff_order:
                payoff_order.append(d["name"])

        timeline.append(
            {
                "month": month,
                "total_balance": round(
                    sum(max(d["balance"], 0) for d in working), 2
                ),
            }
        )

    return month, round(total_interest, 2), timeline, payoff_order


def build_payoff_plan(debts: list[dict], strategy: str, extra_payment: float = 0.0):
    order_key = "balance" if strategy == "snowball" else "interest_rate"
    reverse = False if strategy == "snowball" else True

    months, total_interest, timeline, payoff_order = _simulate(
        debts, extra_payment, order_key, reverse
    )

    # Baseline: same rollover strategy with no user-selected extra payment.
    # This answers "what does my extra payment save me?" without pretending
    # freed minimum payments disappear after a payoff.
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
