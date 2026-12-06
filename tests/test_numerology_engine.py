from datetime import date

import pytest

from guardian_core.numerology import calculate_profile, gematria, reduce_number


def test_reduce_number():
    assert reduce_number(0) == 0
    assert reduce_number(9) == 9
    assert reduce_number(10) == 1
    assert reduce_number(29) == 2
    assert reduce_number(999) == 9


def test_gematria_values_and_final_letters():
    assert gematria("אבג") == 6
    assert gematria("שלום") == 300 + 30 + 6 + 40
    assert gematria("ך") == gematria("כ")
    assert gematria("hello, שָׁלוֹם") == gematria("שלום")  # non-Hebrew and niqqud ignored


def test_destiny_path_and_cycles_match_worked_example():
    # 15.03.1990: 1+5+0+3+1+9+9+0 = 28 -> 1
    profile = calculate_profile(birth_date=date(1990, 3, 15), full_name="דנה לוי", today=date(2026, 10, 19))
    assert profile.destiny_path == 1
    assert profile.birth_day == 6
    assert profile.reduced_age == 9  # age 36 -> 9
    assert profile.full_name_value == 105  # דנה=59, לוי=46
    assert profile.full_name_number == 6
    assert profile.power_number == 7  # 105 + 1 = 106 -> 7
    assert profile.cycle.year_classic == 1  # 9 + 1 = 10
    assert profile.cycle.year_extended == 1  # 1 + 9 = 10
    assert profile.cycle.month_extended == 2  # Oct: 1 + 1
    assert profile.cycle.day_extended == 3  # 19 -> 1: 2 + 1


def test_age_respects_birthday_not_yet_reached():
    before = calculate_profile(birth_date=date(1990, 12, 31), full_name="דנה", today=date(2026, 10, 19))
    assert before.reduced_age == 8  # age 35


def test_harmony_detected_when_two_numbers_share_a_group():
    # 5.4.1990: destiny 1, birth day 5, both in individual (1,5,7)
    profile = calculate_profile(birth_date=date(1990, 4, 5), full_name="דנה", today=date(2026, 10, 19))
    assert "individual" in profile.harmonies


def test_invalid_input_rejected():
    with pytest.raises(ValueError):
        calculate_profile(birth_date=date(2030, 1, 1), full_name="דנה", today=date(2026, 10, 19))
    with pytest.raises(ValueError):
        calculate_profile(birth_date=date(1990, 1, 1), full_name="Dana", today=date(2026, 10, 19))


def test_chart_compounds_and_life_periods():
    from guardian_core.numerology import calculate_chart

    chart = calculate_chart(first_name="דנה", last_name="לוי", birth_date=date(1990, 3, 15), today=date(2026, 6, 1))
    assert chart["destiny"] == {"compound": 28, "number": 1}
    assert [(p["from_age"], p["to_age"]) for p in chart["periods"]] == [(0, 35), (35, 44), (44, 53), (53, None)]
    assert [p["pinnacle"]["number"] for p in chart["periods"]] == [9, 7, 7, 4]
    assert [p["challenge"] for p in chart["periods"]] == [3, 5, 2, 2]
    assert [p["current"] for p in chart["periods"]] == [False, True, False, False]


def test_couple_rows_sit_side_by_side_and_add_up():
    from guardian_core.numerology import calculate_couple

    rows = calculate_couple(
        first={"first_name": "דנה", "last_name": "לוי", "birth_date": date(1990, 3, 15)},
        second={"first_name": "יואב", "last_name": "כהן", "birth_date": date(1988, 11, 2)},
        today=date(2026, 6, 1),
    )
    assert [r["key"] for r in rows] == ["first_name", "birth_day", "destiny", "vowels", "consonants", "full_name", "year"]
    assert rows[1] == {"key": "birth_day", "first": 6, "second": 2, "together": {"compound": 8, "number": 8}}
    assert all(r["together"]["compound"] == r["first"] + r["second"] for r in rows)
