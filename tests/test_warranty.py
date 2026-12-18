from datetime import date

import pytest

from backend.warranty import add_months, calculate_warranty


@pytest.mark.parametrize(
    ("start", "months", "expected"),
    [
        (date(2026, 1, 5), 12, date(2027, 1, 5)),
        (date(2026, 1, 31), 1, date(2026, 2, 28)),
        (date(2024, 1, 31), 1, date(2024, 2, 29)),
        (date(2024, 2, 29), 12, date(2025, 2, 28)),
        (date(2026, 12, 31), 2, date(2027, 2, 28)),
        (date(2026, 3, 31), 1, date(2026, 4, 30)),
        (date(2026, 11, 30), 3, date(2027, 2, 28)),
    ],
)
def test_add_months_clamps_to_last_day(start, months, expected):
    assert add_months(start, months) == expected


@pytest.mark.parametrize("months", [0, -1, -12, True, False, 1.5, "12", None])
def test_add_months_rejects_non_positive_or_non_integer(months):
    with pytest.raises(ValueError):
        add_months(date(2026, 1, 5), months)


def test_acceptance_status_boundaries_for_january_fifth():
    purchase = date(2026, 1, 5)
    assert calculate_warranty(purchase, 12, date(2026, 12, 5)) == {
        "warranty_end_date": "2027-01-05",
        "days_remaining": 31,
        "status": "active",
        "status_label": "Действующая",
    }
    at_30 = calculate_warranty(purchase, 12, date(2026, 12, 6))
    assert at_30["days_remaining"] == 30
    assert at_30["status"] == "expiring"
    at_26 = calculate_warranty(purchase, 12, date(2026, 12, 10))
    assert at_26["days_remaining"] == 26
    assert at_26["status"] == "expiring"


def test_expiring_on_the_last_day_and_expired_the_next_day():
    on_end = calculate_warranty(date(2025, 1, 5), 12, date(2026, 1, 5))
    assert on_end["days_remaining"] == 0
    assert on_end["status"] == "expiring"
    after_end = calculate_warranty(date(2025, 1, 5), 12, date(2026, 1, 6))
    assert after_end["days_remaining"] == -1
    assert after_end["status"] == "expired"


def test_calendar_day_difference_crosses_month_and_year():
    result = calculate_warranty(date(2025, 12, 31), 1, date(2026, 1, 1))
    assert result["warranty_end_date"] == "2026-01-31"
    assert result["days_remaining"] == 30
    assert result["status"] == "expiring"
