"""Tier 2 Boundary & Corner-Case E2E Tests — Hero Progress, Week Strip, Filters, Cards & Modal (F07–F11)."""

from __future__ import annotations

import datetime as dt
import re

from playwright.sync_api import expect

from e2e.helpers import (
    DARK_TOKENS,
    DESKTOP,
    MIDWEEK_CLOCK_ISO,
    MIDWEEK_TODAY,
    MOBILE,
    assert_border_radius,
    assert_color_matches,
    assert_no_horizontal_overflow,
    blur_active_element,
    build_habit,
    build_seed_data,
    click_nav,
    color_matches,
    create_habit_via_modal,
    date_key_offset,
    date_range_ending,
    dismiss_modal_backdrop,
    get_computed_style,
    get_effective_bg_rgba,
    get_habit_card_ids,
    get_modal_parts,
    get_svg_ring_metrics,
    is_logged_in_storage,
    open_app_context,
    read_storage_data,
    visible_testid,
    week_keys_for_date,
)
from e2e.registry import RunContext, register_test


# ===========================================================================
# F07 — Hero Streak Momentum Banner & Daily Progress Visualizations (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F07",
    "T2-F07-01_new_unchecked_habit_starts_at_zero_streak_never_one",
    "Verify a newly created unchecked habit starts at 0-DAY STREAK / 0d streak (fixing Stitch prototype streak=1 bug).",
    tags=("today", "streak", "regression"),
)
def t2_f07_01_new_unchecked_habit_starts_at_zero_streak_never_one(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        hid = create_habit_via_modal(page, "Cold Shower")
        assert hid is not None
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b0-DAY STREAK\b", re.I))
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("0%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"0\s*/\s*1"))
        expect(visible_testid(page, f"habit-card-{hid}")).to_contain_text(re.compile(r"\b0d\b", re.I))


@register_test(
    2,
    "F07",
    "T2-F07-02_zero_habits_no_nan_and_empty_state_math",
    "Verify zero habits renders today-empty-state with safe 0% / 0 / 0 math and zero NaN or Infinity anywhere.",
    tags=("today", "empty", "math"),
)
def t2_f07_02_zero_habits_no_nan_and_empty_state_math(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        body_text = page.locator("body").inner_text()
        assert "NaN" not in body_text and "Infinity" not in body_text, f"Invalid math text found: {body_text!r}"
        if visible_testid(page, "hero-streak-value").count() > 0:
            expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b0-DAY STREAK\b", re.I))
        if visible_testid(page, "daily-progress-percent").count() > 0:
            expect(visible_testid(page, "daily-progress-percent")).to_contain_text("0%")
        if visible_testid(page, "daily-progress-ratio").count() > 0:
            expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"0\s*/\s*0"))


@register_test(
    2,
    "F07",
    "T2-F07-03_rounding_boundary_4_of_6_is_67_percent_and_2_of_6_is_33",
    "Verify rounding boundaries 4/6 -> 67% and 2/6 -> 33% match both text readouts and SVG ring stroke-dashoffset.",
    tags=("today", "rounding", "progress-ring"),
)
def t2_f07_03_rounding_boundary_4_of_6_is_67_percent_and_2_of_6_is_33(ctx: RunContext) -> None:
    habits = [build_habit(f"h{i}", f"Habit {i}", order=i - 1) for i in range(1, 7)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1", "h2", "h3", "h4"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        ring = visible_testid(page, "progress-ring-svg")
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("67%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"4\s*/\s*6"))
        m67 = get_svg_ring_metrics(ring)
        assert abs(m67["dashoffset"] - m67["circumference"] * 0.33) <= 3.5, f"At 67%, ring={m67}"

        visible_testid(page, "habit-toggle-h3").click()
        visible_testid(page, "habit-toggle-h4").click()
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("33%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"2\s*/\s*6"))
        m33 = get_svg_ring_metrics(ring)
        assert abs(m33["dashoffset"] - m33["circumference"] * 0.67) <= 3.5, f"At 33%, ring={m33}"


@register_test(
    2,
    "F07",
    "T2-F07-04_broken_streak_gap_resets_momentum_to_1_and_floor_0",
    "Verify a missing yesterday breaks the streak chain (0 -> check today -> 1 -> uncheck -> 0, never negative).",
    tags=("today", "streak", "gap"),
)
def t2_f07_04_broken_streak_gap_resets_momentum_to_1_and_floor_0(ctx: RunContext) -> None:
    d2 = date_key_offset(MIDWEEK_TODAY, -2)
    d3 = date_key_offset(MIDWEEK_TODAY, -3)
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Gapped Habit", order=0)],
        logs_by_date={d2: ["h1"], d3: ["h1"]},
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b0-DAY STREAK\b", re.I))
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b1-DAY STREAK\b", re.I))
        visible_testid(page, "habit-toggle-h1").click()
        hero_txt = visible_testid(page, "hero-streak-value").inner_text()
        assert re.search(r"\b0-DAY STREAK\b", hero_txt, re.I) and "-1" not in hero_txt


@register_test(
    2,
    "F07",
    "T2-F07-05_archived_habits_excluded_from_progress_and_consistency",
    "Verify archived habits are excluded from daily ratio, daily %, weekly consistency denominator, and top streak card.",
    tags=("today", "archive-isolation"),
)
def t2_f07_05_archived_habits_excluded_from_progress_and_consistency(ctx: RunContext) -> None:
    days_10 = date_range_ending(MIDWEEK_TODAY, 10)
    habits = [
        build_habit("h1", "Active Unchecked", target_days_per_week=7, order=0, archived=False),
        build_habit("h2", "Archived Champion", target_days_per_week=7, order=1, archived=True),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={d: ["h2"] for d in days_10})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"0\s*/\s*1"))
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("0%")
        expect(visible_testid(page, "weekly-consistency")).to_contain_text(re.compile(r"0\s*/\s*7"))
        if visible_testid(page, "top-habit-streak-card").count() > 0:
            assert "Archived Champion" not in visible_testid(page, "top-habit-streak-card").inner_text()


@register_test(
    2,
    "F07",
    "T2-F07-06_weekly_consistency_exceeding_target_days_per_week",
    "Verify exceeding targetDaysPerWeek (2 check-ins against target 1) renders finite non-NaN consistency cleanly.",
    tags=("today", "weekly-consistency", "overflow"),
)
def t2_f07_06_weekly_consistency_exceeding_target_days_per_week(ctx: RunContext) -> None:
    d_prev = date_key_offset(MIDWEEK_TODAY, -1)  # Tuesday, guaranteed same week as Wednesday
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Bonus Workout", target_days_per_week=1, order=0)],
        logs_by_date={MIDWEEK_TODAY: ["h1"], d_prev: ["h1"]},
        week_start="mon",
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        wc = visible_testid(page, "weekly-consistency").inner_text()
        assert "NaN" not in wc and "Infinity" not in wc
        assert re.search(r"2\s*/\s*1", wc), f"Expected '2 / 1' in weekly consistency, got {wc!r}"
        assert re.search(r"(100|200)%", wc), f"Expected 100% (clamped) or 200% in weekly consistency, got {wc!r}"
        assert_no_horizontal_overflow(page)


# ===========================================================================
# F08 — Interactive 7-Day Week Strip (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F08",
    "T2-F08-01_month_boundary_navigation_backward_and_forward",
    "Verify clicking week-prev-btn 5 times crosses month boundary cleanly and 5 forward clicks restore exact current week.",
    tags=("week-strip", "month-boundary"),
)
def t2_f08_01_month_boundary_navigation_backward_and_forward(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Habit", order=0)], week_start="mon")
    base_week = week_keys_for_date(MIDWEEK_TODAY, "mon")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        def _keys() -> list[str]:
            tiles = visible_testid(page, "week-strip").locator('[data-testid^="week-day-"]')
            return [
                (tiles.nth(i).get_attribute("data-testid") or "").removeprefix("week-day-")
                for i in range(tiles.count())
            ]

        for _ in range(5):
            visible_testid(page, "week-prev-btn").click()
            ks = _keys()
            assert len(ks) == 7
            # Verify 7 strictly consecutive valid calendar dates
            for i in range(6):
                assert date_key_offset(ks[i], 1) == ks[i + 1], f"Non-consecutive dates: {ks}"

        # 35 days before 2026-12-09 must be in November 2026
        assert _keys()[0].startswith("2026-11-"), f"Expected November week after 5 prev clicks, got {_keys()}"

        for _ in range(5):
            visible_testid(page, "week-next-btn").click()
        assert _keys() == base_week


@register_test(
    2,
    "F08",
    "T2-F08-02_future_week_boundary_blocked_or_all_disabled",
    "Verify current week either disables week-next-btn OR displays a future week where all 7 day tiles are disabled.",
    tags=("week-strip", "future-guard"),
)
def t2_f08_02_future_week_boundary_blocked_or_all_disabled(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        next_btn = visible_testid(page, "week-next-btn")
        if next_btn.is_disabled():
            expect(next_btn).to_be_disabled()
        else:
            next_btn.click()
            tiles = visible_testid(page, "week-strip").locator('[data-testid^="week-day-"]')
            expect(tiles).to_have_count(7)
            for i in range(7):
                expect(tiles.nth(i)).to_be_disabled()
                expect(tiles.nth(i)).to_have_attribute("aria-pressed", "false")


@register_test(
    2,
    "F08",
    "T2-F08-03_completion_dot_semantic_colors_none_partial_all",
    "Verify past-week completion dots distinguish none (hollow), partial (#38BDF8), and all-done (#00E3FD).",
    tags=("week-strip", "dots", "tokens"),
)
def t2_f08_03_completion_dot_semantic_colors_none_partial_all(ctx: RunContext) -> None:
    prev_week = [date_key_offset(d, -7) for d in week_keys_for_date(MIDWEEK_TODAY, "mon")]
    d_none, d_partial, d_all = prev_week[0], prev_week[1], prev_week[2]
    habits = [build_habit("h1", "One", order=0), build_habit("h2", "Two", order=1)]
    seed = build_seed_data(
        ctx,
        habits=habits,
        logs_by_date={d_partial: ["h1"], d_all: ["h1", "h2"]},
        theme="dark",
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "week-prev-btn").click()

        def _tile_dot_rgba(date_key: str) -> tuple[int, int, int, float]:
            tile = visible_testid(page, f"week-day-{date_key}")
            res = tile.evaluate(
                """(el) => {
                    const c = document.createElement('canvas');
                    c.width = 1; c.height = 1;
                    const ctx = c.getContext('2d');
                    const toRgba = (raw) => {
                        if (!raw || raw === 'transparent' || raw === 'rgba(0, 0, 0, 0)') return [0, 0, 0, 0];
                        ctx.clearRect(0, 0, 1, 1);
                        ctx.fillStyle = raw;
                        ctx.fillRect(0, 0, 1, 1);
                        const d = ctx.getImageData(0, 0, 1, 1).data;
                        return [d[0], d[1], d[2], d[3] / 255];
                    };
                    const candidates = Array.from(el.querySelectorAll('*')).filter((ch) => {
                        const r = ch.getBoundingClientRect();
                        const cs = getComputedStyle(ch);
                        const rad = parseFloat(cs.borderTopLeftRadius) || 0;
                        return r.width > 0 && r.width <= 16 && r.height > 0 && r.height <= 16 &&
                               Math.abs(r.width - r.height) <= 2 && rad >= r.width / 2 - 1 &&
                               (ch.textContent || '').trim() === '';
                    });
                    const dot = candidates[candidates.length - 1];
                    if (!dot) return null;
                    return toRgba(getComputedStyle(dot).backgroundColor);
                }"""
            )
            assert res is not None, f"Could not find completion dot inside week-day-{date_key}"
            return (int(res[0]), int(res[1]), int(res[2]), float(res[3]))

        rgba_none = _tile_dot_rgba(d_none)
        rgba_partial = _tile_dot_rgba(d_partial)
        rgba_all = _tile_dot_rgba(d_all)

        assert_color_matches(rgba_all, DARK_TOKENS["secondary-container"], tolerance=4, label="all-done dot")
        assert_color_matches(rgba_partial, DARK_TOKENS["primary-container"], tolerance=4, label="partial dot")
        assert not color_matches(rgba_none, DARK_TOKENS["secondary-container"], tolerance=12)
        assert not color_matches(rgba_none, DARK_TOKENS["primary-container"], tolerance=12)


@register_test(
    2,
    "F08",
    "T2-F08-04_toggling_past_day_bridges_gap_and_updates_streak_live",
    "Verify checking in yesterday via week-strip bridges a 1-day gap (1-DAY -> 3-DAY STREAK) and unchecking reverts.",
    tags=("week-strip", "streak"),
)
def t2_f08_04_toggling_past_day_bridges_gap_and_updates_streak_live(ctx: RunContext) -> None:
    d0 = MIDWEEK_TODAY
    d1 = date_key_offset(d0, -1)
    d2 = date_key_offset(d0, -2)
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Chain Builder", order=0)],
        logs_by_date={d0: ["h1"], d2: ["h1"]},
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b1-DAY STREAK\b", re.I))
        visible_testid(page, f"week-day-{d1}").click()
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b3-DAY STREAK\b", re.I))
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b1-DAY STREAK\b", re.I))


@register_test(
    2,
    "F08",
    "T2-F08-05_deep_historical_week_navigation_and_checkin_persistence",
    "Verify navigating 12 weeks back (~84 days), checking in a habit, and reloading persists that deep historical log.",
    tags=("week-strip", "history"),
)
def t2_f08_05_deep_historical_week_navigation_and_checkin_persistence(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "History Habit", order=0)], week_start="mon")
    target_date = date_key_offset(week_keys_for_date(MIDWEEK_TODAY, "mon")[0], -12 * 7)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        for _ in range(12):
            visible_testid(page, "week-prev-btn").click()
        visible_testid(page, f"week-day-{target_date}").click()
        visible_testid(page, "habit-toggle-h1").click()
        assert is_logged_in_storage(read_storage_data(page), target_date, "h1")

        page.reload(wait_until="domcontentloaded")
        for _ in range(12):
            visible_testid(page, "week-prev-btn").click()
        visible_testid(page, f"week-day-{target_date}").click()
        expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "true")


@register_test(
    2,
    "F08",
    "T2-F08-06_switching_week_start_realigns_strip_cleanly",
    "Verify changing Monday -> Sunday week start realigns week-strip cleanly even on Sunday 2026-12-06 edge case.",
    tags=("week-strip", "sunday-edge"),
)
def t2_f08_06_switching_week_start_realigns_strip_cleanly(ctx: RunContext) -> None:
    # Deliberately test Sunday 2026-12-06 where Mon-start ends on today and Sun-start begins on today!
    sun_clock = "2026-12-06T14:00:00Z"
    sun_today = "2026-12-06"
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Sunday Edge", order=0)], week_start="mon")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=sun_clock) as (_, page, _):
        # Mon-start: 2026-12-06 is the LAST tile (index 6)
        tiles_mon = visible_testid(page, "week-strip").locator('[data-testid^="week-day-"]')
        assert tiles_mon.nth(6).get_attribute("data-testid") == f"week-day-{sun_today}"

        # Select past Friday 2026-12-04 then switch to Sunday week start
        visible_testid(page, "week-day-2026-12-04").click()
        click_nav(page, "settings")
        visible_testid(page, "week-start-sun").click()
        click_nav(page, "today")

        tiles_sun = visible_testid(page, "week-strip").locator('[data-testid^="week-day-"]')
        expect(tiles_sun).to_have_count(7)
        first_key = (tiles_sun.nth(0).get_attribute("data-testid") or "").removeprefix("week-day-")
        assert dt.date.fromisoformat(first_key).weekday() == 6, f"First tile under Sun-start is not Sunday: {first_key}"
        pressed = [
            (tiles_sun.nth(i).get_attribute("data-testid") or "").removeprefix("week-day-")
            for i in range(7)
            if tiles_sun.nth(i).get_attribute("aria-pressed") == "true"
        ]
        assert len(pressed) == 1 and pressed[0] <= sun_today, f"Invalid pressed selection after realign: {pressed}"


# ===========================================================================
# F09 — Habit Filter Chips & Empty States (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F09",
    "T2-F09-01_remaining_filter_empty_state_when_all_complete",
    "Verify Remaining filter displays filter-empty-state and 0 cards when 100% of active habits are completed.",
    tags=("filters", "empty-state"),
)
def t2_f09_01_remaining_filter_empty_state_when_all_complete(ctx: RunContext) -> None:
    habits = [build_habit("h1", "One", order=0), build_habit("h2", "Two", order=1)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1", "h2"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "filter-remaining").click()
        expect(visible_testid(page, "filter-empty-state")).to_be_visible()
        expect(visible_testid(page, "filter-remaining")).to_contain_text("0")
        assert get_habit_card_ids(page) == []


@register_test(
    2,
    "F09",
    "T2-F09-02_completed_filter_empty_state_when_none_complete",
    "Verify Completed filter displays filter-empty-state and 0 cards when 0 active habits are completed.",
    tags=("filters", "empty-state"),
)
def t2_f09_02_completed_filter_empty_state_when_none_complete(ctx: RunContext) -> None:
    habits = [build_habit("h1", "One", order=0), build_habit("h2", "Two", order=1)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "filter-completed").click()
        expect(visible_testid(page, "filter-empty-state")).to_be_visible()
        expect(visible_testid(page, "filter-completed")).to_contain_text("0")
        assert get_habit_card_ids(page) == []


@register_test(
    2,
    "F09",
    "T2-F09-03_completing_last_remaining_inside_remaining_filter",
    "Verify toggling the final unchecked habit while inside Remaining filter transitions immediately to filter-empty-state.",
    tags=("filters", "live-transition"),
)
def t2_f09_03_completing_last_remaining_inside_remaining_filter(ctx: RunContext) -> None:
    habits = [build_habit("h1", "Done", order=0), build_habit("h2", "Last Pending", order=1)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "filter-remaining").click()
        assert get_habit_card_ids(page) == ["h2"]
        visible_testid(page, "habit-toggle-h2").click()
        expect(visible_testid(page, "filter-empty-state")).to_be_visible()
        expect(visible_testid(page, "filter-remaining")).to_contain_text("0")
        expect(visible_testid(page, "filter-completed")).to_contain_text("2")


@register_test(
    2,
    "F09",
    "T2-F09-04_unchecking_last_completed_inside_completed_filter",
    "Verify unchecking the sole completed habit while inside Completed filter transitions immediately to filter-empty-state.",
    tags=("filters", "live-transition"),
)
def t2_f09_04_unchecking_last_completed_inside_completed_filter(ctx: RunContext) -> None:
    habits = [build_habit("h1", "Only Done", order=0), build_habit("h2", "Pending", order=1)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "filter-completed").click()
        assert get_habit_card_ids(page) == ["h1"]
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "filter-empty-state")).to_be_visible()
        expect(visible_testid(page, "filter-completed")).to_contain_text("0")
        expect(visible_testid(page, "filter-remaining")).to_contain_text("2")


@register_test(
    2,
    "F09",
    "T2-F09-05_all_habits_archived_shows_today_empty_state",
    "Verify 0 active habits with 2 archived habits shows today-empty-state and loads starters with collision-free orders.",
    tags=("empty-state", "archive", "starters"),
)
def t2_f09_05_all_habits_archived_shows_today_empty_state(ctx: RunContext) -> None:
    habits = [
        build_habit("a1", "Arch 1", order=0, archived=True),
        build_habit("a2", "Arch 2", order=1, archived=True),
    ]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        expect(visible_testid(page, "filter-empty-state")).to_have_count(0)
        visible_testid(page, "load-starters-btn").click()
        expect(visible_testid(page, "today-empty-state")).to_have_count(0)

        stored = read_storage_data(page)
        assert stored is not None
        orders = [h["order"] for h in stored["habits"]]
        assert len(set(orders)) == len(orders), f"Order collision between archived & loaded starters: {orders}"


@register_test(
    2,
    "F09",
    "T2-F09-06_filter_chip_cyber_cobalt_selected_styling_zero_shadow",
    "Verify selected vs unselected filter chips use Cyber Cobalt tokens (#38BDF8 vs #202A3B), pill radius, and zero shadow.",
    tags=("filters", "tokens"),
)
def t2_f09_06_filter_chip_cyber_cobalt_selected_styling_zero_shadow(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "One", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        blur_active_element(page)
        chip_all = visible_testid(page, "filter-all")
        chip_rem = visible_testid(page, "filter-remaining")
        assert_color_matches(get_effective_bg_rgba(chip_all), DARK_TOKENS["primary-container"], label="selected chip bg")
        assert_color_matches(get_effective_bg_rgba(chip_rem), DARK_TOKENS["surface-container-high"], label="unselected chip bg")
        assert_border_radius(chip_all, min_px=999.0, label="selected chip")
        assert_border_radius(chip_rem, min_px=999.0, label="unselected chip")
        assert get_computed_style(chip_all, "boxShadow")["boxShadow"] == "none"
        assert get_computed_style(chip_rem, "boxShadow")["boxShadow"] == "none"


# ===========================================================================
# F10 — Interactive Habit Cards & Reordering (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F10",
    "T2-F10-01_reorder_boundary_disabled_first_up_last_down_and_single",
    "Verify first habit's Up and last habit's Down buttons are disabled, and both are disabled on a 1-habit list.",
    tags=("habit-card", "reorder", "boundary"),
)
def t2_f10_01_reorder_boundary_disabled_first_up_last_down_and_single(ctx: RunContext) -> None:
    habits = [build_habit("h1", "First", order=0), build_habit("h2", "Middle", order=1), build_habit("h3", "Last", order=2)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "habit-up-h1")).to_be_disabled()
        expect(visible_testid(page, "habit-down-h1")).to_be_enabled()
        expect(visible_testid(page, "habit-up-h2")).to_be_enabled()
        expect(visible_testid(page, "habit-down-h2")).to_be_enabled()
        expect(visible_testid(page, "habit-up-h3")).to_be_enabled()
        expect(visible_testid(page, "habit-down-h3")).to_be_disabled()

    single = build_seed_data(ctx, habits=[build_habit("solo", "Solo", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=single, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "habit-up-solo")).to_be_disabled()
        expect(visible_testid(page, "habit-down-solo")).to_be_disabled()


@register_test(
    2,
    "F10",
    "T2-F10-02_reorder_disabled_or_hidden_when_filtered",
    "Verify reorder controls are disabled or hidden while Remaining or Completed filter is active, and re-enabled on All.",
    tags=("habit-card", "reorder", "filter-guard"),
)
def t2_f10_02_reorder_disabled_or_hidden_when_filtered(ctx: RunContext) -> None:
    habits = [
        build_habit("h1", "Done A", order=0),
        build_habit("h2", "Done B", order=1),
        build_habit("h3", "Pend A", order=2),
        build_habit("h4", "Pend B", order=3),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1", "h2"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        def _is_guarded(tid: str) -> bool:
            loc = page.locator(f'[data-testid="{tid}"]')
            return loc.count() == 0 or not loc.first.is_visible() or loc.first.is_disabled()

        visible_testid(page, "filter-remaining").click()
        assert _is_guarded("habit-down-h3") and _is_guarded("habit-up-h4"), "Reorder must be disabled/hidden in Remaining filter"

        visible_testid(page, "filter-completed").click()
        assert _is_guarded("habit-down-h1") and _is_guarded("habit-up-h2"), "Reorder must be disabled/hidden in Completed filter"

        visible_testid(page, "filter-all").click()
        expect(visible_testid(page, "habit-down-h1")).to_be_enabled()
        expect(visible_testid(page, "habit-up-h4")).to_be_enabled()


@register_test(
    2,
    "F10",
    "T2-F10-03_streak_floor_zero_and_new_habit_starts_zero",
    "Verify new habit starts at 0d streak, checking sets 1d, and unchecking floors cleanly at 0d (never negative).",
    tags=("habit-card", "streak"),
)
def t2_f10_03_streak_floor_zero_and_new_habit_starts_zero(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        hid = create_habit_via_modal(page, "Zero Floor Test")
        assert hid is not None
        card = visible_testid(page, f"habit-card-{hid}")
        expect(card).to_contain_text(re.compile(r"\b0d\b", re.I))
        visible_testid(page, f"habit-toggle-{hid}").click()
        expect(card).to_contain_text(re.compile(r"\b1d\b", re.I))
        visible_testid(page, f"habit-toggle-{hid}").click()
        txt = card.inner_text()
        assert re.search(r"\b0d\b", txt, re.I) and "-1d" not in txt.lower()


@register_test(
    2,
    "F10",
    "T2-F10-04_xss_payload_escaped_in_title_and_description",
    "Verify HTML/JS payloads in habit title and description render as escaped literal text without executing scripts.",
    tags=("habit-card", "security", "xss"),
)
def t2_f10_04_xss_payload_escaped_in_title_and_description(ctx: RunContext) -> None:
    xss_title = '<img src=x onerror="window.__xss=1">'
    xss_desc = "<script>window.__xss=2</script>"
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        hid = create_habit_via_modal(page, xss_title, description=xss_desc)
        assert hid is not None
        card = visible_testid(page, f"habit-card-{hid}")
        expect(card).to_contain_text(xss_title)
        expect(card).to_contain_text(xss_desc)
        check = page.evaluate(
            f"""() => ({{
                xss: window.__xss ?? null,
                imgs: document.querySelectorAll('[data-testid="habit-card-{hid}"] img').length,
                scripts: document.querySelectorAll('[data-testid="habit-card-{hid}"] script').length,
            }})"""
        )
        assert check["xss"] is None, f"XSS executed! {check}"
        assert check["imgs"] == 0 and check["scripts"] == 0, f"Unescaped HTML elements injected: {check}"


@register_test(
    2,
    "F10",
    "T2-F10-05_long_habit_name_mobile_no_overflow_dots_visible",
    "Verify 120-char long habit name on Mobile 390px causes zero horizontal overflow and keeps 7-day trail visible.",
    tags=("habit-card", "mobile", "overflow"),
)
def t2_f10_05_long_habit_name_mobile_no_overflow_dots_visible(ctx: RunContext) -> None:
    name = "ExtremelyLongContinuousMobileHabitTitleWithoutSpacesToVerifyFlexMinW0TruncationAndTrailVisibility1234567890"
    seed = build_seed_data(ctx, habits=[build_habit("h1", name, order=0)])
    with open_app_context(ctx, viewport=MOBILE, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_no_horizontal_overflow(page)
        trail = visible_testid(page, "habit-trail-h1")
        expect(trail).to_be_visible()
        box = trail.bounding_box()
        assert box is not None and box["x"] + box["width"] <= 391 and box["width"] > 20


@register_test(
    2,
    "F10",
    "T2-F10-06_keyboard_focus_within_exposes_reorder_controls",
    "Verify keyboard focus-within reveals reorder controls (opacity >= 0.9) without mouse hover and reorders via Enter.",
    tags=("habit-card", "keyboard", "focus-within"),
)
def t2_f10_06_keyboard_focus_within_exposes_reorder_controls(ctx: RunContext) -> None:
    habits = [build_habit("hA", "Alpha", order=0), build_habit("hB", "Beta", order=1)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        page.mouse.move(0, 0)  # Ensure mouse is NOT hovering any habit card
        down_btn = visible_testid(page, "habit-down-hA")
        down_btn.focus()
        page.wait_for_timeout(150)

        effective_opacity = down_btn.evaluate(
            """(el) => {
                let op = 1.0;
                let cur = el;
                while (cur && cur !== document.body) {
                    op *= parseFloat(getComputedStyle(cur).opacity || '1');
                    cur = cur.parentElement;
                }
                return op;
            }"""
        )
        assert effective_opacity >= 0.9, f"Focused reorder button hidden/dimmed without hover: opacity={effective_opacity:.2f}"
        page.keyboard.press("Enter")
        assert get_habit_card_ids(page) == ["hB", "hA"]


# ===========================================================================
# F11 — Create / Edit / Archive / Delete Habit Modal (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F11",
    "T2-F11-01_reject_empty_and_whitespace_only_name",
    "Verify Habit Modal rejects empty and whitespace-only names without closing or creating invalid habits.",
    tags=("modal", "validation"),
)
def t2_f11_01_reject_empty_and_whitespace_only_name(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "new-habit-btn").click()
        for invalid in ("", "   \t  "):
            visible_testid(page, "habit-name-input").fill(invalid)
            submit = visible_testid(page, "habit-modal-submit")
            if submit.is_enabled():
                submit.click()
            expect(visible_testid(page, "habit-modal")).to_be_visible()
        stored = read_storage_data(page)
        assert stored is None or len(stored.get("habits", [])) == 0


@register_test(
    2,
    "F11",
    "T2-F11-02_escape_key_dismisses_without_saving",
    "Verify pressing Escape dismisses both Create and Edit modals cleanly without mutating habit data.",
    tags=("modal", "keyboard", "escape"),
)
def t2_f11_02_escape_key_dismisses_without_saving(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Original Name", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        # Create mode Escape
        visible_testid(page, "new-habit-btn").click()
        visible_testid(page, "habit-name-input").fill("Unsaved Draft")
        page.keyboard.press("Escape")
        expect(visible_testid(page, "habit-modal")).to_have_count(0)
        assert get_habit_card_ids(page) == ["h1"]

        # Edit mode Escape
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-name-input").fill("Mutated Draft")
        page.keyboard.press("Escape")
        expect(visible_testid(page, "habit-modal")).to_have_count(0)
        expect(visible_testid(page, "habit-card-h1")).to_contain_text("Original Name")


@register_test(
    2,
    "F11",
    "T2-F11-03_backdrop_click_and_cancel_close_discard_edits",
    "Verify backdrop click, close X button, and Cancel button each close modal cleanly without saving edits.",
    tags=("modal", "dismiss"),
)
def t2_f11_03_backdrop_click_and_cancel_close_discard_edits(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Stable Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        # 1. Backdrop click
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-name-input").fill("Discard 1")
        dismiss_modal_backdrop(page)
        expect(visible_testid(page, "habit-modal")).to_have_count(0)

        # 2. Close button
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-name-input").fill("Discard 2")
        visible_testid(page, "habit-modal-close").click()
        expect(visible_testid(page, "habit-modal")).to_have_count(0)

        # 3. Cancel button
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-name-input").fill("Discard 3")
        visible_testid(page, "habit-modal-cancel").click()
        expect(visible_testid(page, "habit-modal")).to_have_count(0)

        expect(visible_testid(page, "habit-card-h1")).to_contain_text("Stable Habit")
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "true")


@register_test(
    2,
    "F11",
    "T2-F11-04_responsive_mobile_bottom_sheet_vs_desktop_centered_and_no_blur",
    "Verify Mobile anchors Habit Modal as a bottom sheet while Desktop centers a <= 460px dialog with zero blur/shadows.",
    tags=("modal", "responsive"),
)
def t2_f11_04_responsive_mobile_bottom_sheet_vs_desktop_centered_and_no_blur(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=MOBILE, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "new-habit-btn").click()
        backdrop, card = get_modal_parts(page)
        blur_active_element(page)
        box = card.bounding_box()
        assert box is not None and (box["y"] + box["height"]) >= 780, f"Mobile modal not bottom-anchored: {box}"
        assert get_computed_style(backdrop, "backdropFilter")["backdropFilter"] == "none"
        assert get_computed_style(card, "boxShadow")["boxShadow"] == "none"

    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "new-habit-btn").click()
        backdrop, card = get_modal_parts(page)
        blur_active_element(page)
        box = card.bounding_box()
        assert box is not None and box["width"] <= 465, f"Desktop modal exceeded max-w-md (~448px): {box}"
        center_x = box["x"] + box["width"] / 2.0
        assert abs(center_x - 640.0) <= 30.0, f"Desktop modal not horizontally centered: center_x={center_x}"
        assert get_computed_style(backdrop, "backdropFilter")["backdropFilter"] == "none"
        assert get_computed_style(card, "boxShadow")["boxShadow"] == "none"


@register_test(
    2,
    "F11",
    "T2-F11-05_aborting_step1_delete_keeps_habit_intact",
    "Verify clicking habit-delete-btn (Step 1) and then cancelling preserves the habit and all its historical logs.",
    tags=("modal", "delete-guard"),
)
def t2_f11_05_aborting_step1_delete_keeps_habit_intact(ctx: RunContext) -> None:
    d1 = date_key_offset(MIDWEEK_TODAY, -1)
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Keep Safe", order=0)],
        logs_by_date={MIDWEEK_TODAY: ["h1"], d1: ["h1"]},
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-delete-btn").click()
        expect(visible_testid(page, "habit-delete-confirm-btn")).to_be_visible()
        visible_testid(page, "habit-modal-cancel").click()
        expect(visible_testid(page, "habit-modal")).to_have_count(0)

        expect(visible_testid(page, "habit-card-h1")).to_be_visible()
        stored = read_storage_data(page)
        assert is_logged_in_storage(stored, MIDWEEK_TODAY, "h1")
        assert is_logged_in_storage(stored, d1, "h1")


@register_test(
    2,
    "F11",
    "T2-F11-06_target_frequency_boundaries_1_and_7_and_edit_preserves_logs",
    "Verify minimum target=1 and maximum target=7 work end-to-end and editing target preserves existing check-in logs.",
    tags=("modal", "target-bounds"),
)
def t2_f11_06_target_frequency_boundaries_1_and_7_and_edit_preserves_logs(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        hid = create_habit_via_modal(page, "Weekly Review", target=1)
        assert hid is not None
        card = visible_testid(page, f"habit-card-{hid}")
        expect(card).to_contain_text(re.compile(r"0\s*/\s*1"))

        visible_testid(page, f"habit-toggle-{hid}").click()
        expect(card).to_contain_text(re.compile(r"1\s*/\s*1"))

        visible_testid(page, f"habit-edit-{hid}").click()
        visible_testid(page, "habit-target-7").click()
        visible_testid(page, "habit-modal-submit").click()
        expect(card).to_contain_text(re.compile(r"1\s*/\s*7"))
        expect(visible_testid(page, f"habit-toggle-{hid}")).to_have_attribute("aria-pressed", "true")
