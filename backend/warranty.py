"""Warranty date arithmetic and status rules (single source of truth)."""

from __future__ import annotations

import calendar
from datetime import date

STATUS_ACTIVE = "active"
STATUS_EXPIRING = "expiring"
STATUS_EXPIRED = "expired"
STATUS_ORDER = (STATUS_ACTIVE, STATUS_EXPIRING, STATUS_EXPIRED)
EXPIRING_WINDOW_DAYS = 30

STATUS_LABELS = {
    STATUS_ACTIVE: "Действующая",
    STATUS_EXPIRING: "Истекает",
    STATUS_EXPIRED: "Истекла",
}


def add_months(start: date, months: int) -> date:
    """Add calendar months, clamping to the last day of the target month.

    For example, 31.01.2026 + 1 month = 28.02.2026.
    """

    if isinstance(months, bool) or not isinstance(months, int) or months <= 0:
        raise ValueError("warranty_months must be a positive integer")
    month_index = start.year * 12 + (start.month - 1) + months
    year, zero_based_month = divmod(month_index, 12)
    month = zero_based_month + 1
    day = min(start.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)


def calculate_warranty(purchase_date: date, months: int, today: date) -> dict:
    """Return the derived end date, calendar days left and automatic status."""

    end_date = add_months(purchase_date, months)
    days_remaining = (end_date - today).days
    if days_remaining < 0:
        status = STATUS_EXPIRED
    elif days_remaining <= EXPIRING_WINDOW_DAYS:
        status = STATUS_EXPIRING
    else:
        status = STATUS_ACTIVE
    return {
        "warranty_end_date": end_date.isoformat(),
        "days_remaining": days_remaining,
        "status": status,
        "status_label": STATUS_LABELS[status],
    }
