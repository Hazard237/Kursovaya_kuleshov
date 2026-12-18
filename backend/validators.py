"""Small, dependency-free input validators with field-level errors."""

from __future__ import annotations

import re
from datetime import date
from decimal import Decimal, InvalidOperation

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
INT_RE = re.compile(r"^[+-]?\d+$")
PRICE_RE = re.compile(r"^\d+(?:\.\d{1,2})?$")


class Check:
    """Collect validation errors so a user sees all bad fields at once."""

    def __init__(self) -> None:
        self.errors: dict[str, str] = {}

    def add(self, field: str, message: str) -> None:
        self.errors[field] = message

    def raise_if_errors(self, message: str = "Проверьте правильность заполнения полей.") -> None:
        if self.errors:
            from .errors import ApiError

            raise ApiError(422, "validation_error", message, self.errors)

    def text(
        self,
        value,
        field: str,
        label: str,
        *,
        required: bool = True,
        max_len: int = 255,
        default=None,
    ):
        if value is None:
            value = ""
        if not isinstance(value, str):
            self.add(field, f"Поле «{label}» должно содержать текст.")
            return default
        cleaned = value.strip()
        if not cleaned:
            if required:
                self.add(field, f"Заполните поле «{label}».")
                return default
            return None
        if len(cleaned) > max_len:
            self.add(field, f"Поле «{label}»: не более {max_len} символов.")
            return default
        return cleaned

    def integer(
        self,
        value,
        field: str,
        label: str,
        *,
        minimum: int | None = None,
        maximum: int | None = None,
        missing_message: str | None = None,
        invalid_message: str | None = None,
        too_small_message: str | None = None,
        too_large_message: str | None = None,
        default=None,
    ):
        if value is None or value == "":
            self.add(field, missing_message or f"Заполните поле «{label}».")
            return default
        if isinstance(value, bool):
            self.add(field, invalid_message or f"Поле «{label}» должно быть целым числом.")
            return default
        try:
            if isinstance(value, int):
                number = value
            elif isinstance(value, str) and INT_RE.fullmatch(value.strip()):
                number = int(value.strip())
            else:
                raise ValueError
        except (TypeError, ValueError):
            self.add(field, invalid_message or f"Поле «{label}» должно быть целым числом.")
            return default
        if minimum is not None and number < minimum:
            self.add(field, too_small_message or f"Поле «{label}»: значение не может быть меньше {minimum}.")
            return default
        if maximum is not None and number > maximum:
            self.add(field, too_large_message or f"Поле «{label}»: значение не может быть больше {maximum}.")
            return default
        return number

    def iso_date(
        self,
        value,
        field: str,
        label: str,
        *,
        max_date: date | None = None,
        too_late_message: str | None = None,
        default=None,
    ):
        if not isinstance(value, str) or not DATE_RE.fullmatch(value.strip()):
            self.add(field, f"Укажите дату «{label}» в формате ГГГГ-ММ-ДД.")
            return default
        cleaned = value.strip()
        try:
            parsed = date.fromisoformat(cleaned)
        except ValueError:
            self.add(field, f"Поле «{label}» содержит несуществующую дату.")
            return default
        if max_date is not None and parsed > max_date:
            self.add(field, too_late_message or f"Дата «{label}» не может быть позже текущей даты.")
            return default
        return parsed

    def price(self, value, field: str = "price", label: str = "Стоимость"):
        if value is None or value == "":
            return None
        if isinstance(value, bool):
            self.add(field, "Введите стоимость в рублях, например 15990.00.")
            return None
        try:
            if isinstance(value, int):
                normalized = f"{value}.00"
            elif isinstance(value, float):
                normalized = str(value)
            elif isinstance(value, str):
                normalized = value.strip().replace("\u00a0", "").replace(" ", "").replace(",", ".")
            else:
                raise ValueError
            if not PRICE_RE.fullmatch(normalized):
                raise ValueError
            amount = Decimal(normalized)
            if amount < 0 or amount > Decimal("999999999999.99"):
                raise ValueError
            cents = int((amount * 100).to_integral_exact())
        except (InvalidOperation, ValueError):
            self.add(
                field,
                "Введите стоимость в рублях, например 15990.00 (не более двух знаков после запятой).",
            )
            return None
        return cents
