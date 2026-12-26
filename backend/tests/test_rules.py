from datetime import datetime, timedelta
from decimal import Decimal


def test_boundary():
    from schedule import overlaps

    a = datetime(2026, 1, 2, 8)
    b = a + timedelta(minutes=45)
    assert not overlaps(a, b, b, b + timedelta(minutes=1))
    assert overlaps(a, b, b - timedelta(seconds=1), b)


def test_decimal_money():
    from finance import due, rupees

    assert due(
        [
            dict(kind="Course", amount=Decimal("999.99")),
            dict(kind="Payment", amount=Decimal("500.01")),
        ]
    ) == Decimal("499.98")
    assert rupees(Decimal("12345678.29")) == "INR 1,23,45,678.29"


def test_bank():
    from bank import bank

    questions = list(bank())
    assert len({x["question"] for x in questions}) == 50
    assert len({x["topic"] for x in questions}) == 5
    for x in questions:
        assert x["choices"][x["answer"]] in x["explanation"]
