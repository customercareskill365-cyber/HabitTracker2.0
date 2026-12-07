"""Tier 1 Happy-Path E2E Tests — Hero Progress, Week Strip, Filters, Cards & Habit Modal (F07–F11)."""

from __future__ import annotations

import re

from playwright.sync_api import expect

from e2e.helpers import (
    DESKTOP,
    HABIT_COLORS,
    HABIT_ICONS,
    MIDWEEK_CLOCK_ISO,
    MIDWEEK_TODAY,
    MOBILE,
    TABLET,
    TIME_OF_DAY_OPTIONS,
    assert_no_horizontal_overflow,
    build_habit,
    build_seed_data,
    click_nav,
    create_habit_via_modal,
    date_key_offset,
    date_range_ending,
    get_computed_color_rgba,
    get_effective_bg_rgba,
    get_habit_card_ids,
    get_linear_progress_ratio,
    get_svg_ring_metrics,
    habit_exists_in_any_log,
    is_logged_in_storage,
    open_app_context,
    read_storage_data,
    visible_testid,
    week_keys_for_date,
)
from e2e.registry import RunContext, register_test


# ===========================================================================
# F07 — Hero Streak Momentum Banner & Daily Progress Visualizations (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F07",
    "T1-F07-01_hero_streak_banner_live_momentum_and_remaining_copy",
    "Verify Hero Streak Banner displays live N-DAY STREAK and transitions plural -> singular -> all-complete remaining copy.",
    tags=("today", "hero", "streak"),
)
def t1_f07_01_hero_streak_banner_live_momentum_and_remaining_copy(ctx: RunContext) -> None:
    d0 = MIDWEEK_TODAY
    d1 = date_key_offset(d0, -1)
    d2 = date_key_offset(d0, -2)
    habits = [
        build_habit("h1", "Deep Work", order=0),
        build_habit("h2", "Read", order=1),
        build_habit("h3", "Walk", order=2),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={d0: ["h1"], d1: ["h1"], d2: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "hero-streak-banner")).to_be_visible()
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b3-DAY STREAK\b", re.I))
        rem_text = visible_testid(page, "hero-remaining-text").inner_text()
        assert re.search(r"\b2\s+habits\b", rem_text, re.I), f"Expected plural '2 habits' copy, got {rem_text!r}"

        visible_testid(page, "habit-toggle-h2").click()
        rem_text_1 = visible_testid(page, "hero-remaining-text").inner_text()
        assert re.search(r"\b1\s+habit\b(?!s)", rem_text_1, re.I), f"Expected singular '1 habit' copy, got {rem_text_1!r}"

        visible_testid(page, "habit-toggle-h3").click()
        rem_text_0 = visible_testid(page, "hero-remaining-text").inner_text()
        assert not re.search(r"\b[1-9]\s+habit", rem_text_0, re.I), f"Unexpected remaining count at 100%: {rem_text_0!r}"
        assert re.search(r"all|complete|perfect|done", rem_text_0, re.I), f"Expected completion celebration copy, got {rem_text_0!r}"


@register_test(
    1,
    "F07",
    "T1-F07-02_desktop_progress_ring_svg_and_ratio_math",
    "Verify Desktop SVG radial progress ring stroke-dashoffset, percentage, and ratio at 0/4, 2/4, and 4/4.",
    tags=("today", "progress-ring", "desktop"),
)
def t1_f07_02_desktop_progress_ring_svg_and_ratio_math(ctx: RunContext) -> None:
    habits = [build_habit(f"h{i}", f"Habit {i}", order=i - 1) for i in range(1, 5)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        ring = visible_testid(page, "progress-ring-svg")
        expect(ring).to_be_visible()

        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("0%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"0\s*/\s*4"))
        m0 = get_svg_ring_metrics(ring)
        assert m0["circumference"] > 100
        assert abs(m0["dashoffset"] - m0["circumference"]) <= 2.5, f"At 0%, dashoffset={m0}"

        visible_testid(page, "habit-toggle-h1").click()
        visible_testid(page, "habit-toggle-h2").click()
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("50%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"2\s*/\s*4"))
        m50 = get_svg_ring_metrics(ring)
        assert abs(m50["dashoffset"] - m50["circumference"] * 0.5) <= 2.5, f"At 50%, dashoffset={m50}"

        visible_testid(page, "habit-toggle-h3").click()
        visible_testid(page, "habit-toggle-h4").click()
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("100%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"4\s*/\s*4"))
        m100 = get_svg_ring_metrics(ring)
        assert abs(m100["dashoffset"] - 0.0) <= 2.5, f"At 100%, dashoffset={m100}"


@register_test(
    1,
    "F07",
    "T1-F07-03_mobile_linear_progress_bar_and_ratio_updates",
    "Verify Mobile renders linear progress bar (not SVG ring) and updates fill ratio at 0/3, 2/3, and 3/3.",
    tags=("today", "progress-bar", "mobile"),
)
def t1_f07_03_mobile_linear_progress_bar_and_ratio_updates(ctx: RunContext) -> None:
    habits = [build_habit(f"h{i}", f"Mobile Habit {i}", order=i - 1) for i in range(1, 4)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=MOBILE, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        bar = visible_testid(page, "progress-linear-bar")
        expect(bar).to_be_visible()
        expect(visible_testid(page, "progress-ring-svg")).to_have_count(0)

        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("0%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"0\s*/\s*3"))
        assert get_linear_progress_ratio(bar) <= 0.05

        visible_testid(page, "habit-toggle-h1").click()
        visible_testid(page, "habit-toggle-h2").click()
        page.wait_for_timeout(320)
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("67%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"2\s*/\s*3"))
        r67 = get_linear_progress_ratio(bar)
        assert 0.62 <= r67 <= 0.72, f"Expected ~67% linear bar fill, got {r67:.2f}"

        visible_testid(page, "habit-toggle-h3").click()
        page.wait_for_timeout(320)
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("100%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"3\s*/\s*3"))
        r100 = get_linear_progress_ratio(bar)
        assert r100 >= 0.96, f"Expected ~100% linear bar fill, got {r100:.2f}"


@register_test(
    1,
    "F07",
    "T1-F07-04_tablet_progress_ring_and_top_habit_streak_card",
    "Verify Tablet (768x1024) displays SVG progress ring (w-32), 50% ratio, and Top Habit Streak card.",
    tags=("today", "tablet", "progress-ring"),
)
def t1_f07_04_tablet_progress_ring_and_top_habit_streak_card(ctx: RunContext) -> None:
    days_5 = date_range_ending(MIDWEEK_TODAY, 5)
    habits = [
        build_habit("h1", "2L Hydration", icon="droplets", order=0),
        build_habit("h2", "Evening Sketch", order=1),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={d: ["h1"] for d in days_5})
    with open_app_context(ctx, viewport=TABLET, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        ring = visible_testid(page, "progress-ring-svg")
        expect(ring).to_be_visible()
        rbox = ring.bounding_box()
        assert rbox is not None and 115 <= rbox["width"] <= 145, f"Expected ~128px (w-32) Tablet ring, got {rbox}"
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("50%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"1\s*/\s*2"))
        top_card = visible_testid(page, "top-habit-streak-card")
        expect(top_card).to_be_visible()
        expect(top_card).to_contain_text("2L Hydration")
        expect(top_card).to_contain_text("5")


@register_test(
    1,
    "F07",
    "T1-F07-05_desktop_weekly_consistency_exact_math",
    "Verify Desktop weekly-consistency displays exact X / Y CHECK-INS (Z%) and updates live on toggle.",
    tags=("today", "weekly-consistency"),
)
def t1_f07_05_desktop_weekly_consistency_exact_math(ctx: RunContext) -> None:
    habits = [
        build_habit("h1", "Study", target_days_per_week=5, order=0),
        build_habit("h2", "Workout", target_days_per_week=5, order=1),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1", "h2"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        wc = visible_testid(page, "weekly-consistency")
        expect(wc).to_be_visible()
        expect(wc).to_contain_text(re.compile(r"2\s*/\s*10.*20%", re.I))

        visible_testid(page, "habit-toggle-h2").click()
        expect(wc).to_contain_text(re.compile(r"1\s*/\s*10.*10%", re.I))


@register_test(
    1,
    "F07",
    "T1-F07-06_desktop_right_rail_top_streak_and_remaining_focus_cards",
    "Verify Desktop right-rail Top Habit Streak and Remaining Focus insight cards derive live from habits.",
    tags=("today", "insights"),
)
def t1_f07_06_desktop_right_rail_top_streak_and_remaining_focus_cards(ctx: RunContext) -> None:
    days_7 = date_range_ending(MIDWEEK_TODAY, 7)
    days_3 = date_range_ending(MIDWEEK_TODAY, 3)
    habits = [
        build_habit("h1", "Hydration", order=0),
        build_habit("h2", "Reading", order=1),
        build_habit("h3", "Evening Sketch", time_of_day="evening", order=2),
    ]
    logs: dict[str, list[str]] = {}
    for d in days_7:
        logs.setdefault(d, []).append("h1")
    for d in days_3:
        logs.setdefault(d, []).append("h2")
    seed = build_seed_data(ctx, habits=habits, logs_by_date=logs)

    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        top = visible_testid(page, "top-habit-streak-card")
        expect(top).to_contain_text("Hydration")
        expect(top).to_contain_text("7")

        rem = visible_testid(page, "remaining-focus-card")
        expect(rem).to_be_visible()
        expect(rem).to_contain_text("1")
        expect(rem).to_contain_text("Evening Sketch")

        visible_testid(page, "habit-toggle-h3").click()
        rem_after = rem.inner_text()
        assert not re.search(r"\b1\s+remaining\b", rem_after, re.I)
        assert re.search(r"0|complete|all|done|clear", rem_after, re.I)


# ===========================================================================
# F08 — Interactive 7-Day Week Strip (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F08",
    "T1-F08-01_week_strip_renders_7_consecutive_days_with_today_selected",
    "Verify 7-day week strip renders Mon–Sun consecutive tiles with today selected (aria-pressed='true').",
    tags=("week-strip", "today"),
)
def t1_f08_01_week_strip_renders_7_consecutive_days_with_today_selected(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Focus", order=0)], week_start="mon")
    expected_keys = week_keys_for_date(MIDWEEK_TODAY, "mon")  # 2026-12-07 .. 2026-12-13

    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        strip = visible_testid(page, "week-strip")
        expect(strip).to_be_visible()
        tiles = strip.locator('[data-testid^="week-day-"]')
        expect(tiles).to_have_count(7)

        actual_keys = [
            (tiles.nth(i).get_attribute("data-testid") or "").removeprefix("week-day-")
            for i in range(7)
        ]
        assert actual_keys == expected_keys, f"Expected week keys {expected_keys}, got {actual_keys}"
        for d in expected_keys:
            tile = visible_testid(page, f"week-day-{d}")
            expect(tile).to_have_attribute("aria-pressed", "true" if d == MIDWEEK_TODAY else "false")

        strip_text = strip.inner_text().upper()
        for abbr in ("MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"):
            assert abbr in strip_text, f"Missing weekday label {abbr} in week-strip"


@register_test(
    1,
    "F08",
    "T1-F08-02_select_past_day_and_toggle_checkin_updates_past_log_only",
    "Verify selecting yesterday on week-strip toggles check-in strictly for yesterday without altering today.",
    tags=("week-strip", "past-day"),
)
def t1_f08_02_select_past_day_and_toggle_checkin_updates_past_log_only(ctx: RunContext) -> None:
    yesterday = date_key_offset(MIDWEEK_TODAY, -1)  # 2026-12-08 (Tuesday, in same week as Wed)
    habits = [build_habit("h1", "Study", order=0), build_habit("h2", "Walk", order=1)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, f"week-day-{yesterday}").click()
        expect(visible_testid(page, f"week-day-{yesterday}")).to_have_attribute("aria-pressed", "true")

        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"1\s*/\s*2"))

        data = read_storage_data(page)
        assert is_logged_in_storage(data, yesterday, "h1"), "Yesterday log was not saved"
        assert not is_logged_in_storage(data, MIDWEEK_TODAY, "h1"), "Today log should remain untouched"

        visible_testid(page, "week-today-btn").click()
        expect(visible_testid(page, f"week-day-{MIDWEEK_TODAY}")).to_have_attribute("aria-pressed", "true")
        expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "false")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"0\s*/\s*2"))


@register_test(
    1,
    "F08",
    "T1-F08-03_week_prev_and_next_navigation",
    "Verify week-prev-btn and week-next-btn shift the 7-day window by exact +/-7 day increments.",
    tags=("week-strip", "navigation"),
)
def t1_f08_03_week_prev_and_next_navigation(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Focus", order=0)])
    base_week = week_keys_for_date(MIDWEEK_TODAY, "mon")
    prev1 = [date_key_offset(d, -7) for d in base_week]
    prev2 = [date_key_offset(d, -14) for d in base_week]

    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        def _current_keys() -> list[str]:
            tiles = visible_testid(page, "week-strip").locator('[data-testid^="week-day-"]')
            return [
                (tiles.nth(i).get_attribute("data-testid") or "").removeprefix("week-day-")
                for i in range(tiles.count())
            ]

        assert _current_keys() == base_week
        visible_testid(page, "week-prev-btn").click()
        assert _current_keys() == prev1
        visible_testid(page, "week-prev-btn").click()
        assert _current_keys() == prev2
        visible_testid(page, "week-next-btn").click()
        assert _current_keys() == prev1
        visible_testid(page, "week-next-btn").click()
        assert _current_keys() == base_week


@register_test(
    1,
    "F08",
    "T1-F08-04_today_jump_button_returns_from_past_week_and_past_day",
    "Verify week-today-btn jumps back to current week and selects today from a selected historical week.",
    tags=("week-strip", "today-jump"),
)
def t1_f08_04_today_jump_button_returns_from_past_week_and_past_day(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Focus", order=0)])
    past_target = date_key_offset(week_keys_for_date(MIDWEEK_TODAY, "mon")[0], -14)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "week-prev-btn").click()
        visible_testid(page, "week-prev-btn").click()
        visible_testid(page, f"week-day-{past_target}").click()
        expect(visible_testid(page, f"week-day-{past_target}")).to_have_attribute("aria-pressed", "true")
        expect(visible_testid(page, f"week-day-{MIDWEEK_TODAY}")).to_have_count(0)

        expect(visible_testid(page, "week-today-btn")).to_be_visible()
        visible_testid(page, "week-today-btn").click()
        expect(visible_testid(page, f"week-day-{MIDWEEK_TODAY}")).to_be_visible()
        expect(visible_testid(page, f"week-day-{MIDWEEK_TODAY}")).to_have_attribute("aria-pressed", "true")


@register_test(
    1,
    "F08",
    "T1-F08-05_future_day_tiles_are_disabled",
    "Verify every future day tile (> todayKey) in the current week carries the HTML disabled attribute.",
    tags=("week-strip", "future-guard"),
)
def t1_f08_05_future_day_tiles_are_disabled(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Focus", order=0)], week_start="mon")
    week = week_keys_for_date(MIDWEEK_TODAY, "mon")
    future_keys = [d for d in week if d > MIDWEEK_TODAY]
    assert len(future_keys) == 4  # Thu, Fri, Sat, Sun

    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        for fd in future_keys:
            tile = visible_testid(page, f"week-day-{fd}")
            expect(tile).to_be_disabled()
            expect(tile).to_have_attribute("aria-pressed", "false")
        expect(visible_testid(page, f"week-day-{MIDWEEK_TODAY}")).to_have_attribute("aria-pressed", "true")


@register_test(
    1,
    "F08",
    "T1-F08-06_mon_vs_sun_week_start_and_mobile_1_letter_labels",
    "Verify Monday vs Sunday week-start alignment on Desktop and compact 1-letter day headers on Mobile.",
    tags=("week-strip", "week-start", "mobile"),
)
def t1_f08_06_mon_vs_sun_week_start_and_mobile_1_letter_labels(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Focus", order=0)], week_start="mon")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        tiles = visible_testid(page, "week-strip").locator('[data-testid^="week-day-"]')
        assert tiles.first.get_attribute("data-testid") == f"week-day-{week_keys_for_date(MIDWEEK_TODAY, 'mon')[0]}"

        click_nav(page, "settings")
        visible_testid(page, "week-start-sun").click()
        click_nav(page, "today")
        sun_week = week_keys_for_date(MIDWEEK_TODAY, "sun")
        tiles = visible_testid(page, "week-strip").locator('[data-testid^="week-day-"]')
        assert tiles.first.get_attribute("data-testid") == f"week-day-{sun_week[0]}"
        assert tiles.last.get_attribute("data-testid") == f"week-day-{sun_week[6]}"
        assert "SUN" in tiles.first.inner_text().upper()

    with open_app_context(ctx, viewport=MOBILE, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_no_horizontal_overflow(page)
        strip = visible_testid(page, "week-strip")
        tiles = strip.locator('[data-testid^="week-day-"]')
        expect(tiles).to_have_count(7)
        # First tile on Mobile shows compact single-letter 'M' (not full 'MONDAY')
        first_lines = [ln.strip() for ln in tiles.first.inner_text().splitlines() if ln.strip()]
        assert any(ln.upper() in ("M", "MON") for ln in first_lines), f"Unexpected mobile day tile label: {first_lines}"


# ===========================================================================
# F09 — Habit Filter Chips & Empty States (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F09",
    "T1-F09-01_default_all_filter_active_and_live_counts",
    "Verify All filter chip is active by default and all 3 chips display accurate live counts (All 3 / Remaining 2 / Completed 1).",
    tags=("filters", "today"),
)
def t1_f09_01_default_all_filter_active_and_live_counts(ctx: RunContext) -> None:
    habits = [build_habit("h1", "One", order=0), build_habit("h2", "Two", order=1), build_habit("h3", "Three", order=2)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "filter-all")).to_have_attribute("aria-pressed", "true")
        expect(visible_testid(page, "filter-remaining")).to_have_attribute("aria-pressed", "false")
        expect(visible_testid(page, "filter-completed")).to_have_attribute("aria-pressed", "false")
        expect(visible_testid(page, "filter-all")).to_contain_text("3")
        expect(visible_testid(page, "filter-remaining")).to_contain_text("2")
        expect(visible_testid(page, "filter-completed")).to_contain_text("1")
        assert get_habit_card_ids(page) == ["h1", "h2", "h3"]


@register_test(
    1,
    "F09",
    "T1-F09-02_filter_remaining_shows_only_unchecked",
    "Verify clicking Remaining filter shows strictly unchecked habits and updates aria-pressed.",
    tags=("filters", "remaining"),
)
def t1_f09_02_filter_remaining_shows_only_unchecked(ctx: RunContext) -> None:
    habits = [build_habit("h1", "Done One", order=0), build_habit("h2", "Pending A", order=1), build_habit("h3", "Pending B", order=2)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "filter-remaining").click()
        expect(visible_testid(page, "filter-remaining")).to_have_attribute("aria-pressed", "true")
        expect(visible_testid(page, "filter-all")).to_have_attribute("aria-pressed", "false")
        expect(visible_testid(page, "filter-completed")).to_have_attribute("aria-pressed", "false")
        assert get_habit_card_ids(page) == ["h2", "h3"]
        expect(visible_testid(page, "habit-card-h1")).to_have_count(0)


@register_test(
    1,
    "F09",
    "T1-F09-03_filter_completed_shows_only_checked",
    "Verify clicking Completed filter shows strictly checked habits and updates aria-pressed.",
    tags=("filters", "completed"),
)
def t1_f09_03_filter_completed_shows_only_checked(ctx: RunContext) -> None:
    habits = [build_habit("h1", "Done One", order=0), build_habit("h2", "Pending A", order=1), build_habit("h3", "Pending B", order=2)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "filter-completed").click()
        expect(visible_testid(page, "filter-completed")).to_have_attribute("aria-pressed", "true")
        expect(visible_testid(page, "filter-all")).to_have_attribute("aria-pressed", "false")
        assert get_habit_card_ids(page) == ["h1"]
        expect(visible_testid(page, "habit-card-h2")).to_have_count(0)


@register_test(
    1,
    "F09",
    "T1-F09-04_live_counts_update_on_toggle",
    "Verify checking in a habit updates Remaining and Completed chip counts live without page reload.",
    tags=("filters", "live-update"),
)
def t1_f09_04_live_counts_update_on_toggle(ctx: RunContext) -> None:
    habits = [build_habit("h1", "One", order=0), build_habit("h2", "Two", order=1), build_habit("h3", "Three", order=2)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-toggle-h2").click()
        expect(visible_testid(page, "filter-all")).to_contain_text("3")
        expect(visible_testid(page, "filter-remaining")).to_contain_text("1")
        expect(visible_testid(page, "filter-completed")).to_contain_text("2")


@register_test(
    1,
    "F09",
    "T1-F09-05_empty_state_and_load_starter_habits",
    "Verify empty store renders today-empty-state and load-starters-btn populates habits cleanly.",
    tags=("empty-state", "starters"),
)
def t1_f09_05_empty_state_and_load_starter_habits(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        expect(visible_testid(page, "load-starters-btn")).to_be_visible()
        visible_testid(page, "load-starters-btn").click()
        expect(visible_testid(page, "today-empty-state")).to_have_count(0)
        ids = get_habit_card_ids(page)
        assert len(ids) >= 3
        expect(visible_testid(page, "filter-all")).to_contain_text(str(len(ids)))


@register_test(
    1,
    "F09",
    "T1-F09-06_desktop_helper_text_and_mobile_scroll_bar",
    "Verify Desktop filter bar displays 'Click any habit to check in' hint and Mobile renders chips with zero page overflow.",
    tags=("filters", "responsive"),
)
def t1_f09_06_desktop_helper_text_and_mobile_scroll_bar(ctx: RunContext) -> None:
    habits = [build_habit("h1", "One", order=0), build_habit("h2", "Two", order=1)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(page.get_by_text("Click any habit to check in", exact=False)).to_be_visible()

    with open_app_context(ctx, viewport=MOBILE, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_no_horizontal_overflow(page)
        for tid in ("filter-all", "filter-remaining", "filter-completed"):
            expect(visible_testid(page, tid)).to_be_visible()


# ===========================================================================
# F10 — Interactive Habit Cards & Reordering (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F10",
    "T1-F10-01_click_toggle_updates_aria_pressed_and_visual_state",
    "Verify clicking habit-toggle flips aria-pressed, updates Check in -> Done badge, changes bg, and persists across reload.",
    tags=("habit-card", "toggle"),
)
def t1_f10_01_click_toggle_updates_aria_pressed_and_visual_state(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Read 25 Pages", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        card = visible_testid(page, "habit-card-h1")
        toggle = visible_testid(page, "habit-toggle-h1")
        expect(toggle).to_have_attribute("aria-pressed", "false")
        expect(card).to_contain_text(re.compile(r"check in", re.I))
        bg_before = get_effective_bg_rgba(card)

        toggle.click()
        expect(toggle).to_have_attribute("aria-pressed", "true")
        expect(card).to_contain_text(re.compile(r"\bdone\b", re.I))
        page.mouse.move(0, 0)
        page.wait_for_timeout(180)
        bg_after = get_effective_bg_rgba(card)
        assert bg_before != bg_after, "Completed card background did not change from pending state"

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "true")


@register_test(
    1,
    "F10",
    "T1-F10-02_keyboard_enter_and_space_toggle",
    "Verify focusing habit-toggle supports Enter & Space activation while Space prevents page scroll.",
    tags=("habit-card", "keyboard", "a11y"),
)
def t1_f10_02_keyboard_enter_and_space_toggle(ctx: RunContext) -> None:
    # Seed 10 habits on a short 600px viewport so scrollHeight > innerHeight (non-vacuous scroll check)
    habits = [build_habit(f"h{i}", f"Keyboard Habit {i}", order=i - 1) for i in range(1, 11)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(
        ctx, viewport={"width": 1280, "height": 600}, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, _):
        is_scrollable = page.evaluate("() => document.documentElement.scrollHeight > window.innerHeight")
        assert is_scrollable, "Viewport should be scrollable for non-vacuous Space scroll-prevention check"

        toggle = visible_testid(page, "habit-toggle-h1")
        toggle.focus()
        page.keyboard.press("Enter")
        expect(toggle).to_have_attribute("aria-pressed", "true")

        y_before = page.evaluate("() => window.scrollY")
        page.keyboard.press("Space")
        expect(toggle).to_have_attribute("aria-pressed", "false")
        page.wait_for_timeout(100)
        y_after = page.evaluate("() => window.scrollY")
        assert y_after == y_before, f"Space key scrolled page from {y_before} to {y_after}"


@register_test(
    1,
    "F10",
    "T1-F10-03_card_displays_metadata_streak_weekly_ratio_and_time",
    "Verify habit card displays title, description, time of day, Nd streak, X/Y wk ratio, and inline SVG icon.",
    tags=("habit-card", "metadata"),
)
def t1_f10_03_card_displays_metadata_streak_weekly_ratio_and_time(ctx: RunContext) -> None:
    d0 = MIDWEEK_TODAY
    d1 = date_key_offset(d0, -1)
    habits = [
        build_habit(
            "h1",
            "Design Practice",
            description="30m grid drills",
            icon="sparkles",
            color="amber",
            target_days_per_week=5,
            time_of_day="evening",
            order=0,
        )
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={d0: ["h1"], d1: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        card = visible_testid(page, "habit-card-h1")
        expect(card).to_contain_text("Design Practice")
        expect(card).to_contain_text("30m grid drills")
        expect(card).to_contain_text("Evening")
        expect(card).to_contain_text(re.compile(r"\b2d\b", re.I))
        expect(card).to_contain_text(re.compile(r"2\s*/\s*5"))
        assert card.locator("svg").count() >= 1


@register_test(
    1,
    "F10",
    "T1-F10-04_seven_day_trail_renders_and_updates_end_dot",
    "Verify habit-trail renders 7 dots ending on selected date and toggling immediately updates the 7th dot.",
    tags=("habit-card", "trail"),
)
def t1_f10_04_seven_day_trail_renders_and_updates_end_dot(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Hydrate", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        trail = visible_testid(page, "habit-trail-h1")
        dots = trail.locator(":scope > *")
        expect(dots).to_have_count(7)
        bg_before = get_effective_bg_rgba(dots.nth(6))

        visible_testid(page, "habit-toggle-h1").click()
        bg_after = get_effective_bg_rgba(dots.nth(6))
        assert bg_before != bg_after, f"7th trail dot bg did not update on toggle: before={bg_before}, after={bg_after}"


@register_test(
    1,
    "F10",
    "T1-F10-05_reorder_up_and_down_persists_across_reload",
    "Verify moving habits down and up updates visual order [A,B,C] -> [B,A,C] -> [B,C,A] and persists across reload.",
    tags=("habit-card", "reorder"),
)
def t1_f10_05_reorder_up_and_down_persists_across_reload(ctx: RunContext) -> None:
    habits = [
        build_habit("hA", "Alpha", order=0),
        build_habit("hB", "Beta", order=1),
        build_habit("hC", "Gamma", order=2),
    ]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert get_habit_card_ids(page) == ["hA", "hB", "hC"]
        visible_testid(page, "habit-down-hA").click()
        assert get_habit_card_ids(page) == ["hB", "hA", "hC"]
        visible_testid(page, "habit-up-hC").click()
        assert get_habit_card_ids(page) == ["hB", "hC", "hA"]

        page.reload(wait_until="domcontentloaded")
        assert get_habit_card_ids(page) == ["hB", "hC", "hA"]


@register_test(
    1,
    "F10",
    "T1-F10-06_sibling_controls_no_nested_buttons_and_no_accidental_toggle",
    "Verify up/down/edit buttons are DOM siblings of habit-toggle (zero nested buttons) and never trigger check-in toggle.",
    tags=("habit-card", "a11y"),
)
def t1_f10_06_sibling_controls_no_nested_buttons_and_no_accidental_toggle(ctx: RunContext) -> None:
    habits = [build_habit("hA", "Alpha", order=0), build_habit("hB", "Beta", order=1)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        nesting = page.evaluate(
            """() => {
                const toggle = document.querySelector('[data-testid="habit-toggle-hA"]');
                const others = ['habit-up-hA', 'habit-down-hA', 'habit-edit-hA']
                    .map((tid) => document.querySelector(`[data-testid="${tid}"]`))
                    .filter(Boolean);
                const nestedInsideToggle = others.some((el) => toggle && toggle.contains(el));
                const toggleInsideOther = others.some((el) => toggle && el.contains(toggle));
                const nestedBtnInCard = document.querySelectorAll('[data-testid="habit-card-hA"] button button').length;
                return { nestedInsideToggle, toggleInsideOther, nestedBtnInCard };
            }"""
        )
        assert not nesting["nestedInsideToggle"], "Reorder/Edit controls must NOT be nested inside habit-toggle"
        assert not nesting["toggleInsideOther"], "habit-toggle must NOT be nested inside Reorder/Edit controls"
        assert nesting["nestedBtnInCard"] == 0, "Nested <button> inside <button> detected in habit card"

        visible_testid(page, "habit-down-hA").click()
        expect(visible_testid(page, "habit-toggle-hA")).to_have_attribute("aria-pressed", "false")

        visible_testid(page, "habit-edit-hA").click()
        expect(visible_testid(page, "habit-modal")).to_be_visible()
        visible_testid(page, "habit-modal-cancel").click()
        expect(visible_testid(page, "habit-toggle-hA")).to_have_attribute("aria-pressed", "false")


# ===========================================================================
# F11 — Create / Edit / Archive / Delete Habit Modal (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F11",
    "T1-F11-01_open_create_modal_defaults_and_dialog_a11y",
    "Verify create modal exposes dialog ARIA attributes, auto-focuses name input, defaults to target=7 & color=sky, and hides archive/delete.",
    tags=("modal", "a11y"),
)
def t1_f11_01_open_create_modal_defaults_and_dialog_a11y(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "new-habit-btn").click()
        modal = visible_testid(page, "habit-modal")
        expect(modal).to_be_visible()
        expect(modal).to_have_attribute("role", "dialog")
        expect(modal).to_have_attribute("aria-modal", "true")
        expect(visible_testid(page, "habit-name-input")).to_be_focused()
        expect(visible_testid(page, "habit-archive-btn")).to_have_count(0)
        expect(visible_testid(page, "habit-delete-btn")).to_have_count(0)

        # Verify default target 7 and default color sky produce targetDaysPerWeek=7, color='sky' on submit
        visible_testid(page, "habit-name-input").fill("Default Habit")
        visible_testid(page, "habit-modal-submit").click()
        expect(visible_testid(page, "habit-modal")).to_have_count(0)
        stored = read_storage_data(page)
        assert stored is not None and len(stored["habits"]) == 1
        assert stored["habits"][0]["targetDaysPerWeek"] == 7
        assert stored["habits"][0]["color"] == "sky"


@register_test(
    1,
    "F11",
    "T1-F11-02_create_habit_with_all_fields_including_night",
    "Verify creating a habit with name, description, Night time of day, target=5, coral color, and moon icon persists across reload.",
    tags=("modal", "create"),
)
def t1_f11_02_create_habit_with_all_fields_including_night(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        hid = create_habit_via_modal(
            page,
            "Wind Down",
            description="No screens after 10pm",
            time_of_day="night",
            target=5,
            color="coral",
            icon="moon",
        )
        assert hid is not None
        card = visible_testid(page, f"habit-card-{hid}")
        expect(card).to_contain_text("Wind Down")
        expect(card).to_contain_text("No screens after 10pm")
        expect(card).to_contain_text("Night")
        expect(card).to_contain_text(re.compile(r"0\s*/\s*5"))
        expect(card).to_contain_text(re.compile(r"\b0d\b", re.I))

        page.reload(wait_until="domcontentloaded")
        stored = read_storage_data(page)
        assert stored is not None
        saved = [h for h in stored["habits"] if h["id"] == hid][0]
        assert saved["name"] == "Wind Down"
        assert saved.get("description") == "No screens after 10pm"
        assert saved.get("timeOfDay") == "night"
        assert saved["targetDaysPerWeek"] == 5
        assert saved["color"] == "coral"
        assert saved["icon"] == "moon"


@register_test(
    1,
    "F11",
    "T1-F11-03_edit_existing_habit_prepopulates_and_saves",
    "Verify edit modal pre-populates existing habit fields and persists all edits across reload.",
    tags=("modal", "edit"),
)
def t1_f11_03_edit_existing_habit_prepopulates_and_saves(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[
            build_habit(
                "h1",
                "Old Name",
                description="Old Note",
                time_of_day="morning",
                target_days_per_week=4,
                color="emerald",
                icon="book",
                order=0,
            )
        ],
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-edit-h1").click()
        expect(visible_testid(page, "habit-name-input")).to_have_value("Old Name")
        expect(visible_testid(page, "habit-desc-input")).to_have_value("Old Note")
        expect(visible_testid(page, "habit-time-select")).to_have_value("morning")

        visible_testid(page, "habit-name-input").fill("Updated Habit")
        visible_testid(page, "habit-desc-input").fill("Updated Note")
        visible_testid(page, "habit-time-select").select_option("evening")
        visible_testid(page, "habit-target-6").click()
        visible_testid(page, "habit-color-indigo").click()
        visible_testid(page, "habit-icon-zap").click()
        visible_testid(page, "habit-modal-submit").click()
        expect(visible_testid(page, "habit-modal")).to_have_count(0)

        card = visible_testid(page, "habit-card-h1")
        expect(card).to_contain_text("Updated Habit")
        expect(card).to_contain_text("Updated Note")
        expect(card).to_contain_text("Evening")
        expect(card).to_contain_text(re.compile(r"0\s*/\s*6"))

        page.reload(wait_until="domcontentloaded")
        stored = read_storage_data(page)
        assert stored is not None
        h = stored["habits"][0]
        assert h["name"] == "Updated Habit" and h["targetDaysPerWeek"] == 6 and h["color"] == "indigo" and h["icon"] == "zap"


@register_test(
    1,
    "F11",
    "T1-F11-04_archive_habit_from_edit_modal_keeps_history",
    "Verify archiving a habit from edit modal removes it from Today, lists it in Streaks archive, and preserves logs.",
    tags=("modal", "archive"),
)
def t1_f11_04_archive_habit_from_edit_modal_keeps_history(ctx: RunContext) -> None:
    d1 = date_key_offset(MIDWEEK_TODAY, -1)
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Archive Me", order=0)],
        logs_by_date={MIDWEEK_TODAY: ["h1"], d1: ["h1"]},
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-archive-btn").click()
        expect(visible_testid(page, "habit-modal")).to_have_count(0)
        expect(visible_testid(page, "habit-card-h1")).to_have_count(0)

        data = read_storage_data(page)
        assert data is not None
        assert data["habits"][0]["archived"] is True
        assert is_logged_in_storage(data, MIDWEEK_TODAY, "h1")
        assert is_logged_in_storage(data, d1, "h1")

        click_nav(page, "stats")
        expect(visible_testid(page, "archived-habits-section")).to_be_visible()
        expect(visible_testid(page, "archived-habits-section")).to_contain_text("Archive Me")


@register_test(
    1,
    "F11",
    "T1-F11-05_two_step_delete_habit_from_edit_modal_purges_logs",
    "Verify 2-step delete in edit modal requires confirm click, removes habit, and purges all historical logs.",
    tags=("modal", "delete"),
)
def t1_f11_05_two_step_delete_habit_from_edit_modal_purges_logs(ctx: RunContext) -> None:
    d1 = date_key_offset(MIDWEEK_TODAY, -1)
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Delete Me", order=0)],
        logs_by_date={MIDWEEK_TODAY: ["h1"], d1: ["h1"]},
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-delete-btn").click()
        expect(visible_testid(page, "habit-delete-confirm-btn")).to_be_visible()
        # Still present before confirm
        assert len((read_storage_data(page) or {}).get("habits", [])) == 1

        visible_testid(page, "habit-delete-confirm-btn").click()
        expect(visible_testid(page, "habit-modal")).to_have_count(0)
        expect(visible_testid(page, "today-empty-state")).to_be_visible()

        data = read_storage_data(page)
        assert data is not None and len(data.get("habits", [])) == 0
        assert not habit_exists_in_any_log(data, "h1")

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "today-empty-state")).to_be_visible()


@register_test(
    1,
    "F11",
    "T1-F11-06_all_8_colors_16_icons_7_targets_5_times_selectable",
    "Verify all 5 time-of-day options, 7 weekly targets, 8 custom colors, and 16 Lucide icons are rendered and selectable.",
    tags=("modal", "controls"),
)
def t1_f11_06_all_8_colors_16_icons_7_targets_5_times_selectable(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "new-habit-btn").click()
        sel = visible_testid(page, "habit-time-select")
        option_vals = sel.evaluate("() => Array.from(document.querySelector('[data-testid=\"habit-time-select\"]').options).map((o) => o.value)")
        for val, _ in TIME_OF_DAY_OPTIONS:
            assert val in option_vals, f"Missing timeOfDay option {val!r} in {option_vals}"

        for n in range(1, 8):
            btn = visible_testid(page, f"habit-target-{n}")
            expect(btn).to_be_visible()
            btn.click()

        for color_id in HABIT_COLORS:
            cbtn = visible_testid(page, f"habit-color-{color_id}")
            expect(cbtn).to_be_visible()
            cbtn.click()

        for icon_id in HABIT_ICONS:
            ibtn = visible_testid(page, f"habit-icon-{icon_id}")
            expect(ibtn).to_be_visible()
            assert ibtn.locator("svg").count() >= 1, f"Icon button {icon_id} missing inline SVG"
            ibtn.click()
