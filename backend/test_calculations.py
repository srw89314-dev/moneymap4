import unittest

from calculations import _simulate, build_payoff_plan


class DebtPayoffRolloverTests(unittest.TestCase):
    def test_freed_minimum_rolls_into_next_debt(self):
        debts = [
            {
                "name": "Card A",
                "balance": 200.0,
                "interest_rate": 0.0,
                "minimum_payment": 100.0,
            },
            {
                "name": "Card B",
                "balance": 1000.0,
                "interest_rate": 0.0,
                "minimum_payment": 100.0,
            },
        ]

        months, _, timeline, payoff_order = _simulate(
            debts,
            extra_payment=100.0,
            order_key="balance",
            reverse=False,
        )

        self.assertEqual(months, 4)
        self.assertEqual(timeline[0]["total_balance"], 900.0)
        self.assertEqual(timeline[1]["total_balance"], 600.0)
        self.assertEqual(payoff_order, ["Card A", "Card B"])

    def test_unused_minimum_cascades_in_same_month(self):
        debts = [
            {
                "name": "Tiny Balance",
                "balance": 50.0,
                "interest_rate": 0.0,
                "minimum_payment": 100.0,
            },
            {
                "name": "Next Debt",
                "balance": 1000.0,
                "interest_rate": 0.0,
                "minimum_payment": 100.0,
            },
        ]

        _, _, timeline, _ = _simulate(
            debts,
            extra_payment=0.0,
            order_key="balance",
            reverse=False,
        )

        # Monthly budget is $200. Tiny Balance only needs $50, so the unused
        # $50 immediately cascades to Next Debt after its own $100 minimum.
        self.assertEqual(timeline[0]["total_balance"], 850.0)

    def test_zero_interest_debt_has_no_phantom_interest(self):
        plan = build_payoff_plan(
            [
                {
                    "name": "Zero APR",
                    "balance": 300.0,
                    "interest_rate": 0.0,
                    "minimum_payment": 100.0,
                }
            ],
            strategy="snowball",
            extra_payment=0.0,
        )

        self.assertEqual(plan["months_to_payoff"], 3)
        self.assertEqual(plan["total_interest_paid"], 0.0)
        self.assertEqual(plan["interest_saved_vs_minimum"], 0.0)

    def test_extra_payment_shortens_interest_bearing_plan(self):
        debts = [
            {
                "name": "Card A",
                "balance": 1200.0,
                "interest_rate": 24.0,
                "minimum_payment": 60.0,
            },
            {
                "name": "Card B",
                "balance": 2400.0,
                "interest_rate": 12.0,
                "minimum_payment": 80.0,
            },
        ]

        baseline = build_payoff_plan(debts, "avalanche", extra_payment=0.0)
        accelerated = build_payoff_plan(debts, "avalanche", extra_payment=200.0)

        self.assertLess(
            accelerated["months_to_payoff"],
            baseline["months_to_payoff"],
        )
        self.assertLess(
            accelerated["total_interest_paid"],
            baseline["total_interest_paid"],
        )
        self.assertGreater(accelerated["interest_saved_vs_minimum"], 0.0)


if __name__ == "__main__":
    unittest.main()
