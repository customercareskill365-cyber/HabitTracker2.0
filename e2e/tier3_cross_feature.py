"""Tier 3 Cross-Feature Pairwise Combination E2E Tests (18 Distinct Pairwise Interactions)."""

from __future__ import annotations

import re
from pathlib import Path

from playwright.sync_api import expect

from e2e.helpers import (
    DARK_TOKENS,
    DESKTOP,
    LIGHT_TOKENS,
    MIDWEEK_CLOCK_ISO,
    MIDWEEK_TODAY,
    MOBILE,
    TABLET,
    assert_color_matches,
    assert_no_horizontal_overflow,
    assert_zero_shadows_and_blur,
    build_habit,
    build_seed_data,
    click_nav,
    create_habit_via_modal,
    date_key_offset,
    date_range_ending,
    ensure_sw_controlling,
    get_effective_bg_rgba,
    get_habit_card_ids,
    get_linear_progress_ratio,
    get_svg_ring_metrics,
    get_workspace_bg_rgba,
    habit_exists_in_any_log,
    has_tabular_nums_inside,
    is_logged_in_storage,
    is_switch_checked,
    open_app_context,
    read_storage_data,
    upload_json_backup,
    visible_testid,
    week_keys_for_date,
    week_start_matches,
)
from e2e.registry import RunContext, register_test


@register_test(
    3,
    "F02+F04",
    "T3-01_theme_toggle_across_responsive_breakpoints",
    "Pairwise F02 x F04: Switch Dark <-> Light across Mobile, Tablet, and Desktop shells with active tab retention and reload persistence.",
    tags=("pairwise", "theme", "shell"),
)
def t3_01_theme_toggle_across_responsive_breakpoints(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Theme Habit", order=0)], theme="dark")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "stats")
        visible_testid(page, "theme-quick-toggle").click()
        assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label="desktop light bg")

        page.set_viewport_size(TABLET)
        expect(visible_testid(page, "stats-view")).to_be_visible()
        expect(visible_testid(page, "nav-stats")).to_have_attribute("aria-current", "page")
        assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label="tablet light bg")

        page.set_viewport_size(MOBILE)
        expect(visible_testid(page, "stats-view")).to_be_visible()
        expect(visible_testid(page, "nav-stats")).to_have_attribute("aria-current", "page")
        visible_testid(page, "theme-quick-toggle").click()
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="mobile dark bg")

        page.reload(wait_until="domcontentloaded")
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="reloaded dark bg")


@register_test(
    3,
    "F08+F09",
    "T3-02_week_strip_past_date_with_filter_chips",
    "Pairwise F08 x F09: Selecting a past day updates filter counts and completing last remaining habit triggers filter-empty-state.",
    tags=("pairwise", "week-strip", "filters"),
)
def t3_02_week_strip_past_date_with_filter_chips(ctx: RunContext) -> None:
    past_day = date_key_offset(MIDWEEK_TODAY, -1)  # Tuesday
    habits = [build_habit("h1", "A", order=0), build_habit("h2", "B", order=1), build_habit("h3", "C", order=2)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={past_day: ["h1", "h2"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        # Today has 0/3
        expect(visible_testid(page, "filter-remaining")).to_contain_text("3")

        visible_testid(page, f"week-day-{past_day}").click()
        expect(visible_testid(page, "filter-all")).to_contain_text("3")
        expect(visible_testid(page, "filter-remaining")).to_contain_text("1")
        expect(visible_testid(page, "filter-completed")).to_contain_text("2")

        visible_testid(page, "filter-remaining").click()
        assert get_habit_card_ids(page) == ["h3"]
        visible_testid(page, "habit-toggle-h3").click()
        expect(visible_testid(page, "filter-empty-state")).to_be_visible()
        expect(visible_testid(page, "filter-completed")).to_contain_text("3")
        assert is_logged_in_storage(read_storage_data(page), past_day, "h3")


@register_test(
    3,
    "F08+F10",
    "T3-03_week_strip_prev_week_with_habit_trail_and_weekly_ratio",
    "Pairwise F08 x F10: Navigating to previous week anchors card X/Y wk ratio and 7-day trail to selectedDateKey.",
    tags=("pairwise", "week-strip", "habit-card"),
)
def t3_03_week_strip_prev_week_with_habit_trail_and_weekly_ratio(ctx: RunContext) -> None:
    prev_week = [date_key_offset(d, -7) for d in week_keys_for_date(MIDWEEK_TODAY, "mon")]
    # Log 2 days in previous week, 0 days in current week
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Weekly Anchor", target_days_per_week=5, order=0)],
        logs_by_date={prev_week[0]: ["h1"], prev_week[1]: ["h1"]},
        week_start="mon",
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        card = visible_testid(page, "habit-card-h1")
        expect(card).to_contain_text(re.compile(r"0\s*/\s*5"))

        visible_testid(page, "week-prev-btn").click()
        visible_testid(page, f"week-day-{prev_week[2]}").click()
        expect(card).to_contain_text(re.compile(r"2\s*/\s*5"))

        last_dot = visible_testid(page, "habit-trail-h1").locator(":scope > *").nth(6)
        dot_before = get_effective_bg_rgba(last_dot)
        visible_testid(page, "habit-toggle-h1").click()
        expect(card).to_contain_text(re.compile(r"3\s*/\s*5"))
        dot_after = get_effective_bg_rgba(last_dot)
        assert dot_before != dot_after


@register_test(
    3,
    "F07+F10",
    "T3-04_hero_progress_ring_bar_insights_sync_with_card_toggle",
    "Pairwise F07 x F10: Toggling habit cards synchronizes Desktop SVG ring, hero streak, consistency, insights, and Mobile linear bar.",
    tags=("pairwise", "progress", "habit-card"),
)
def t3_04_hero_progress_ring_bar_insights_sync_with_card_toggle(ctx: RunContext) -> None:
    habits = [
        build_habit("h1", "Morning Run", target_days_per_week=5, order=0),
        build_habit("h2", "Evening Sketch", target_days_per_week=5, time_of_day="evening", order=1),
    ]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        ring = visible_testid(page, "progress-ring-svg")
        m0 = get_svg_ring_metrics(ring)
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("50%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"1\s*/\s*2"))
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b1-DAY STREAK\b", re.I))
        expect(visible_testid(page, "weekly-consistency")).to_contain_text(re.compile(r"1\s*/\s*10"))
        expect(visible_testid(page, "top-habit-streak-card")).to_contain_text("Morning Run")
        expect(visible_testid(page, "remaining-focus-card")).to_contain_text("Evening Sketch")
        m50 = get_svg_ring_metrics(ring)
        assert abs(m50["dashoffset"] - m0["circumference"] * 0.5) <= 2.5

        page.set_viewport_size(MOBILE)
        page.wait_for_timeout(320)
        bar = visible_testid(page, "progress-linear-bar")
        expect(bar).to_be_visible()
        ratio = get_linear_progress_ratio(bar)
        assert 0.45 <= ratio <= 0.55, f"Mobile linear bar expected ~50%, got {ratio:.2f}"


@register_test(
    3,
    "F09+F10",
    "T3-05_filter_chips_guard_habit_reordering",
    "Pairwise F09 x F10: Reordering persists in All filter, is guarded under Remaining/Completed, and resumes cleanly on All.",
    tags=("pairwise", "filters", "reorder"),
)
def t3_05_filter_chips_guard_habit_reordering(ctx: RunContext) -> None:
    habits = [
        build_habit("hA", "Alpha", order=0),
        build_habit("hB", "Beta", order=1),
        build_habit("hC", "Gamma", order=2),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["hA"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-down-hA").click()
        assert get_habit_card_ids(page) == ["hB", "hA", "hC"]

        visible_testid(page, "filter-remaining").click()
        up_c = page.locator('[data-testid="habit-up-hC"]')
        assert up_c.count() == 0 or not up_c.first.is_visible() or up_c.first.is_disabled()

        visible_testid(page, "filter-completed").click()
        down_a = page.locator('[data-testid="habit-down-hA"]')
        assert down_a.count() == 0 or not down_a.first.is_visible() or down_a.first.is_disabled()

        visible_testid(page, "filter-all").click()
        assert get_habit_card_ids(page) == ["hB", "hA", "hC"]
        expect(visible_testid(page, "habit-up-hC")).to_be_enabled()
        visible_testid(page, "habit-up-hC").click()
        assert get_habit_card_ids(page) == ["hB", "hC", "hA"]


@register_test(
    3,
    "F10+F11",
    "T3-06_habit_edit_modal_preserves_checkins_and_streak",
    "Pairwise F10 x F11: Editing all fields of a habit with a 4-day streak preserves its streak, logs, and trail across reload.",
    tags=("pairwise", "habit-card", "modal"),
)
def t3_06_habit_edit_modal_preserves_checkins_and_streak(ctx: RunContext) -> None:
    d4 = date_range_ending(MIDWEEK_TODAY, 4)
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Original Focus", time_of_day="morning", target_days_per_week=7, order=0)],
        logs_by_date={d: ["h1"] for d in d4},
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-name-input").fill("Night Deep Focus")
        visible_testid(page, "habit-desc-input").fill("Updated late block")
        visible_testid(page, "habit-time-select").select_option("night")
        visible_testid(page, "habit-target-5").click()
        visible_testid(page, "habit-color-rose").click()
        visible_testid(page, "habit-icon-moon").click()
        visible_testid(page, "habit-modal-submit").click()

        card = visible_testid(page, "habit-card-h1")
        expect(card).to_contain_text("Night Deep Focus")
        expect(card).to_contain_text("Night")
        expect(card).to_contain_text(re.compile(r"\b4d\b", re.I))
        expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "true")

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "habit-card-h1")).to_contain_text("Night Deep Focus")
        expect(visible_testid(page, "habit-card-h1")).to_contain_text(re.compile(r"\b4d\b", re.I))
        stored = read_storage_data(page)
        for d in d4:
            assert is_logged_in_storage(stored, d, "h1")


@register_test(
    3,
    "F11+F07",
    "T3-07_modal_create_and_archive_recalculate_hero_progress_and_empty_state",
    "Pairwise F11 x F07: Creating a habit drops 100% -> 50% progress; archiving all active habits yields safe 0% empty state.",
    tags=("pairwise", "modal", "progress"),
)
def t3_07_modal_create_and_archive_recalculate_hero_progress_and_empty_state(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "First Done", order=0)],
        logs_by_date={MIDWEEK_TODAY: ["h1"]},
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("100%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"1\s*/\s*1"))

        hid2 = create_habit_via_modal(page, "Second Pending")
        assert hid2 is not None
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("50%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"1\s*/\s*2"))
        expect(visible_testid(page, "hero-remaining-text")).to_contain_text(re.compile(r"\b1\s+habit\b(?!s)", re.I))

        for hid in ("h1", hid2):
            visible_testid(page, f"habit-edit-{hid}").click()
            visible_testid(page, "habit-archive-btn").click()

        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        assert "NaN" not in page.locator("body").inner_text()


@register_test(
    3,
    "F10+F12",
    "T3-08_today_and_calendar_bidirectional_sync",
    "Pairwise F10 x F12: Checking in on Today reflects in Calendar, and backfilling yesterday in Calendar updates Today streak & trail.",
    tags=("pairwise", "today", "calendar"),
)
def t3_08_today_and_calendar_bidirectional_sync(ctx: RunContext) -> None:
    yesterday = date_key_offset(MIDWEEK_TODAY, -1)
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Sync Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b1-DAY STREAK\b", re.I))

        click_nav(page, "calendar")
        visible_testid(page, f"calendar-day-{MIDWEEK_TODAY}").click()
        expect(visible_testid(page, "calendar-detail-toggle-h1")).to_be_visible()
        assert is_logged_in_storage(read_storage_data(page), MIDWEEK_TODAY, "h1")

        # Backfill yesterday in single-habit mode
        visible_testid(page, "calendar-filter-h1").click()
        visible_testid(page, f"calendar-day-{yesterday}").click()

        click_nav(page, "today")
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b2-DAY STREAK\b", re.I))
        expect(visible_testid(page, "habit-card-h1")).to_contain_text(re.compile(r"\b2d\b", re.I))


@register_test(
    3,
    "F12+F13",
    "T3-09_calendar_backfill_recalculates_streaks_analytics",
    "Pairwise F12 x F13: Backfilling 4 consecutive dates via Calendar single-habit mode updates Streaks KPIs accurately.",
    tags=("pairwise", "calendar", "stats"),
)
def t3_09_calendar_backfill_recalculates_streaks_analytics(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Backfill Habit", order=0)])
    dates = date_range_ending("2026-12-06", 4)  # Dec 3, 4, 5, 6
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso="2026-12-06T12:00:00Z") as (_, page, _):
        click_nav(page, "calendar")
        visible_testid(page, "calendar-filter-h1").click()
        for d in dates:
            visible_testid(page, f"calendar-day-{d}").click()

        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b4\b"))
        expect(visible_testid(page, "stat-best-streak")).to_contain_text(re.compile(r"\b4\b"))
        expect(visible_testid(page, "stat-habit-h1")).to_contain_text("4")


@register_test(
    3,
    "F11+F13",
    "T3-10_modal_archive_then_streaks_restore_and_2step_delete",
    "Pairwise F11 x F13: Archive via modal -> hidden on Today/Calendar -> restore with collision-free order -> re-archive -> 2-step delete purges logs.",
    tags=("pairwise", "modal", "archive", "stats"),
)
def t3_10_modal_archive_then_streaks_restore_and_2step_delete(ctx: RunContext) -> None:
    d3 = date_range_ending(MIDWEEK_TODAY, 3)
    habits = [
        build_habit("h1", "Target Habit", order=0),
        build_habit("h2", "Anchor Habit", order=5),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={d: ["h1"] for d in d3})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        # Archive h1 via Edit Modal
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-archive-btn").click()
        expect(visible_testid(page, "habit-card-h1")).to_have_count(0)

        # Hidden on Calendar filters
        click_nav(page, "calendar")
        expect(visible_testid(page, "calendar-filter-h1")).to_have_count(0)

        # Restore in Streaks -> verify order > 5 and streak intact
        click_nav(page, "stats")
        visible_testid(page, "archive-restore-h1").click()
        stored = read_storage_data(page)
        assert stored is not None
        h1_rec = next(h for h in stored["habits"] if h["id"] == "h1")
        assert h1_rec["archived"] is False and h1_rec["order"] >= 6

        click_nav(page, "today")
        expect(visible_testid(page, "habit-card-h1")).to_contain_text(re.compile(r"\b3d\b", re.I))

        # Re-archive & permanently delete via 2-step Archive Delete
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-archive-btn").click()
        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b3\b"))
        visible_testid(page, "archive-delete-h1").click()
        visible_testid(page, "archive-delete-confirm-h1").click()
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b0\b"))
        assert not habit_exists_in_any_log(read_storage_data(page), "h1")


@register_test(
    3,
    "F15+F08+F12",
    "T3-11_week_start_setting_syncs_week_strip_and_calendar_grid",
    "Pairwise F15 x F08/F12: Switching week-start between Sun and Mon keeps Today week-strip and Calendar grid synced across reload.",
    tags=("pairwise", "week-start", "calendar", "week-strip"),
)
def t3_11_week_start_setting_syncs_week_strip_and_calendar_grid(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Align Habit", order=0)], week_start="mon")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "settings")
        visible_testid(page, "week-start-sun").click()

        page.reload(wait_until="domcontentloaded")
        click_nav(page, "today")
        first_tile = visible_testid(page, "week-strip").locator('[data-testid^="week-day-"]').first
        assert "SUN" in first_tile.inner_text().upper()

        click_nav(page, "calendar")
        cal_txt = visible_testid(page, "calendar-view").inner_text().upper()
        assert 0 <= cal_txt.find("SUN") < cal_txt.find("MON")

        click_nav(page, "settings")
        visible_testid(page, "week-start-mon").click()
        click_nav(page, "today")
        first_tile_mon = visible_testid(page, "week-strip").locator('[data-testid^="week-day-"]').first
        assert "MON" in first_tile_mon.inner_text().upper()


@register_test(
    3,
    "F14+F05",
    "T3-12_json_export_reset_all_import_full_roundtrip",
    "Pairwise F14 x F05: Export rich multi-state data -> 2-step Reset All (clears notified keys) -> Import restores 100% across views.",
    tags=("pairwise", "backup", "reset"),
)
def t3_12_json_export_reset_all_import_full_roundtrip(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[
            build_habit("h1", "Active Light", time_of_day="night", target_days_per_week=6, order=0, archived=False),
            build_habit("h2", "Archived Light", time_of_day="morning", target_days_per_week=3, order=1, archived=True),
        ],
        logs_by_date={MIDWEEK_TODAY: ["h1"], date_key_offset(MIDWEEK_TODAY, -1): ["h1", "h2"]},
        theme="light",
        week_start="sun",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        color_scheme="light",
        seed_data=seed,
        extra_storage={"gogigi_notified_2026-12-09": "1"},
        clock_iso=MIDWEEK_CLOCK_ISO,
    ) as (_, page, _):
        click_nav(page, "settings")
        with page.expect_download() as dl_info:
            visible_testid(page, "export-json-btn").click()
        backup_bytes = Path(dl_info.value.path()).read_bytes()

        visible_testid(page, "reset-all-btn").click()
        visible_testid(page, "reset-all-confirm-btn").click()
        assert page.evaluate("() => Object.keys(localStorage).filter((k) => k.startsWith('gogigi_notified_'))") == []

        upload_json_backup(page, backup_bytes, filename="full_restore.json")
        if visible_testid(page, "import-confirm-btn").count() > 0:
            visible_testid(page, "import-confirm-btn").click()
        expect(visible_testid(page, "import-status-message")).to_have_attribute("data-status", "success")

        page.reload(wait_until="domcontentloaded")
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        click_nav(page, "today")
        expect(visible_testid(page, "habit-card-h1")).to_be_visible()
        expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "true")
        click_nav(page, "stats")
        expect(visible_testid(page, "archived-habits-section")).to_contain_text("Archived Light")
        assert week_start_matches((read_storage_data(page) or {}).get("settings"), "sun")


@register_test(
    3,
    "F14+F13",
    "T3-13_json_import_overwrite_guard_with_analytics_integrity",
    "Pairwise F14 x F13: Cancelling overwrite preserves Streaks KPIs; confirming updates Streaks KPIs cleanly.",
    tags=("pairwise", "backup", "stats"),
)
def t3_13_json_import_overwrite_guard_with_analytics_integrity(ctx: RunContext) -> None:
    d2 = date_range_ending(MIDWEEK_TODAY, 2)
    d5 = date_range_ending(MIDWEEK_TODAY, 5)
    existing = build_seed_data(ctx, habits=[build_habit("h1", "Two Day", order=0)], logs_by_date={d: ["h1"] for d in d2})
    incoming = build_seed_data(ctx, habits=[build_habit("h9", "Five Day", order=0)], logs_by_date={d: ["h9"] for d in d5})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=existing, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "settings")
        upload_json_backup(page, incoming, filename="incoming1.json")
        visible_testid(page, "import-cancel-btn").click()

        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b2\b"))
        expect(visible_testid(page, "stat-best-streak")).to_contain_text(re.compile(r"\b2\b"))

        click_nav(page, "settings")
        upload_json_backup(page, incoming, filename="incoming2.json")
        visible_testid(page, "import-confirm-btn").click()
        expect(visible_testid(page, "import-status-message")).to_have_attribute("data-status", "success")

        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b5\b"))
        expect(visible_testid(page, "stat-best-streak")).to_contain_text(re.compile(r"\b5\b"))


@register_test(
    3,
    "F15+F10",
    "T3-14_midnight_reminder_banner_clears_on_completing_last_habit",
    "Pairwise F15 x F10: Midnight 00:15 reminder banner persists across tabs at 00:20 and auto-clears once final habit is checked.",
    tags=("pairwise", "reminders", "midnight"),
)
def t3_14_midnight_reminder_banner_clears_on_completing_last_habit(ctx: RunContext) -> None:
    habits = [build_habit("h1", "Already Done", order=0), build_habit("h2", "Final Remaining", order=1)]
    seed = build_seed_data(
        ctx,
        habits=habits,
        logs_by_date={"2026-12-06": ["h1"]},
        reminder_enabled=True,
        reminder_time="00:15",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso="2026-12-06T00:20:00Z",
        notif_permission="granted",
    ) as (_, page, _):
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
        click_nav(page, "calendar")
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
        click_nav(page, "today")
        visible_testid(page, "habit-toggle-h2").click()
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)


@register_test(
    3,
    "F05+F15",
    "T3-15_reset_all_clears_notified_keys_and_reminder_state",
    "Pairwise F05 x F15: 2-step Reset All purges gogigi_notified_* keys, disables reminders, and returns to empty state.",
    tags=("pairwise", "reset", "reminders"),
)
def t3_15_reset_all_clears_notified_keys_and_reminder_state(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Reminder Habit", order=0)],
        reminder_enabled=True,
        reminder_time="08:00",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        extra_storage={"gogigi_notified_2026-12-06": "1"},
        clock_iso="2026-12-06T10:00:00Z",
        notif_permission="granted",
    ) as (_, page, _):
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
        click_nav(page, "settings")
        visible_testid(page, "reset-all-btn").click()
        visible_testid(page, "reset-all-confirm-btn").click()

        assert page.evaluate("() => Object.keys(localStorage).filter((k) => k.startsWith('gogigi_notified_'))") == []
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)
        assert is_switch_checked(visible_testid(page, "reminder-toggle")) is False
        click_nav(page, "today")
        expect(visible_testid(page, "today-empty-state")).to_be_visible()


@register_test(
    3,
    "F05+F02+F11",
    "T3-16_legacy_v1_data_migration_preserves_theme_and_editability",
    "Pairwise F05 x F02/F11: Legacy v1 storage preserves saved light theme, renders All Day, and upgrades smoothly when edited to Night.",
    tags=("pairwise", "migration", "theme", "modal"),
)
def t3_16_legacy_v1_data_migration_preserves_theme_and_editability(ctx: RunContext) -> None:
    legacy = build_seed_data(
        ctx,
        habits=[build_habit("leg1", "Legacy Routine", include_time_of_day=False, order=0)],
        logs_by_date={MIDWEEK_TODAY: ["leg1"]},
        theme="light",
    )
    with open_app_context(
        ctx, viewport=DESKTOP, color_scheme="dark", seed_data=legacy, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, _):
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        expect(visible_testid(page, "habit-card-leg1")).to_contain_text("All Day")

        visible_testid(page, "habit-edit-leg1").click()
        visible_testid(page, "habit-time-select").select_option("night")
        visible_testid(page, "habit-modal-submit").click()

        expect(visible_testid(page, "habit-card-leg1")).to_contain_text("Night")
        page.reload(wait_until="domcontentloaded")
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        expect(visible_testid(page, "habit-card-leg1")).to_contain_text("Night")
        assert is_logged_in_storage(read_storage_data(page), MIDWEEK_TODAY, "leg1")


@register_test(
    3,
    "F06+F05+F10",
    "T3-17_offline_mode_crud_navigation_and_persistence",
    "Pairwise F06 x F05/F10: Full offline CRUD (create, toggle, reorder) and 4-view navigation persist across offline reload.",
    tags=("pairwise", "offline", "crud"),
)
def t3_17_offline_mode_crud_navigation_and_persistence(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Base Offline", order=0)])
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso=MIDWEEK_CLOCK_ISO,
        allow_offline_network_errors=True,
    ) as (context, page, errors):
        assert ensure_sw_controlling(page)
        context.set_offline(True)

        hid2 = create_habit_via_modal(page, "Created Offline", time_of_day="evening", target=4)
        assert hid2 is not None
        visible_testid(page, f"habit-toggle-{hid2}").click()
        visible_testid(page, f"habit-up-{hid2}").click()
        assert get_habit_card_ids(page) == [hid2, "h1"]

        for tab, tid in (("calendar", "calendar-view"), ("stats", "stats-view"), ("settings", "settings-view"), ("today", "hero-streak-banner")):
            click_nav(page, tab)
            expect(visible_testid(page, tid)).to_be_visible()

        page.reload(wait_until="domcontentloaded")
        assert get_habit_card_ids(page) == [hid2, "h1"]
        expect(visible_testid(page, f"habit-toggle-{hid2}")).to_have_attribute("aria-pressed", "true")
        assert not errors.page_errors


@register_test(
    3,
    "F01+F03+F04",
    "T3-18_cyber_cobalt_visual_invariants_across_all_views_and_modal",
    "Pairwise F01 x F03/F04: Zero shadows, zero backdrop blur, tabular-nums KPIs, and zero overflow hold across all 4 views + modal.",
    tags=("pairwise", "visual-invariants"),
)
def t3_18_cyber_cobalt_visual_invariants_across_all_views_and_modal(ctx: RunContext) -> None:
    habits = [
        build_habit("h1", "Active A", order=0, archived=False),
        build_habit("h2", "Archived B", order=1, archived=True),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        # Today + open HabitModal
        assert_no_horizontal_overflow(page)
        assert_zero_shadows_and_blur(page)
        visible_testid(page, "new-habit-btn").click()
        assert_zero_shadows_and_blur(page)
        visible_testid(page, "habit-modal-close").click()

        # Calendar, Streaks, Settings
        for tab, tid in (("calendar", "calendar-view"), ("stats", "stats-view"), ("settings", "settings-view")):
            click_nav(page, tab)
            expect(visible_testid(page, tid)).to_be_visible()
            assert_no_horizontal_overflow(page)
            assert_zero_shadows_and_blur(page)
            if tab == "stats":
                assert has_tabular_nums_inside(visible_testid(page, "stat-total-checkins"))
                assert has_tabular_nums_inside(visible_testid(page, "stat-best-streak"))
                assert has_tabular_nums_inside(visible_testid(page, "stat-30d-avg"))
