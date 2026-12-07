"""Tier 2 Boundary & Corner-Case E2E Tests — Calendar, Streaks/Archive, JSON Backup & Reminders (F12–F15)."""

from __future__ import annotations

import re

from playwright.sync_api import expect

from e2e.helpers import (
    DESKTOP,
    build_habit,
    build_seed_data,
    click_nav,
    date_range_ending,
    get_computed_color_rgba,
    get_effective_bg_rgba,
    get_habit_card_ids,
    is_logged_in_storage,
    open_app_context,
    read_storage_data,
    set_switch_checked,
    upload_json_backup,
    visible_testid,
)
from e2e.registry import RunContext, register_test

DEC6_CLOCK = "2026-12-06T12:00:00Z"
DEC6_TODAY = "2026-12-06"


# ===========================================================================
# F12 — Monthly Calendar History View (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F12",
    "T2-F12-01_future_dates_disabled_in_current_and_next_month",
    "Verify future calendar cells in the current month and next month carry disabled attribute and never record check-ins.",
    tags=("calendar", "future-guard"),
)
def t2_f12_01_future_dates_disabled_in_current_and_next_month(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Focus", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "calendar")
        expect(visible_testid(page, "calendar-day-2026-12-07")).to_be_disabled()
        expect(visible_testid(page, "calendar-day-2026-12-31")).to_be_disabled()

        visible_testid(page, "calendar-next-month").click()
        expect(visible_testid(page, "calendar-month-label")).to_contain_text(re.compile(r"january\s+2027", re.I))
        jan_cells = visible_testid(page, "calendar-view").locator('[data-testid^="calendar-day-2027-01-"]')
        expect(jan_cells).to_have_count(31)
        for i in range(31):
            expect(jan_cells.nth(i)).to_be_disabled()

        # Even if a single-habit filter is selected, future cells cannot be logged
        visible_testid(page, "calendar-filter-h1").click()
        expect(visible_testid(page, "calendar-day-2027-01-01")).to_be_disabled()
        assert not is_logged_in_storage(read_storage_data(page), "2027-01-01", "h1")


@register_test(
    2,
    "F12",
    "T2-F12-02_year_boundary_navigation_dec_to_jan_and_jan_to_dec",
    "Verify navigating backward from January 2026 lands on December 2025 (with Dec 31 cell) and forward returns to Jan 2026.",
    tags=("calendar", "year-boundary"),
)
def t2_f12_02_year_boundary_navigation_dec_to_jan_and_jan_to_dec(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "New Year Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso="2026-01-15T12:00:00Z") as (_, page, _):
        click_nav(page, "calendar")
        label = visible_testid(page, "calendar-month-label")
        expect(label).to_contain_text(re.compile(r"january\s+2026", re.I))

        visible_testid(page, "calendar-prev-month").click()
        expect(label).to_contain_text(re.compile(r"december\s+2025", re.I))
        expect(visible_testid(page, "calendar-day-2025-12-31")).to_be_visible()
        expect(visible_testid(page, "calendar-day-2025-12-31")).to_be_enabled()

        visible_testid(page, "calendar-next-month").click()
        expect(label).to_contain_text(re.compile(r"january\s+2026", re.I))
        expect(visible_testid(page, "calendar-day-2026-01-15")).to_be_visible()


@register_test(
    2,
    "F12",
    "T2-F12-03_leap_year_vs_non_leap_year_february_day_count",
    "Verify leap year February 2024 renders Feb 29 cell while non-leap February 2026 stops cleanly at Feb 28.",
    tags=("calendar", "leap-year"),
)
def t2_f12_03_leap_year_vs_non_leap_year_february_day_count(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Leap Check", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso="2024-02-15T12:00:00Z") as (_, page, _):
        click_nav(page, "calendar")
        expect(visible_testid(page, "calendar-month-label")).to_contain_text(re.compile(r"february\s+2024", re.I))
        expect(visible_testid(page, "calendar-day-2024-02-29")).to_be_visible()

    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso="2026-02-15T12:00:00Z") as (_, page, _):
        click_nav(page, "calendar")
        expect(visible_testid(page, "calendar-month-label")).to_contain_text(re.compile(r"february\s+2026", re.I))
        expect(visible_testid(page, "calendar-day-2026-02-28")).to_be_visible()
        expect(visible_testid(page, "calendar-day-2026-02-29")).to_have_count(0)


@register_test(
    2,
    "F12",
    "T2-F12-04_zero_active_habits_calendar_graceful_state",
    "Verify Calendar view with 0 active habits renders cleanly, keeps All filter, and allows clicking today with zero errors.",
    tags=("calendar", "empty"),
)
def t2_f12_04_zero_active_habits_calendar_graceful_state(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=DEC6_CLOCK) as (_, page, errors):
        click_nav(page, "calendar")
        expect(visible_testid(page, "calendar-view")).to_be_visible()
        expect(visible_testid(page, "calendar-filter-all")).to_be_visible()
        visible_testid(page, f"calendar-day-{DEC6_TODAY}").click()
        errors.assert_no_errors()


@register_test(
    2,
    "F12",
    "T2-F12-05_archived_habits_excluded_from_filters_and_day_detail",
    "Verify archived habits do not appear as Calendar filter pills or day-detail checklist toggles.",
    tags=("calendar", "archive-isolation"),
)
def t2_f12_05_archived_habits_excluded_from_filters_and_day_detail(ctx: RunContext) -> None:
    habits = [
        build_habit("act1", "Active Habit", order=0, archived=False),
        build_habit("arch1", "Archived Habit", order=1, archived=True),
    ]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "calendar")
        expect(visible_testid(page, "calendar-filter-act1")).to_be_visible()
        expect(visible_testid(page, "calendar-filter-arch1")).to_have_count(0)

        visible_testid(page, f"calendar-day-{DEC6_TODAY}").click()
        expect(visible_testid(page, "calendar-detail-toggle-act1")).to_be_visible()
        expect(visible_testid(page, "calendar-detail-toggle-arch1")).to_have_count(0)


@register_test(
    2,
    "F12",
    "T2-F12-06_single_habit_toggle_uncheck_and_filter_switch_sync",
    "Verify toggling a past cell ON then OFF in single-habit mode removes the log and syncs cleanly with All-Habits detail.",
    tags=("calendar", "uncheck", "sync"),
)
def t2_f12_06_single_habit_toggle_uncheck_and_filter_switch_sync(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Toggle Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "calendar")
        visible_testid(page, "calendar-filter-h1").click()
        cell = visible_testid(page, "calendar-day-2026-12-02")

        cell.click()
        assert is_logged_in_storage(read_storage_data(page), "2026-12-02", "h1")
        cell.click()
        assert not is_logged_in_storage(read_storage_data(page), "2026-12-02", "h1")

        visible_testid(page, "calendar-filter-all").click()
        visible_testid(page, "calendar-day-2026-12-02").click()
        expect(visible_testid(page, "calendar-day-detail")).to_be_visible()
        assert not is_logged_in_storage(read_storage_data(page), "2026-12-02", "h1")


# ===========================================================================
# F13 — Streaks & Completion Analytics + Archive Manager (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F13",
    "T2-F13-01_zero_habits_zero_logs_no_nan_division_by_zero",
    "Verify empty store renders safe 0 / 0 / 0% Streaks KPIs with zero NaN or Infinity anywhere in stats-view.",
    tags=("stats", "empty", "math"),
)
def t2_f13_01_zero_habits_zero_logs_no_nan_division_by_zero(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "stats")
        view = visible_testid(page, "stats-view")
        expect(view).to_be_visible()
        txt = view.inner_text()
        assert "NaN" not in txt and "Infinity" not in txt
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b0\b"))
        expect(visible_testid(page, "stat-best-streak")).to_contain_text(re.compile(r"\b0\b"))
        expect(visible_testid(page, "stat-30d-avg")).to_contain_text("0%")


@register_test(
    2,
    "F13",
    "T2-F13-02_broken_streak_best_exceeds_current_streak",
    "Verify historical 5-day streak followed by gap and 1-day current streak reports best=5 and current=1 accurately.",
    tags=("stats", "streak-history"),
)
def t2_f13_02_broken_streak_best_exceeds_current_streak(ctx: RunContext) -> None:
    logs = {
        "2026-12-01": ["h1"],
        "2026-12-02": ["h1"],
        "2026-12-03": ["h1"],
        "2026-12-04": ["h1"],
        "2026-12-05": ["h1"],
        "2026-12-15": ["h1"],
    }
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Comeback Habit", order=0)], logs_by_date=logs)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso="2026-12-15T12:00:00Z") as (_, page, _):
        click_nav(page, "stats")
        expect(visible_testid(page, "stat-best-streak")).to_contain_text(re.compile(r"\b5\b"))
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b6\b"))
        card = visible_testid(page, "stat-habit-h1")
        expect(card).to_contain_text("1")
        expect(card).to_contain_text("5")


@register_test(
    2,
    "F13",
    "T2-F13-03_restore_assigns_collision_free_max_order_plus_one",
    "Verify restoring an archived habit with stale order=0 assigns collision-free maxActiveOrder+1 (> 5) and reorders cleanly.",
    tags=("stats", "restore", "order-collision"),
)
def t2_f13_03_restore_assigns_collision_free_max_order_plus_one(ctx: RunContext) -> None:
    habits = [
        build_habit("a", "Active 0", order=0, archived=False),
        build_habit("b", "Active 2", order=2, archived=False),
        build_habit("c", "Active 5", order=5, archived=False),
        build_habit("arch", "Stale Zero Archive", order=0, archived=True),
    ]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "stats")
        visible_testid(page, "archive-restore-arch").click()

        stored = read_storage_data(page)
        assert stored is not None
        active = [h for h in stored["habits"] if not h["archived"]]
        orders = [h["order"] for h in active]
        assert len(set(orders)) == len(orders), f"Duplicate order collision after restore: {orders}"
        restored = next(h for h in active if h["id"] == "arch")
        assert restored["order"] >= 6, f"Expected restored order >= 6 (maxOrder + 1), got {restored['order']}"

        click_nav(page, "today")
        assert get_habit_card_ids(page) == ["a", "b", "c", "arch"]
        visible_testid(page, "habit-up-arch").click()
        assert get_habit_card_ids(page) == ["a", "b", "arch", "c"]


@register_test(
    2,
    "F13",
    "T2-F13-04_first_click_archive_delete_without_confirm_preserves_habit",
    "Verify clicking archive-delete-<id> once without clicking confirm preserves the archived habit and all its logs.",
    tags=("stats", "archive", "delete-guard"),
)
def t2_f13_04_first_click_archive_delete_without_confirm_preserves_habit(ctx: RunContext) -> None:
    d3 = date_range_ending(DEC6_TODAY, 3)
    seed = build_seed_data(
        ctx,
        habits=[build_habit("arch1", "Protected Archive", order=0, archived=True)],
        logs_by_date={d: ["arch1"] for d in d3},
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "stats")
        visible_testid(page, "archive-delete-arch1").click()
        expect(visible_testid(page, "archive-delete-confirm-arch1")).to_be_visible()

        # Navigate away without confirming
        click_nav(page, "today")
        click_nav(page, "stats")
        expect(visible_testid(page, "archived-habits-section")).to_contain_text("Protected Archive")
        stored = read_storage_data(page)
        for d in d3:
            assert is_logged_in_storage(stored, d, "arch1")


@register_test(
    2,
    "F13",
    "T2-F13-05_archived_section_hidden_when_no_archived_habits",
    "Verify archived-habits-section is absent/hidden when zero habits are archived.",
    tags=("stats", "archive"),
)
def t2_f13_05_archived_section_hidden_when_no_archived_habits(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Active Only", order=0, archived=False)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "stats")
        expect(visible_testid(page, "stats-view")).to_be_visible()
        expect(visible_testid(page, "archived-habits-section")).to_have_count(0)


@register_test(
    2,
    "F13",
    "T2-F13-06_100_percent_30d_consistency_caps_at_100_percent",
    "Verify a habit completed 40 consecutive days caps 30-Day Avg strictly at 100% while Total Check-ins reports 40.",
    tags=("stats", "cap"),
)
def t2_f13_06_100_percent_30d_consistency_caps_at_100_percent(ctx: RunContext) -> None:
    days_40 = date_range_ending("2026-12-15", 40)
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Iron Discipline", order=0)],
        logs_by_date={d: ["h1"] for d in days_40},
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso="2026-12-15T12:00:00Z") as (_, page, _):
        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b40\b"))
        avg_txt = visible_testid(page, "stat-30d-avg").inner_text()
        assert "100%" in avg_txt, f"Expected 100% cap on 30d avg, got {avg_txt!r}"
        assert not re.search(r"10[1-9]%|1[1-9][0-9]%|[2-9][0-9]{2}%", avg_txt), f"30d avg exceeded 100%: {avg_txt!r}"


# ===========================================================================
# F14 — JSON Backup Export & Validated Import (6 Tier 2 Tests)
# ===========================================================================


def _assert_error_status_styled(page) -> None:
    msg = visible_testid(page, "import-status-message")
    expect(msg).to_be_visible()
    expect(msg).to_have_attribute("data-status", "error")
    fg = get_computed_color_rgba(msg, "color")
    bg = get_effective_bg_rgba(msg)
    is_red = (fg[0] > fg[1] + 25 and fg[0] > fg[2] + 25) or (bg[0] > bg[1] + 25 and bg[0] > bg[2] + 25)
    assert is_red, f"Import error feedback should use error token styling, got fg={fg}, bg={bg}"


@register_test(
    2,
    "F14",
    "T2-F14-01_reject_malformed_json_syntax",
    "Verify malformed JSON syntax is rejected with error status styling without showing overwrite confirm or mutating data.",
    tags=("backup", "validation"),
)
def t2_f14_01_reject_malformed_json_syntax(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("keep", "Safe Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        upload_json_backup(page, "{invalid-json")
        _assert_error_status_styled(page)
        expect(visible_testid(page, "import-confirm-btn")).to_have_count(0)
        assert [h["id"] for h in (read_storage_data(page) or {})["habits"]] == ["keep"]


@register_test(
    2,
    "F14",
    "T2-F14-02_reject_logs_null_payload",
    "Verify backup JSON with logs: null is strictly rejected with data-status='error' leaving existing habits untouched.",
    tags=("backup", "validation", "regression"),
)
def t2_f14_02_reject_logs_null_payload(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("keep", "Safe Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        upload_json_backup(page, {"version": 1, "habits": [], "logs": None, "settings": {}})
        _assert_error_status_styled(page)
        expect(visible_testid(page, "import-confirm-btn")).to_have_count(0)
        assert [h["id"] for h in (read_storage_data(page) or {})["habits"]] == ["keep"]


@register_test(
    2,
    "F14",
    "T2-F14-03_reject_logs_array_payload",
    "Verify backup JSON with logs: [] (array instead of object) is strictly rejected with data-status='error'.",
    tags=("backup", "validation", "regression"),
)
def t2_f14_03_reject_logs_array_payload(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("keep", "Safe Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        upload_json_backup(page, {"version": 1, "habits": [], "logs": [], "settings": {}})
        _assert_error_status_styled(page)
        expect(visible_testid(page, "import-confirm-btn")).to_have_count(0)
        assert [h["id"] for h in (read_storage_data(page) or {})["habits"]] == ["keep"]


@register_test(
    2,
    "F14",
    "T2-F14-04_reject_non_object_top_level_payloads",
    "Verify non-object JSON payloads ('hello', 42, null, [1,2,3]) are all rejected safely without altering existing data.",
    tags=("backup", "validation"),
)
def t2_f14_04_reject_non_object_top_level_payloads(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("keep", "Safe Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        for idx, raw in enumerate(('"hello"', "42", "null", "[1,2,3]")):
            upload_json_backup(page, raw, filename=f"bad_{idx}.json")
            expect(visible_testid(page, "import-status-message")).to_have_attribute("data-status", "error")
            expect(visible_testid(page, "import-confirm-btn")).to_have_count(0)
        assert [h["id"] for h in (read_storage_data(page) or {})["habits"]] == ["keep"]


@register_test(
    2,
    "F14",
    "T2-F14-05_sanitize_out_of_range_targets_and_invalid_enums_on_import",
    "Verify importing structurally valid backup with targetDaysPerWeek=99/0 and unknown color/icon sanitizes cleanly.",
    tags=("backup", "sanitization"),
)
def t2_f14_05_sanitize_out_of_range_targets_and_invalid_enums_on_import(ctx: RunContext) -> None:
    dirty_backup = build_seed_data(
        ctx,
        habits=[
            build_habit("s1", "High Target", target_days_per_week=99, color="neon_fake", icon="ghost_fake", order=0),
            build_habit("s2", "Low Target", target_days_per_week=0, color="bad_col", icon="bad_ico", order=1),
        ],
    )
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        upload_json_backup(page, dirty_backup)
        expect(visible_testid(page, "import-status-message")).to_have_attribute("data-status", "success")

        stored = read_storage_data(page)
        assert stored is not None
        by_id = {h["id"]: h for h in stored["habits"]}
        assert by_id["s1"]["targetDaysPerWeek"] == 7
        assert by_id["s2"]["targetDaysPerWeek"] == 1

        click_nav(page, "today")
        expect(visible_testid(page, "habit-card-s1")).to_be_visible()
        expect(visible_testid(page, "habit-card-s2")).to_be_visible()
        assert visible_testid(page, "habit-card-s1").locator("svg").count() >= 1


@register_test(
    2,
    "F14",
    "T2-F14-06_export_filename_uses_local_date_near_utc_midnight",
    "Verify export backup filename uses local calendar date (2026-12-06) at 20:30 PST when UTC is already 2026-12-07.",
    tags=("backup", "timezone", "regression"),
)
def t2_f14_06_export_filename_uses_local_date_near_utc_midnight(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "PST Habit", order=0)])
    # 2026-12-06T20:30:00-08:00 == 2026-12-07T04:30:00Z
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        timezone_id="America/Los_Angeles",
        seed_data=seed,
        clock_iso="2026-12-06T20:30:00-08:00",
    ) as (_, page, _):
        click_nav(page, "settings")
        with page.expect_download() as dl_info:
            visible_testid(page, "export-json-btn").click()
        fname = dl_info.value.suggested_filename
        assert fname == "gogigi-backup-2026-12-06.json", (
            f"Backup filename leaked UTC date instead of local date: got {fname!r}"
        )


# ===========================================================================
# F15 — Daily Browser Reminders & Week-Start Settings (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F15",
    "T2-F15-01_midnight_00_00_reminder_not_coerced_to_09_00",
    "Verify 00:00 reminder triggers at 00:02 local time (catching legacy (hh || 9) -> 09:00 coercion regression).",
    tags=("reminders", "midnight", "regression"),
)
def t2_f15_01_midnight_00_00_reminder_not_coerced_to_09_00(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Midnight Owl", order=0)],
        reminder_enabled=True,
        reminder_time="00:00",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso="2026-12-06T00:02:00Z",
        notif_permission="granted",
    ) as (_, page, _):
        expect(visible_testid(page, "reminder-banner")).to_be_visible()


@register_test(
    2,
    "F15",
    "T2-F15-02_midnight_00_15_and_00_05_threshold_precision",
    "Verify 00:15 reminder stays hidden at 00:14 and activates cleanly after clock advances across 00:15 to 00:16.",
    tags=("reminders", "midnight", "clock"),
)
def t2_f15_02_midnight_00_15_and_00_05_threshold_precision(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Precise Midnight", order=0)],
        reminder_enabled=True,
        reminder_time="00:15",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso="2026-12-06T00:14:00Z",
        notif_permission="granted",
    ) as (_, page, _):
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)
        page.clock.run_for(125_000)  # +2m 5s -> 00:16:05, fires 60s interval ticks
        expect(visible_testid(page, "reminder-banner")).to_be_visible()


@register_test(
    2,
    "F15",
    "T2-F15-03_reminder_does_not_show_before_scheduled_time_or_when_disabled",
    "Verify reminder-banner remains hidden before scheduled time when enabled and after scheduled time when disabled.",
    tags=("reminders", "guard"),
)
def t2_f15_03_reminder_does_not_show_before_scheduled_time_or_when_disabled(ctx: RunContext) -> None:
    # Case 1: Enabled at 09:00, current time 08:30 -> hidden
    seed_early = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Habit", order=0)],
        reminder_enabled=True,
        reminder_time="09:00",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed_early,
        clock_iso="2026-12-06T08:30:00Z",
        notif_permission="granted",
    ) as (_, page, _):
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)

    # Case 2: Disabled at 09:00, current time 10:00 -> hidden
    seed_off = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Habit", order=0)],
        reminder_enabled=False,
        reminder_time="09:00",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed_off,
        clock_iso="2026-12-06T10:00:00Z",
        notif_permission="granted",
    ) as (_, page, _):
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)


@register_test(
    2,
    "F15",
    "T2-F15-04_denied_notification_permission_displays_warning",
    "Verify denied Notification.permission surfaces reminder-permission-warning while keeping in-app banner functional.",
    tags=("reminders", "permissions"),
)
def t2_f15_04_denied_notification_permission_displays_warning(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Denied Perm Habit", order=0)],
        reminder_enabled=False,
        reminder_time="09:00",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso="2026-12-06T10:00:00Z",
        notif_permission="denied",
    ) as (_, page, errors):
        click_nav(page, "settings")
        set_switch_checked(visible_testid(page, "reminder-toggle"), True)
        expect(visible_testid(page, "reminder-permission-warning")).to_be_visible()
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
        errors.assert_no_errors()


@register_test(
    2,
    "F15",
    "T2-F15-05_unsupported_notification_api_graceful_fallback",
    "Verify environments lacking window.Notification degrade cleanly to the in-app reminder banner with zero errors.",
    tags=("reminders", "unsupported"),
)
def t2_f15_05_unsupported_notification_api_graceful_fallback(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "No Notif API Habit", order=0)],
        reminder_enabled=False,
        reminder_time="08:00",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso="2026-12-06T10:00:00Z",
        notif_permission="unsupported",
    ) as (_, page, errors):
        click_nav(page, "settings")
        set_switch_checked(visible_testid(page, "reminder-toggle"), True)
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
        errors.assert_no_errors()


@register_test(
    2,
    "F15",
    "T2-F15-06_midnight_day_rollover_resets_dismissed_banner",
    "Verify crossing midnight (23:55 -> 00:10 next day) updates todayKey and re-shows a previously dismissed reminder banner.",
    tags=("reminders", "midnight-rollover", "clock"),
)
def t2_f15_06_midnight_day_rollover_resets_dismissed_banner(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Rollover Habit", order=0)],
        reminder_enabled=True,
        reminder_time="00:05",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso="2026-12-06T23:55:00Z",
        notif_permission="granted",
    ) as (_, page, _):
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
        visible_testid(page, "reminder-banner-dismiss").click()
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)

        # Advance 15 minutes across midnight into 2026-12-07 00:10:00Z (past 00:05)
        page.clock.run_for(15 * 60 * 1000)
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
