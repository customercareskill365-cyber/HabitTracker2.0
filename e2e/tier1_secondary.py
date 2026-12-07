"""Tier 1 Happy-Path E2E Tests — Calendar, Streaks/Archive, JSON Backup & Reminders/Settings (F12–F15)."""

from __future__ import annotations

import json
import re
from pathlib import Path

from playwright.sync_api import expect

from e2e.helpers import (
    DESKTOP,
    MIDWEEK_CLOCK_ISO,
    MIDWEEK_TODAY,
    MOBILE,
    assert_no_horizontal_overflow,
    build_habit,
    build_seed_data,
    click_nav,
    date_range_ending,
    get_computed_color_rgba,
    get_effective_bg_rgba,
    habit_exists_in_any_log,
    is_logged_in_storage,
    is_switch_checked,
    open_app_context,
    read_storage_data,
    set_switch_checked,
    upload_json_backup,
    visible_testid,
    week_start_matches,
)
from e2e.registry import RunContext, register_test

DEC6_CLOCK = "2026-12-06T12:00:00Z"
DEC6_TODAY = "2026-12-06"


# ===========================================================================
# F12 — Monthly Calendar History View (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F12",
    "T1-F12-01_calendar_renders_current_month_and_today_cell",
    "Verify Calendar view mounts via nav-calendar, shows current month/year label, and enables today's date cell.",
    tags=("calendar", "render"),
)
def t1_f12_01_calendar_renders_current_month_and_today_cell(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Study", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "calendar")
        expect(visible_testid(page, "calendar-view")).to_be_visible()
        label = visible_testid(page, "calendar-month-label")
        expect(label).to_contain_text(re.compile(r"december", re.I))
        expect(label).to_contain_text("2026")
        today_cell = visible_testid(page, f"calendar-day-{DEC6_TODAY}")
        expect(today_cell).to_be_visible()
        expect(today_cell).to_be_enabled()


@register_test(
    1,
    "F12",
    "T1-F12-02_month_prev_next_and_today_jump",
    "Verify calendar-prev-month, calendar-next-month, and calendar-today-btn navigate cleanly across months.",
    tags=("calendar", "navigation"),
)
def t1_f12_02_month_prev_next_and_today_jump(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Study", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "calendar")
        label = visible_testid(page, "calendar-month-label")
        expect(label).to_contain_text(re.compile(r"december\s+2026", re.I))

        visible_testid(page, "calendar-prev-month").click()
        expect(label).to_contain_text(re.compile(r"november\s+2026", re.I))

        visible_testid(page, "calendar-next-month").click()
        expect(label).to_contain_text(re.compile(r"december\s+2026", re.I))

        visible_testid(page, "calendar-prev-month").click()
        visible_testid(page, "calendar-prev-month").click()
        expect(label).to_contain_text(re.compile(r"october\s+2026", re.I))

        visible_testid(page, "calendar-today-btn").click()
        expect(label).to_contain_text(re.compile(r"december\s+2026", re.I))
        expect(visible_testid(page, f"calendar-day-{DEC6_TODAY}")).to_be_visible()


@register_test(
    1,
    "F12",
    "T1-F12-03_all_habits_mode_day_detail_checklist_toggle",
    "Verify clicking a past day in All-Habits calendar mode populates day-detail checklist and persists toggle.",
    tags=("calendar", "day-detail"),
)
def t1_f12_03_all_habits_mode_day_detail_checklist_toggle(ctx: RunContext) -> None:
    habits = [build_habit("h1", "Read", order=0), build_habit("h2", "Walk", order=1)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "calendar")
        expect(visible_testid(page, "calendar-filter-all")).to_be_visible()

        visible_testid(page, "calendar-day-2026-12-04").click()
        detail = visible_testid(page, "calendar-day-detail")
        expect(detail).to_be_visible()
        expect(visible_testid(page, "calendar-detail-toggle-h1")).to_be_visible()
        expect(visible_testid(page, "calendar-detail-toggle-h2")).to_be_visible()

        visible_testid(page, "calendar-detail-toggle-h1").click()
        data = read_storage_data(page)
        assert is_logged_in_storage(data, "2026-12-04", "h1")
        assert not is_logged_in_storage(data, "2026-12-04", "h2")

        page.reload(wait_until="domcontentloaded")
        data_after = read_storage_data(page)
        assert is_logged_in_storage(data_after, "2026-12-04", "h1")


@register_test(
    1,
    "F12",
    "T1-F12-04_single_habit_filter_direct_cell_toggle",
    "Verify selecting a single habit filter pill lets clicking a past day cell toggle completion directly.",
    tags=("calendar", "single-habit"),
)
def t1_f12_04_single_habit_filter_direct_cell_toggle(ctx: RunContext) -> None:
    habits = [build_habit("h1", "Focus", order=0), build_habit("h2", "Stretch", order=1)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "calendar")
        visible_testid(page, "calendar-filter-h1").click()
        visible_testid(page, "calendar-day-2026-12-03").click()

        data = read_storage_data(page)
        assert is_logged_in_storage(data, "2026-12-03", "h1")
        assert not is_logged_in_storage(data, "2026-12-03", "h2")

        page.reload(wait_until="domcontentloaded")
        assert is_logged_in_storage(read_storage_data(page), "2026-12-03", "h1")


@register_test(
    1,
    "F12",
    "T1-F12-05_heatmap_visual_distinction_none_partial_full",
    "Verify All-Habits calendar heatmap visually distinguishes 0%, partial (50%), and 100% completion cells.",
    tags=("calendar", "heatmap"),
)
def t1_f12_05_heatmap_visual_distinction_none_partial_full(ctx: RunContext) -> None:
    habits = [build_habit("h1", "One", order=0), build_habit("h2", "Two", order=1)]
    seed = build_seed_data(
        ctx,
        habits=habits,
        logs_by_date={
            "2026-12-02": ["h1"],
            "2026-12-03": ["h1", "h2"],
        },
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "calendar")
        c0 = visible_testid(page, "calendar-day-2026-12-01")
        c1 = visible_testid(page, "calendar-day-2026-12-02")
        c2 = visible_testid(page, "calendar-day-2026-12-03")

        def _sig(loc) -> tuple:
            return (
                get_effective_bg_rgba(loc)[:3],
                get_computed_color_rgba(loc, "borderTopColor")[:3],
                loc.inner_text().strip(),
            )

        s0, s1, s2 = _sig(c0), _sig(c1), _sig(c2)
        assert s0[:2] != s2[:2], f"0% and 100% heatmap cells look identical: {s0} vs {s2}"
        assert s0[:2] != s1[:2] or s1[:2] != s2[:2], (
            f"Heatmap cells lack intensity progression: none={s0}, partial={s1}, full={s2}"
        )


@register_test(
    1,
    "F12",
    "T1-F12-06_desktop_7_5_split_and_mobile_stacked_layout",
    "Verify Desktop renders Calendar grid and day-detail side-by-side (7/5 split) while Mobile stacks without overflow.",
    tags=("calendar", "responsive"),
)
def t1_f12_06_desktop_7_5_split_and_mobile_stacked_layout(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Study", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "calendar")
        cell_box = visible_testid(page, f"calendar-day-{DEC6_TODAY}").bounding_box()
        detail_box = visible_testid(page, "calendar-day-detail").bounding_box()
        assert cell_box and detail_box
        assert detail_box["x"] > cell_box["x"] + cell_box["width"] - 5, (
            f"Expected Desktop side-by-side 7/5 layout: cell={cell_box}, detail={detail_box}"
        )

    with open_app_context(ctx, viewport=MOBILE, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "calendar")
        assert_no_horizontal_overflow(page)
        cell_box = visible_testid(page, f"calendar-day-{DEC6_TODAY}").bounding_box()
        detail_box = visible_testid(page, "calendar-day-detail").bounding_box()
        assert cell_box and detail_box
        assert detail_box["y"] >= cell_box["y"] + cell_box["height"] - 5, (
            f"Expected Mobile stacked layout: cell={cell_box}, detail={detail_box}"
        )


# ===========================================================================
# F13 — Streaks & Completion Analytics + Archive Manager (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F13",
    "T1-F13-01_kpi_cards_compute_exact_total_best_streak_and_30d_avg",
    "Verify Streaks KPI cards compute exact Total Check-ins (6), Best Streak (4), and 30-Day Avg (10%).",
    tags=("stats", "kpi"),
)
def t1_f13_01_kpi_cards_compute_exact_total_best_streak_and_30d_avg(ctx: RunContext) -> None:
    habits = [build_habit("h1", "Deep Work", order=0), build_habit("h2", "Walk", order=1)]
    # h1: 4 consecutive days Dec 3..6; h2: 2 days Dec 5..6 -> total=6, best=4, 30d avg = 6/60 = 10%
    logs = {
        "2026-12-03": ["h1"],
        "2026-12-04": ["h1"],
        "2026-12-05": ["h1", "h2"],
        "2026-12-06": ["h1", "h2"],
    }
    seed = build_seed_data(ctx, habits=habits, logs_by_date=logs)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "stats")
        expect(visible_testid(page, "stats-view")).to_be_visible()
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b6\b"))
        expect(visible_testid(page, "stat-best-streak")).to_contain_text(re.compile(r"\b4\b"))
        expect(visible_testid(page, "stat-30d-avg")).to_contain_text("10%")


@register_test(
    1,
    "F13",
    "T1-F13-02_per_habit_analytics_cards_show_streaks_and_30d_rate",
    "Verify per-habit analytics cards display habit names, streaks, totals, weekly target, and 30d completion rate.",
    tags=("stats", "per-habit"),
)
def t1_f13_02_per_habit_analytics_cards_show_streaks_and_30d_rate(ctx: RunContext) -> None:
    d3 = date_range_ending(DEC6_TODAY, 3)
    habits = [
        build_habit("h1", "Hydration", target_days_per_week=7, order=0),
        build_habit("h2", "Journal", target_days_per_week=5, order=1),
    ]
    logs = {d: ["h1"] for d in d3}
    logs[DEC6_TODAY].append("h2")
    seed = build_seed_data(ctx, habits=habits, logs_by_date=logs)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "stats")
        c1 = visible_testid(page, "stat-habit-h1")
        c2 = visible_testid(page, "stat-habit-h2")
        expect(c1).to_contain_text("Hydration")
        expect(c1).to_contain_text("3")
        expect(c1).to_contain_text("10%")
        expect(c2).to_contain_text("Journal")
        expect(c2).to_contain_text("1")
        expect(c2).to_contain_text("5")


@register_test(
    1,
    "F13",
    "T1-F13-03_archived_habits_section_lists_archived_items",
    "Verify archived-habits-section displays archived habits with restore and delete actions.",
    tags=("stats", "archive"),
)
def t1_f13_03_archived_habits_section_lists_archived_items(ctx: RunContext) -> None:
    habits = [
        build_habit("h1", "Active Habit", order=0, archived=False),
        build_habit("h2", "Archived Habit", order=1, archived=True),
    ]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "stats")
        sec = visible_testid(page, "archived-habits-section")
        expect(sec).to_be_visible()
        expect(sec).to_contain_text("Archived Habit")
        expect(visible_testid(page, "archive-restore-h2")).to_be_visible()
        expect(visible_testid(page, "archive-delete-h2")).to_be_visible()


@register_test(
    1,
    "F13",
    "T1-F13-04_restore_archived_habit_preserves_history_and_returns_to_today",
    "Verify restoring an archived habit returns it to Today with historical streak intact across reload.",
    tags=("stats", "restore"),
)
def t1_f13_04_restore_archived_habit_preserves_history_and_returns_to_today(ctx: RunContext) -> None:
    d3 = date_range_ending(DEC6_TODAY, 3)
    habits = [
        build_habit("h1", "Active One", order=0, archived=False),
        build_habit("h2", "Restorable Streak", order=1, archived=True),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={d: ["h2"] for d in d3})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "stats")
        visible_testid(page, "archive-restore-h2").click()
        expect(visible_testid(page, "archive-restore-h2")).to_have_count(0)

        click_nav(page, "today")
        card = visible_testid(page, "habit-card-h2")
        expect(card).to_be_visible()
        expect(card).to_contain_text(re.compile(r"\b3d\b", re.I))

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "habit-card-h2")).to_be_visible()
        expect(visible_testid(page, "habit-card-h2")).to_contain_text(re.compile(r"\b3d\b", re.I))


@register_test(
    1,
    "F13",
    "T1-F13-05_two_step_permanent_delete_from_archive_purges_logs",
    "Verify 2-step permanent delete in Streaks Archive requires confirm click, removes habit, purges logs, and lowers total KPI.",
    tags=("stats", "archive", "delete"),
)
def t1_f13_05_two_step_permanent_delete_from_archive_purges_logs(ctx: RunContext) -> None:
    d4 = date_range_ending(DEC6_TODAY, 4)
    habits = [
        build_habit("h1", "Keep Active", order=0, archived=False),
        build_habit("h2", "Purge Archived", order=1, archived=True),
    ]
    logs = {d: ["h2"] for d in d4}
    logs["2026-12-05"].append("h1")
    logs["2026-12-06"].append("h1")
    seed = build_seed_data(ctx, habits=habits, logs_by_date=logs)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b6\b"))

        visible_testid(page, "archive-delete-h2").click()
        expect(visible_testid(page, "archive-delete-confirm-h2")).to_be_visible()
        visible_testid(page, "archive-delete-confirm-h2").click()

        expect(visible_testid(page, "archive-delete-h2")).to_have_count(0)
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b2\b"))
        data = read_storage_data(page)
        assert data is not None and not habit_exists_in_any_log(data, "h2")

        page.reload(wait_until="domcontentloaded")
        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b2\b"))


@register_test(
    1,
    "F13",
    "T1-F13-06_stats_view_updates_live_after_checkins",
    "Verify checking in on Today immediately reflects in Streaks total check-ins, best streak, and per-habit card.",
    tags=("stats", "live-sync"),
)
def t1_f13_06_stats_view_updates_live_after_checkins(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Morning Run", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        visible_testid(page, "habit-toggle-h1").click()
        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b1\b"))
        expect(visible_testid(page, "stat-best-streak")).to_contain_text(re.compile(r"\b1\b"))
        expect(visible_testid(page, "stat-habit-h1")).to_contain_text("Morning Run")
        expect(visible_testid(page, "stat-habit-h1")).to_contain_text("1")


# ===========================================================================
# F14 — JSON Backup Export & Validated Import (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F14",
    "T1-F14-01_export_json_downloads_local_date_filename_and_valid_schema",
    "Verify Export JSON downloads gogigi-backup-YYYY-MM-DD.json containing valid version:1 habits, logs, and settings.",
    tags=("backup", "export"),
)
def t1_f14_01_export_json_downloads_local_date_filename_and_valid_schema(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Backup Habit", description="Keep safe", time_of_day="night", target_days_per_week=6, order=0)],
        logs_by_date={DEC6_TODAY: ["h1"]},
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        with page.expect_download() as dl_info:
            visible_testid(page, "export-json-btn").click()
        dl = dl_info.value
        assert dl.suggested_filename == f"gogigi-backup-{DEC6_TODAY}.json", f"Unexpected filename: {dl.suggested_filename!r}"
        dl_path = dl.path()
        assert dl_path is not None
        parsed = json.loads(Path(dl_path).read_text(encoding="utf-8"))
        assert parsed.get("version") == 1
        assert len(parsed.get("habits", [])) == 1 and parsed["habits"][0]["name"] == "Backup Habit"
        assert is_logged_in_storage(parsed, DEC6_TODAY, "h1")
        assert isinstance(parsed.get("settings"), dict)


@register_test(
    1,
    "F14",
    "T1-F14-02_import_valid_json_into_empty_store_succeeds",
    "Verify uploading a valid backup JSON into an empty store applies immediately with data-status='success' and persists.",
    tags=("backup", "import"),
)
def t1_f14_02_import_valid_json_into_empty_store_succeeds(ctx: RunContext) -> None:
    payload = build_seed_data(
        ctx,
        habits=[build_habit("imp1", "Imported Focus", time_of_day="morning", target_days_per_week=5, order=0)],
        logs_by_date={DEC6_TODAY: ["imp1"]},
    )
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        upload_json_backup(page, payload)
        status = visible_testid(page, "import-status-message")
        expect(status).to_be_visible()
        expect(status).to_have_attribute("data-status", "success")

        click_nav(page, "today")
        expect(visible_testid(page, "habit-card-imp1")).to_be_visible()
        expect(visible_testid(page, "habit-toggle-imp1")).to_have_attribute("aria-pressed", "true")

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "habit-card-imp1")).to_be_visible()


@register_test(
    1,
    "F14",
    "T1-F14-03_import_with_existing_habits_requires_confirm_then_overwrites",
    "Verify importing when habits exist displays confirm/cancel guard, waits before overwriting, then replaces on confirm.",
    tags=("backup", "import", "confirm"),
)
def t1_f14_03_import_with_existing_habits_requires_confirm_then_overwrites(ctx: RunContext) -> None:
    existing = build_seed_data(ctx, habits=[build_habit("old1", "Old Habit", order=0)])
    replacement = build_seed_data(ctx, habits=[build_habit("new1", "New Replacement", order=0)], logs_by_date={DEC6_TODAY: ["new1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=existing, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        upload_json_backup(page, replacement)
        expect(visible_testid(page, "import-confirm-btn")).to_be_visible()
        expect(visible_testid(page, "import-cancel-btn")).to_be_visible()

        # Before confirming, Old Habit must remain untouched in storage
        mid = read_storage_data(page)
        assert mid is not None and [h["id"] for h in mid["habits"]] == ["old1"]

        visible_testid(page, "import-confirm-btn").click()
        expect(visible_testid(page, "import-status-message")).to_have_attribute("data-status", "success")

        click_nav(page, "today")
        expect(visible_testid(page, "habit-card-new1")).to_be_visible()
        expect(visible_testid(page, "habit-card-old1")).to_have_count(0)

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "habit-card-new1")).to_be_visible()


@register_test(
    1,
    "F14",
    "T1-F14-04_export_import_full_roundtrip_preserves_archived_and_metadata",
    "Verify full Export -> Reset All -> Import roundtrip restores active/archived habits, metadata, logs, and settings.",
    tags=("backup", "roundtrip"),
)
def t1_f14_04_export_import_full_roundtrip_preserves_archived_and_metadata(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[
            build_habit("h1", "Night Code", description="Build side project", icon="coffee", color="amber", target_days_per_week=4, time_of_day="night", order=0, archived=False),
            build_habit("h2", "Old Archive", icon="leaf", color="emerald", target_days_per_week=3, time_of_day="evening", order=1, archived=True),
        ],
        logs_by_date={"2026-12-05": ["h1", "h2"], "2026-12-06": ["h1"]},
        week_start="sun",
    )
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        with page.expect_download() as dl_info:
            visible_testid(page, "export-json-btn").click()
        exported_bytes = Path(dl_info.value.path()).read_bytes()

        # Wipe via 2-step Reset All
        visible_testid(page, "reset-all-btn").click()
        visible_testid(page, "reset-all-confirm-btn").click()

        # Re-import exported backup into clean store
        upload_json_backup(page, exported_bytes, filename="roundtrip.json")
        if visible_testid(page, "import-confirm-btn").count() > 0:
            visible_testid(page, "import-confirm-btn").click()
        expect(visible_testid(page, "import-status-message")).to_have_attribute("data-status", "success")

        restored = read_storage_data(page)
        assert restored is not None
        by_id = {h["id"]: h for h in restored["habits"]}
        assert set(by_id.keys()) == {"h1", "h2"}
        assert by_id["h1"]["timeOfDay"] == "night" and by_id["h1"]["targetDaysPerWeek"] == 4
        assert by_id["h1"]["color"] == "amber" and by_id["h1"]["icon"] == "coffee"
        assert by_id["h2"]["archived"] is True
        assert is_logged_in_storage(restored, "2026-12-05", "h2")
        assert is_logged_in_storage(restored, "2026-12-06", "h1")
        assert week_start_matches(restored.get("settings"), "sun")


@register_test(
    1,
    "F14",
    "T1-F14-05_import_cancel_keeps_existing_data_intact",
    "Verify cancelling import overwrite prompt discards pending import and preserves existing habits and logs.",
    tags=("backup", "cancel"),
)
def t1_f14_05_import_cancel_keeps_existing_data_intact(ctx: RunContext) -> None:
    existing = build_seed_data(ctx, habits=[build_habit("keep1", "KeepMe", order=0)], logs_by_date={DEC6_TODAY: ["keep1"]})
    incoming = build_seed_data(ctx, habits=[build_habit("rep1", "ReplaceMe", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=existing, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        upload_json_backup(page, incoming)
        expect(visible_testid(page, "import-cancel-btn")).to_be_visible()
        visible_testid(page, "import-cancel-btn").click()
        expect(visible_testid(page, "import-confirm-btn")).to_have_count(0)

        click_nav(page, "today")
        expect(visible_testid(page, "habit-card-keep1")).to_be_visible()
        expect(visible_testid(page, "habit-card-rep1")).to_have_count(0)
        assert is_logged_in_storage(read_storage_data(page), DEC6_TODAY, "keep1")


@register_test(
    1,
    "F14",
    "T1-F14-06_import_legacy_backup_without_time_of_day",
    "Verify importing a legacy v1 backup omitting timeOfDay succeeds and displays All Day with logs intact.",
    tags=("backup", "legacy"),
)
def t1_f14_06_import_legacy_backup_without_time_of_day(ctx: RunContext) -> None:
    legacy = build_seed_data(
        ctx,
        habits=[build_habit("leg1", "Legacy Stretch", include_time_of_day=False, order=0)],
        logs_by_date={DEC6_TODAY: ["leg1"]},
    )
    assert "timeOfDay" not in legacy["habits"][0]
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=DEC6_CLOCK) as (_, page, _):
        click_nav(page, "settings")
        upload_json_backup(page, legacy)
        expect(visible_testid(page, "import-status-message")).to_have_attribute("data-status", "success")

        click_nav(page, "today")
        card = visible_testid(page, "habit-card-leg1")
        expect(card).to_be_visible()
        expect(card).to_contain_text("All Day")
        expect(visible_testid(page, "habit-toggle-leg1")).to_have_attribute("aria-pressed", "true")


# ===========================================================================
# F15 — Daily Browser Reminders & Week-Start Settings (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F15",
    "T1-F15-01_week_start_toggle_mon_and_sun_persists",
    "Verify toggling week-start between Sunday and Monday persists settings.weekStartsOn across reloads.",
    tags=("settings", "week-start"),
)
def t1_f15_01_week_start_toggle_mon_and_sun_persists(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "settings")
        visible_testid(page, "week-start-sun").click()
        assert week_start_matches((read_storage_data(page) or {}).get("settings"), "sun")

        page.reload(wait_until="domcontentloaded")
        assert week_start_matches((read_storage_data(page) or {}).get("settings"), "sun")

        click_nav(page, "settings")
        visible_testid(page, "week-start-mon").click()
        assert week_start_matches((read_storage_data(page) or {}).get("settings"), "mon")

        page.reload(wait_until="domcontentloaded")
        assert week_start_matches((read_storage_data(page) or {}).get("settings"), "mon")


@register_test(
    1,
    "F15",
    "T1-F15-02_week_start_sun_updates_week_strip_and_calendar_headers",
    "Verify selecting Sunday week start updates both Today's week-strip first tile and Calendar's first weekday column.",
    tags=("settings", "week-start"),
)
def t1_f15_02_week_start_sun_updates_week_strip_and_calendar_headers(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Focus", order=0)], week_start="mon")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "settings")
        visible_testid(page, "week-start-sun").click()

        click_nav(page, "today")
        first_tile = visible_testid(page, "week-strip").locator('[data-testid^="week-day-"]').first
        assert "SUN" in first_tile.inner_text().upper()

        click_nav(page, "calendar")
        cal_text = visible_testid(page, "calendar-view").inner_text()
        sun_idx = cal_text.upper().find("SUN")
        mon_idx = cal_text.upper().find("MON")
        assert 0 <= sun_idx < mon_idx, f"Calendar weekday headers do not start with Sun before Mon: {cal_text[:200]!r}"


@register_test(
    1,
    "F15",
    "T1-F15-03_enable_reminder_and_set_time_persists",
    "Verify enabling daily reminders and setting reminder-time-input to 19:30 persists across reload.",
    tags=("reminders", "settings"),
)
def t1_f15_03_enable_reminder_and_set_time_persists(ctx: RunContext) -> None:
    with open_app_context(
        ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO, notif_permission="granted"
    ) as (_, page, _):
        click_nav(page, "settings")
        toggle = visible_testid(page, "reminder-toggle")
        set_switch_checked(toggle, True)
        assert is_switch_checked(toggle) is True

        time_input = visible_testid(page, "reminder-time-input")
        expect(time_input).to_be_visible()
        time_input.fill("19:30")
        expect(time_input).to_have_value("19:30")

        page.reload(wait_until="domcontentloaded")
        click_nav(page, "settings")
        assert is_switch_checked(visible_testid(page, "reminder-toggle")) is True
        expect(visible_testid(page, "reminder-time-input")).to_have_value("19:30")


@register_test(
    1,
    "F15",
    "T1-F15-04_reminder_banner_triggers_past_scheduled_time_with_remaining",
    "Verify in-app reminder-banner appears when reminders are enabled, time >= reminderTime, and >= 1 habit remains.",
    tags=("reminders", "banner"),
)
def t1_f15_04_reminder_banner_triggers_past_scheduled_time_with_remaining(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Pending Habit", order=0)],
        reminder_enabled=True,
        reminder_time="09:00",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso="2026-12-09T10:00:00Z",
        notif_permission="granted",
    ) as (_, page, _):
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
        expect(visible_testid(page, "reminder-banner-dismiss")).to_be_visible()


@register_test(
    1,
    "F15",
    "T1-F15-05_reminder_banner_dismiss_hides_for_today",
    "Verify dismissing reminder-banner hides it immediately and keeps it dismissed across tab switches on the same day.",
    tags=("reminders", "dismiss"),
)
def t1_f15_05_reminder_banner_dismiss_hides_for_today(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Pending Habit", order=0)],
        reminder_enabled=True,
        reminder_time="09:00",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso="2026-12-09T10:00:00Z",
        notif_permission="granted",
    ) as (_, page, _):
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
        visible_testid(page, "reminder-banner-dismiss").click()
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)

        click_nav(page, "calendar")
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)
        click_nav(page, "today")
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)


@register_test(
    1,
    "F15",
    "T1-F15-06_completing_all_habits_automatically_clears_reminder_banner",
    "Verify checking off the last remaining active habit automatically dismisses reminder-banner.",
    tags=("reminders", "auto-clear"),
)
def t1_f15_06_completing_all_habits_automatically_clears_reminder_banner(ctx: RunContext) -> None:
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Last Pending Habit", order=0)],
        reminder_enabled=True,
        reminder_time="09:00",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso="2026-12-09T10:00:00Z",
        notif_permission="granted",
    ) as (_, page, _):
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)
