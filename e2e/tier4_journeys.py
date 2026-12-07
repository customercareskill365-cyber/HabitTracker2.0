"""Tier 4 Real-World Application Scenarios — 9 Multi-Step End-to-End User Journeys."""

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
    get_habit_card_ids,
    get_linear_progress_ratio,
    get_modal_parts,
    get_svg_ring_metrics,
    get_workspace_bg_rgba,
    habit_exists_in_any_log,
    is_logged_in_storage,
    open_app_context,
    read_storage_data,
    set_switch_checked,
    upload_json_backup,
    visible_testid,
    week_start_matches,
)
from e2e.registry import RunContext, register_test


@register_test(
    4,
    "J1",
    "T4-01_new_user_onboarding_to_perfect_day",
    "Journey 1 (Desktop): Fresh user lands in dark empty state, loads starters, adds Night habit, completes all via click & keyboard, verifies 100% ring & reload persistence.",
    tags=("journey", "onboarding", "desktop"),
)
def t4_01_new_user_onboarding_to_perfect_day(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, errors):
        # 1. Fresh install lands in Cyber Cobalt Dark on empty state
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="landing dark canvas")
        expect(visible_testid(page, "today-empty-state")).to_be_visible()

        # 2. Load starter habits
        visible_testid(page, "load-starters-btn").click()
        expect(visible_testid(page, "today-empty-state")).to_have_count(0)
        starter_ids = get_habit_card_ids(page)
        assert len(starter_ids) >= 3

        # 3. Create custom Night habit
        night_id = create_habit_via_modal(
            page,
            "Night Meditation",
            description="10m breathwork",
            time_of_day="night",
            target=5,
            color="indigo",
            icon="moon",
        )
        assert night_id is not None
        expect(visible_testid(page, f"habit-card-{night_id}")).to_contain_text("Night")

        # 4. Complete every habit using click + Enter + Space
        all_ids = get_habit_card_ids(page)
        for idx, hid in enumerate(all_ids):
            tog = visible_testid(page, f"habit-toggle-{hid}")
            if idx == 0:
                tog.focus()
                page.keyboard.press("Enter")
            elif idx == 1:
                tog.focus()
                page.keyboard.press("Space")
            else:
                tog.click()
            expect(tog).to_have_attribute("aria-pressed", "true")

        # 5. Check Remaining filter -> filter-empty-state, then return to All
        visible_testid(page, "filter-remaining").click()
        expect(visible_testid(page, "filter-empty-state")).to_be_visible()
        visible_testid(page, "filter-all").click()

        # 6. Verify 100% progress ring, 1-DAY STREAK, and reload persistence
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("100%")
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b1-DAY STREAK\b", re.I))
        ring_metrics = get_svg_ring_metrics(visible_testid(page, "progress-ring-svg"))
        assert abs(ring_metrics["dashoffset"]) <= 2.5

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("100%")
        expect(visible_testid(page, f"habit-toggle-{night_id}")).to_have_attribute("aria-pressed", "true")
        errors.assert_no_errors()


@register_test(
    4,
    "J2",
    "T4-02_mobile_commuter_daily_workflow",
    "Journey 2 (Mobile 390x844): Create 3 habits via bottom sheet, filter, check in 2/3 watching linear bar, backfill yesterday in Calendar, verify 2d streak in Streaks, switch to Light & reload.",
    tags=("journey", "mobile"),
)
def t4_02_mobile_commuter_daily_workflow(ctx: RunContext) -> None:
    yesterday = date_key_offset(MIDWEEK_TODAY, -1)
    with open_app_context(ctx, viewport=MOBILE, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, errors):
        assert_no_horizontal_overflow(page)
        for tid in ("nav-today", "nav-calendar", "nav-stats", "nav-settings"):
            expect(visible_testid(page, tid)).to_have_count(1)

        # Create 3 habits via Mobile bottom-anchored modal
        h1 = create_habit_via_modal(page, "Morning Espresso Walk", time_of_day="morning", target=7, color="sky", icon="sun")
        h2 = create_habit_via_modal(page, "Podcast Notes", time_of_day="afternoon", target=5, color="teal", icon="book")
        h3 = create_habit_via_modal(page, "Evening Stretch", time_of_day="evening", target=6, color="coral", icon="heart")
        assert h1 and h2 and h3

        # Check in 2 of 3 and verify mobile linear bar (~67%) & filter counts
        visible_testid(page, f"habit-toggle-{h1}").click()
        visible_testid(page, f"habit-toggle-{h2}").click()
        page.wait_for_timeout(320)
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("67%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text(re.compile(r"2\s*/\s*3"))
        bar_ratio = get_linear_progress_ratio(visible_testid(page, "progress-linear-bar"))
        assert 0.62 <= bar_ratio <= 0.72

        visible_testid(page, "filter-remaining").click()
        assert get_habit_card_ids(page) == [h3]
        visible_testid(page, "filter-all").click()

        # Backfill yesterday for h1 via Calendar bottom nav
        click_nav(page, "calendar")
        assert_no_horizontal_overflow(page)
        visible_testid(page, f"calendar-filter-{h1}").click()
        visible_testid(page, f"calendar-day-{yesterday}").click()

        # Verify 2-day streak in Streaks
        click_nav(page, "stats")
        assert_no_horizontal_overflow(page)
        expect(visible_testid(page, "stat-best-streak")).to_contain_text(re.compile(r"\b2\b"))
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b3\b"))

        # Switch to Light via header quick toggle and confirm persistence across reload
        visible_testid(page, "theme-quick-toggle").click()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        page.reload(wait_until="domcontentloaded")
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label="mobile reloaded light bg")
        assert_no_horizontal_overflow(page)
        errors.assert_no_errors()


@register_test(
    4,
    "J3",
    "T4-03_retroactive_week_and_month_catchup",
    "Journey 3 (Desktop): Traveler catches up on missed check-ins across week-strip (current & prev week) and Calendar (Dec & Nov), verifying exact totals and streaks.",
    tags=("journey", "backfill", "calendar", "week-strip"),
)
def t4_03_retroactive_week_and_month_catchup(ctx: RunContext) -> None:
    # Thursday 2026-12-10
    with open_app_context(ctx, viewport=DESKTOP, clock_iso="2026-12-10T14:00:00Z") as (_, page, errors):
        h1 = create_habit_via_modal(page, "Language Drills", target=5)
        h2 = create_habit_via_modal(page, "Mobility Flow", target=7)
        assert h1 and h2

        # Verify future Friday Dec 11 is disabled
        expect(visible_testid(page, "week-day-2026-12-11")).to_be_disabled()

        # Backfill Dec 9 & Dec 8 via current week strip, and Dec 7 -> 3 days this week
        for d in ("2026-12-09", "2026-12-08", "2026-12-07"):
            visible_testid(page, f"week-day-{d}").click()
            visible_testid(page, f"habit-toggle-{h1}").click()
        expect(visible_testid(page, f"habit-card-{h1}")).to_contain_text(re.compile(r"3\s*/\s*5"))

        # Jump to previous week and log Dec 6 for h1 (4-day chain Dec 6..9)
        visible_testid(page, "week-prev-btn").click()
        visible_testid(page, "week-day-2026-12-06").click()
        visible_testid(page, f"habit-toggle-{h1}").click()
        expect(visible_testid(page, f"habit-card-{h1}")).to_contain_text(re.compile(r"1\s*/\s*5"))

        # Jump back to Today (Dec 10) and check in h1 (5-day streak Dec 6..10)
        visible_testid(page, "week-today-btn").click()
        visible_testid(page, f"habit-toggle-{h1}").click()
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b5-DAY STREAK\b", re.I))

        # Calendar: backfill Nov 30 via prev-month in single-habit mode + Dec 5 for h2 via All-Habits day detail
        click_nav(page, "calendar")
        visible_testid(page, f"calendar-filter-{h1}").click()
        visible_testid(page, "calendar-prev-month").click()
        visible_testid(page, "calendar-day-2026-11-30").click()

        visible_testid(page, "calendar-today-btn").click()
        visible_testid(page, "calendar-filter-all").click()
        visible_testid(page, "calendar-day-2026-12-05").click()
        visible_testid(page, f"calendar-detail-toggle-{h2}").click()

        # Verify Streaks: h1 has 6 check-ins (Nov 30 + Dec 6..10), h2 has 1 (Dec 5) -> total 7, best streak 5
        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b7\b"))
        expect(visible_testid(page, "stat-best-streak")).to_contain_text(re.compile(r"\b5\b"))
        errors.assert_no_errors()


@register_test(
    4,
    "J4",
    "T4-04_tablet_habit_lifecycle_mastery",
    "Journey 4 (Tablet 768x1024): Full lifecycle across all 4 top-nav tabs — create 3, log streak, reorder, edit preserving logs, archive, restore (collision-free), and 2-step archive delete.",
    tags=("journey", "tablet", "lifecycle"),
)
def t4_04_tablet_habit_lifecycle_mastery(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=TABLET, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, errors):
        assert_no_horizontal_overflow(page)
        for tid in ("nav-today", "nav-calendar", "nav-stats", "nav-settings"):
            expect(visible_testid(page, tid)).to_have_count(1)

        a = create_habit_via_modal(page, "Alpha", target=7)
        b = create_habit_via_modal(page, "Beta", target=5)
        g = create_habit_via_modal(page, "Gamma", target=4)
        assert a and b and g

        # Log 3 consecutive days on Beta + 1 day on Alpha
        for delta in (0, -1, -2):
            d = date_key_offset(MIDWEEK_TODAY, delta)
            visible_testid(page, f"week-day-{d}").click()
            visible_testid(page, f"habit-toggle-{b}").click()
        visible_testid(page, "week-today-btn").click()
        visible_testid(page, f"habit-toggle-{a}").click()

        # Reorder: move Gamma up twice -> [Gamma, Alpha, Beta]
        visible_testid(page, f"habit-up-{g}").click()
        visible_testid(page, f"habit-up-{g}").click()
        assert get_habit_card_ids(page) == [g, a, b]

        # Edit Beta -> Beta Pro preserving 3-day streak
        visible_testid(page, f"habit-edit-{b}").click()
        visible_testid(page, "habit-name-input").fill("Beta Pro")
        visible_testid(page, "habit-time-select").select_option("evening")
        visible_testid(page, "habit-target-6").click()
        visible_testid(page, "habit-color-teal").click()
        visible_testid(page, "habit-modal-submit").click()
        expect(visible_testid(page, f"habit-card-{b}")).to_contain_text("Beta Pro")
        expect(visible_testid(page, f"habit-card-{b}")).to_contain_text(re.compile(r"\b3d\b", re.I))

        # Archive Beta Pro, verify in Streaks, restore with unique order & intact 3d streak
        visible_testid(page, f"habit-edit-{b}").click()
        visible_testid(page, "habit-archive-btn").click()
        click_nav(page, "stats")
        visible_testid(page, f"archive-restore-{b}").click()
        stored = read_storage_data(page)
        assert stored is not None
        active_orders = [h["order"] for h in stored["habits"] if not h["archived"]]
        assert len(set(active_orders)) == len(active_orders)

        click_nav(page, "today")
        expect(visible_testid(page, f"habit-card-{b}")).to_contain_text(re.compile(r"\b3d\b", re.I))

        # Archive Alpha, verify 1st archive-delete preserves it, 2nd confirm purges it & its logs
        visible_testid(page, f"habit-edit-{a}").click()
        visible_testid(page, "habit-archive-btn").click()
        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b4\b"))
        visible_testid(page, f"archive-delete-{a}").click()
        expect(visible_testid(page, f"archive-delete-confirm-{a}")).to_be_visible()
        # Reload without confirming -> still present
        page.reload(wait_until="domcontentloaded")
        click_nav(page, "stats")
        expect(visible_testid(page, f"archive-delete-{a}")).to_be_visible()
        # Now complete 2-step delete
        visible_testid(page, f"archive-delete-{a}").click()
        visible_testid(page, f"archive-delete-confirm-{a}").click()
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b3\b"))
        assert not habit_exists_in_any_log(read_storage_data(page), a)
        errors.assert_no_errors()


@register_test(
    4,
    "J5",
    "T4-05_backup_export_malformed_defense_reset_restore",
    "Journey 5 (Desktop PST): Export local-date backup near UTC midnight, reject malformed/null/array imports, cancel overwrite, Reset All, then restore 100%.",
    tags=("journey", "backup", "timezone", "security"),
)
def t4_05_backup_export_malformed_defense_reset_restore(ctx: RunContext) -> None:
    # 2026-12-06 20:30 PST == 2026-12-07 04:30 UTC
    seed = build_seed_data(
        ctx,
        habits=[
            build_habit("h1", "Night Journal", description="3 gratitudes", icon="moon", color="indigo", target_days_per_week=6, time_of_day="night", order=0),
            build_habit("h2", "Archived Yoga", icon="leaf", color="emerald", target_days_per_week=3, time_of_day="morning", order=1, archived=True),
        ],
        logs_by_date={"2026-12-05": ["h1", "h2"], "2026-12-06": ["h1"]},
        theme="light",
        week_start="sun",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        color_scheme="light",
        timezone_id="America/Los_Angeles",
        seed_data=seed,
        extra_storage={"gogigi_notified_2026-12-06": "1"},
        clock_iso="2026-12-06T20:30:00-08:00",
    ) as (_, page, errors):
        click_nav(page, "settings")

        # 1. Export backup and assert local PST date (2026-12-06, NOT UTC 2026-12-07)
        with page.expect_download() as dl_info:
            visible_testid(page, "export-json-btn").click()
        dl = dl_info.value
        assert dl.suggested_filename == "gogigi-backup-2026-12-06.json"
        exported_bytes = Path(dl.path()).read_bytes()

        # 2. Defend against malformed JSON, logs: null, logs: []
        for idx, bad in enumerate(("{invalid", {"version": 1, "habits": [], "logs": None, "settings": {}}, {"version": 1, "habits": [], "logs": [], "settings": {}})):
            upload_json_backup(page, bad, filename=f"malformed_{idx}.json")
            expect(visible_testid(page, "import-status-message")).to_have_attribute("data-status", "error")
            expect(visible_testid(page, "import-confirm-btn")).to_have_count(0)

        # 3. Test overwrite cancel guard
        dummy = build_seed_data(ctx, habits=[build_habit("tmp", "Should Not Replace", order=0)])
        upload_json_backup(page, dummy, filename="dummy.json")
        expect(visible_testid(page, "import-cancel-btn")).to_be_visible()
        visible_testid(page, "import-cancel-btn").click()
        assert len((read_storage_data(page) or {})["habits"]) == 2

        # 4. Execute 2-step Reset All
        visible_testid(page, "reset-all-btn").click()
        visible_testid(page, "reset-all-confirm-btn").click()
        assert page.evaluate("() => Object.keys(localStorage).filter((k) => k.startsWith('gogigi_notified_'))") == []

        # 5. Re-import valid exported backup & verify 100% restoration after reload
        upload_json_backup(page, exported_bytes, filename="restore.json")
        if visible_testid(page, "import-confirm-btn").count() > 0:
            visible_testid(page, "import-confirm-btn").click()
        expect(visible_testid(page, "import-status-message")).to_have_attribute("data-status", "success")

        page.reload(wait_until="domcontentloaded")
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        click_nav(page, "today")
        expect(visible_testid(page, "habit-card-h1")).to_contain_text("Night Journal")
        expect(visible_testid(page, "habit-card-h1")).to_contain_text("Night")
        click_nav(page, "stats")
        expect(visible_testid(page, "archived-habits-section")).to_contain_text("Archived Yoga")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b3\b"))
        assert week_start_matches((read_storage_data(page) or {}).get("settings"), "sun")
        errors.assert_no_errors()


@register_test(
    4,
    "J6",
    "T4-06_midnight_reminder_denied_permission_and_rollover",
    "Journey 6 (Desktop): Night owl enables 00:05 reminder under denied Notification permission, crosses midnight twice verifying exact trigger, dismiss, rollover reset, and auto-clear.",
    tags=("journey", "reminders", "midnight"),
)
def t4_06_midnight_reminder_denied_permission_and_rollover(ctx: RunContext) -> None:
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        clock_iso="2026-12-06T23:58:00Z",
        notif_permission="denied",
    ) as (_, page, errors):
        h1 = create_habit_via_modal(page, "Late Reading", time_of_day="night")
        h2 = create_habit_via_modal(page, "Hydration Final", time_of_day="night")
        assert h1 and h2

        click_nav(page, "settings")
        set_switch_checked(visible_testid(page, "reminder-toggle"), True)
        visible_testid(page, "reminder-time-input").fill("00:05")
        expect(visible_testid(page, "reminder-permission-warning")).to_be_visible()

        click_nav(page, "today")
        # Advance 6 mins -> 2026-12-07 00:04:00Z (1 min BEFORE 00:05) -> banner hidden
        page.clock.run_for(6 * 60 * 1000)
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)

        # Advance 2 mins -> 2026-12-07 00:06:00Z (1 min PAST 00:05) -> banner appears (no 09:05 coercion!)
        page.clock.run_for(2 * 60 * 1000)
        expect(visible_testid(page, "reminder-banner")).to_be_visible()

        # Dismiss banner -> stays hidden today
        visible_testid(page, "reminder-banner-dismiss").click()
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)

        # Fast-forward 24 hours across next midnight -> 2026-12-08 00:06:00Z + 1 tick -> banner re-appears!
        page.clock.fast_forward(24 * 60 * 60 * 1000)
        page.clock.run_for(65_000)
        expect(visible_testid(page, "reminder-banner")).to_be_visible()

        # Complete both habits -> banner auto-clears
        visible_testid(page, f"habit-toggle-{h1}").click()
        visible_testid(page, f"habit-toggle-{h2}").click()
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)
        errors.assert_no_errors()


@register_test(
    4,
    "J7",
    "T4-07_legacy_upgrade_and_offline_airplane_mode",
    "Journey 7 (Desktop): Returning user upgrades legacy v1 storage (light theme, no timeOfDay), switches offline, creates/toggles/flips theme/navigates/exports offline, then reconnects.",
    tags=("journey", "legacy", "offline", "pwa"),
)
def t4_07_legacy_upgrade_and_offline_airplane_mode(ctx: RunContext) -> None:
    d2 = date_range_ending(MIDWEEK_TODAY, 2)
    legacy = build_seed_data(
        ctx,
        habits=[build_habit("leg1", "Morning Walk", include_time_of_day=False, order=0)],
        logs_by_date={d: ["leg1"] for d in d2},
        theme="light",
    )
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        color_scheme="dark",
        seed_data=legacy,
        clock_iso=MIDWEEK_CLOCK_ISO,
        allow_offline_network_errors=True,
    ) as (context, page, errors):
        # 1. Verify legacy light theme & All Day preserved
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        expect(visible_testid(page, "habit-card-leg1")).to_contain_text("All Day")
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\b2-DAY STREAK\b", re.I))

        # 2. Ensure SW controlling, then enter offline airplane mode
        assert ensure_sw_controlling(page)
        context.set_offline(True)

        # 3. Full offline workflow: create, toggle, flip to Dark, traverse all views, export JSON offline
        off_id = create_habit_via_modal(page, "Airplane Reading", time_of_day="afternoon", target=5)
        assert off_id is not None
        visible_testid(page, f"habit-toggle-{off_id}").click()
        visible_testid(page, "theme-quick-toggle").click()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True

        for tab, tid in (("calendar", "calendar-view"), ("stats", "stats-view"), ("settings", "settings-view")):
            click_nav(page, tab)
            expect(visible_testid(page, tid)).to_be_visible()

        with page.expect_download() as dl_info:
            visible_testid(page, "export-json-btn").click()
        assert dl_info.value.suggested_filename == f"gogigi-backup-{MIDWEEK_TODAY}.json"

        # 4. Reconnect online, reload, verify full persistence
        context.set_offline(False)
        page.reload(wait_until="domcontentloaded")
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        click_nav(page, "today")
        expect(visible_testid(page, f"habit-card-{off_id}")).to_contain_text("Airplane Reading")
        expect(visible_testid(page, f"habit-toggle-{off_id}")).to_have_attribute("aria-pressed", "true")
        assert not errors.page_errors


@register_test(
    4,
    "J8",
    "T4-08_keyboard_only_accessibility_power_user",
    "Journey 8 (Desktop): Keyboard-first user loads starters, sets Sunday week start, tests Escape discard, creates escaped special-char habit, toggles via Space/Enter, reorders via focus-within keyboard, and edits.",
    tags=("journey", "keyboard", "a11y"),
)
def t4_08_keyboard_only_accessibility_power_user(ctx: RunContext) -> None:
    special_name = "Read <C++> & 'Rust'"
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, errors):
        visible_testid(page, "load-starters-btn").click()
        click_nav(page, "settings")
        visible_testid(page, "week-start-sun").click()
        click_nav(page, "today")

        # Keyboard-activate New Habit CTA, type draft, press Escape to discard
        cta = visible_testid(page, "new-habit-btn")
        cta.focus()
        page.keyboard.press("Enter")
        expect(visible_testid(page, "habit-modal")).to_be_visible()
        expect(visible_testid(page, "habit-name-input")).to_be_focused()
        page.keyboard.type("Discard Me")
        page.keyboard.press("Escape")
        expect(visible_testid(page, "habit-modal")).to_have_count(0)

        # Reopen and create habit with special HTML characters
        before_ids = set(get_habit_card_ids(page))
        cta.focus()
        page.keyboard.press("Enter")
        page.keyboard.type(special_name)
        visible_testid(page, "habit-modal-submit").focus()
        page.keyboard.press("Enter")
        expect(visible_testid(page, "habit-modal")).to_have_count(0)

        after_ids = get_habit_card_ids(page)
        new_id = next(hid for hid in after_ids if hid not in before_ids)
        expect(visible_testid(page, f"habit-card-{new_id}")).to_contain_text(special_name)

        # Toggle via Enter then Space
        tog = visible_testid(page, f"habit-toggle-{new_id}")
        tog.focus()
        page.keyboard.press("Enter")
        expect(tog).to_have_attribute("aria-pressed", "true")
        page.keyboard.press("Space")
        expect(tog).to_have_attribute("aria-pressed", "false")
        page.keyboard.press("Space")
        expect(tog).to_have_attribute("aria-pressed", "true")

        # Keyboard-focus Up reorder control (focus-within) without mouse hover & press Enter
        page.mouse.move(0, 0)
        up_btn = visible_testid(page, f"habit-up-{new_id}")
        up_btn.focus()
        page.keyboard.press("Enter")
        reordered_ids = get_habit_card_ids(page)
        assert reordered_ids.index(new_id) == len(reordered_ids) - 2

        # Open Edit via keyboard, update description, save, reload, confirm persistence
        edit_btn = visible_testid(page, f"habit-edit-{new_id}")
        edit_btn.focus()
        page.keyboard.press("Enter")
        expect(visible_testid(page, "habit-modal")).to_be_visible()
        visible_testid(page, "habit-desc-input").fill("Keyboard edited note")
        visible_testid(page, "habit-modal-submit").click()

        page.reload(wait_until="domcontentloaded")
        assert get_habit_card_ids(page) == reordered_ids
        expect(visible_testid(page, f"habit-card-{new_id}")).to_contain_text(special_name)
        expect(visible_testid(page, f"habit-card-{new_id}")).to_contain_text("Keyboard edited note")
        assert week_start_matches((read_storage_data(page) or {}).get("settings"), "sun")
        errors.assert_no_errors()


@register_test(
    4,
    "J9",
    "T4-09_multi_viewport_continuity_and_visual_contract",
    "Journey 9 (390 -> 768 -> 1280, Dark & Light): Single session steps across all 3 breakpoints & both themes verifying shell, progress, modal morphing, zero shadows/blur, and data continuity.",
    tags=("journey", "responsive", "visual-audit"),
)
def t4_09_multi_viewport_continuity_and_visual_contract(ctx: RunContext) -> None:
    habits = [
        build_habit(f"h{i}", f"Core Habit {i}", order=i - 1, archived=False)
        for i in range(1, 7)
    ] + [build_habit("arch1", "Archived Item", order=6, archived=True)]
    seed = build_seed_data(
        ctx,
        habits=habits,
        logs_by_date={MIDWEEK_TODAY: ["h1", "h2", "h3", "h4"]},
        theme="dark",
    )
    with open_app_context(ctx, viewport=MOBILE, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, errors):
        # 1. Mobile Dark (390x844): linear progress bar, 67%, bottom modal sheet, zero overflow/shadows
        assert_no_horizontal_overflow(page)
        assert_zero_shadows_and_blur(page)
        expect(visible_testid(page, "progress-linear-bar")).to_be_visible()
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("67%")
        visible_testid(page, "new-habit-btn").click()
        _, m_card = get_modal_parts(page)
        assert (m_card.bounding_box() or {})["y"] + (m_card.bounding_box() or {})["height"] >= 780
        assert_zero_shadows_and_blur(page)
        visible_testid(page, "habit-modal-close").click()

        # 2. Tablet Dark (768x1024): 4-tab top bar incl. Settings, SVG ring, 67%
        page.set_viewport_size(TABLET)
        assert_no_horizontal_overflow(page)
        assert_zero_shadows_and_blur(page)
        expect(visible_testid(page, "nav-settings")).to_have_count(1)
        assert (visible_testid(page, "nav-settings").bounding_box() or {})["y"] < 110
        expect(visible_testid(page, "progress-ring-svg")).to_be_visible()
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("67%")

        # 3. Desktop Dark (1280x1024): 240px left rail, centered modal, toggle h5 -> 83%
        page.set_viewport_size(DESKTOP)
        assert_no_horizontal_overflow(page)
        assert_zero_shadows_and_blur(page)
        aside_box = visible_testid(page, "nav-today").locator("xpath=ancestor::aside[1]").first.bounding_box()
        assert aside_box is not None and 232 <= aside_box["width"] <= 248
        visible_testid(page, "new-habit-btn").click()
        _, d_card = get_modal_parts(page)
        d_box = d_card.bounding_box()
        assert d_box is not None and d_box["width"] <= 465
        visible_testid(page, "habit-modal-close").click()

        visible_testid(page, "habit-toggle-h5").click()
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("83%")

        # 4. Flip to Arctic Cobalt Light and step back Desktop -> Tablet -> Mobile verifying zero shadows/overflow & 83% continuity
        visible_testid(page, "theme-quick-toggle").click()
        assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label="desktop light bg")
        for vp in (DESKTOP, TABLET, MOBILE):
            page.set_viewport_size(vp)
            assert_no_horizontal_overflow(page)
            assert_zero_shadows_and_blur(page)
            expect(visible_testid(page, "daily-progress-percent")).to_contain_text("83%")

        errors.assert_no_errors()
