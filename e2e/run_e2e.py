#!/usr/bin/env python3
"""Playwright E2E test suite & visual screenshot capturer for GOGIGI Cyber Cobalt PWA."""

from __future__ import annotations

import argparse
import atexit
import collections
import json
import os
import re
import signal
import socket
import subprocess
import sys
import tempfile
import threading
import time
import traceback
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Callable

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from playwright.sync_api import Browser, sync_playwright, expect  # noqa: E402

from e2e.helpers import (  # noqa: E402
    DARK_TOKENS,
    DESKTOP,
    LIGHT_TOKENS,
    MIDWEEK_CLOCK_ISO,
    MIDWEEK_TODAY,
    MOBILE,
    RunContext,
    TABLET,
    assert_color_matches,
    assert_no_horizontal_overflow,
    assert_typography,
    assert_zero_shadows_and_blur,
    build_habit,
    build_seed_data,
    click_nav,
    date_range_ending,
    ensure_sw_controlling,
    get_effective_bg_rgba,
    get_habit_card_ids,
    get_svg_ring_metrics,
    get_workspace_bg_rgba,
    install_clock,
    open_app_context,
    read_storage_data,
    seed_local_storage,
    visible_testid,
)


def _allocate_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        return int(sock.getsockname()[1])


class PreviewServer:
    """Manages `npx --no-install vite preview` on a dynamically allocated localhost port."""

    def __init__(self, repo_root: Path = REPO_ROOT, startup_timeout_s: float = 15.0) -> None:
        self.repo_root = repo_root
        self.startup_timeout_s = startup_timeout_s
        self.proc: subprocess.Popen[str] | None = None
        self.port: int | None = None
        self.base_url: str = ""
        self._logs: collections.deque[str] = collections.deque(maxlen=120)
        self._drain_thread: threading.Thread | None = None
        self._stopped = False

    def _drain_stdout(self, proc: subprocess.Popen[str]) -> None:
        if proc.stdout is None:
            return
        try:
            for line in proc.stdout:
                self._logs.append(line.rstrip("\n"))
        except Exception:
            pass

    def start(self) -> str:
        dist_index = self.repo_root / "dist" / "index.html"
        if not dist_index.is_file():
            raise RuntimeError(
                f"Built production bundle not found at {dist_index}. "
                "Run `npm run build` first or pass --base-url URL."
            )

        last_error = ""
        for _ in range(3):
            port = _allocate_free_port()
            cmd = [
                "npx",
                "--no-install",
                "vite",
                "preview",
                "--host",
                "127.0.0.1",
                "--port",
                str(port),
                "--strictPort",
                "--clearScreen",
                "false",
            ]
            self._logs.clear()
            self._stopped = False
            proc = subprocess.Popen(
                cmd,
                cwd=str(self.repo_root),
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                start_new_session=True,
            )
            self.proc = proc
            self.port = port
            self.base_url = f"http://127.0.0.1:{port}"
            self._drain_thread = threading.Thread(
                target=self._drain_stdout, args=(proc,), daemon=True
            )
            self._drain_thread.start()
            atexit.register(self.stop)

            deadline = time.monotonic() + self.startup_timeout_s
            while time.monotonic() < deadline:
                if proc.poll() is not None:
                    last_error = f"vite preview exited early ({proc.returncode}): " + "\n".join(self._logs)
                    break
                try:
                    with urllib.request.urlopen(self.base_url, timeout=1.0) as resp:
                        if 200 <= resp.status < 400:
                            return self.base_url
                except (urllib.error.URLError, TimeoutError, OSError):
                    time.sleep(0.15)
            else:
                last_error = f"Timed out waiting for {self.base_url}"
            self.stop()

        raise RuntimeError(f"Unable to start vite preview: {last_error}")

    def stop(self) -> None:
        if self._stopped or self.proc is None:
            return
        self._stopped = True
        proc = self.proc
        self.proc = None
        try:
            if proc.poll() is None:
                try:
                    pgid = os.getpgid(proc.pid)
                    os.killpg(pgid, signal.SIGTERM)
                except OSError:
                    proc.terminate()
                try:
                    proc.wait(timeout=3.0)
                except subprocess.TimeoutExpired:
                    try:
                        os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
                    except OSError:
                        proc.kill()
                    proc.wait(timeout=2.0)
        except Exception:
            pass

    def __enter__(self) -> str:
        return self.start()

    def __exit__(self, *_: Any) -> None:
        self.stop()


# ===========================================================================
# Stitch Cyber Cobalt E2E Tests
# ===========================================================================


def test_fresh_install_stitch_showcase_and_tokens(ctx: RunContext) -> None:
    """Verify fresh install boots in Cyber Cobalt Dark with 6 Stitch habits, 4 nav tabs, zero shadows/overflow."""
    showcase_clock = "2026-12-06T12:00:00Z"
    for vp_name, vp, h1_px in (("desktop", DESKTOP, 48.0), ("tablet", TABLET, 36.0), ("mobile", MOBILE, 32.0)):
        with open_app_context(ctx, viewport=vp, clock_iso=showcase_clock) as (_, page, _):
            assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
            assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label=f"{vp_name} bg")
            assert_no_horizontal_overflow(page)
            assert_zero_shadows_and_blur(page)

            # Exact Stitch 4 navigation tabs: Today | Streaks | Routines | Settings
            for tid, label in (
                ("nav-today", "Today"),
                ("nav-streaks", "Streaks"),
                ("nav-routines", "Routines"),
                ("nav-settings", "Settings"),
            ):
                btn = visible_testid(page, tid)
                expect(btn).to_have_count(1)
                expect(btn).to_contain_text(label)

            expect(visible_testid(page, "nav-today")).to_have_attribute("aria-current", "page")

            # Populated 7-habit showcase on fresh open (including Meditation + Reading 3D cards)
            assert len(get_habit_card_ids(page)) == 7
            expect(visible_testid(page, "filter-all")).to_contain_text("All (7)")
            expect(visible_testid(page, "filter-remaining")).to_contain_text("Remaining (3)")
            expect(visible_testid(page, "filter-completed")).to_contain_text("Completed (4)")
            expect(visible_testid(page, "daily-progress-ratio")).to_contain_text("4 / 7")
            expect(visible_testid(page, "daily-progress-percent")).to_contain_text("57%")

            med_card = visible_testid(page, "habit-card-stitch-7")
            expect(med_card).to_contain_text("Meditation")
            expect(med_card).to_contain_text("Check in")
            expect(med_card.locator('[data-habit-icon="meditation"]')).to_be_visible()

            book_card = visible_testid(page, "habit-card-stitch-2")
            expect(book_card).to_contain_text("Read 25 Pages")
            expect(book_card).to_contain_text("Done")
            expect(book_card.locator('[data-habit-icon="book"]')).to_be_visible()

            # Responsive H1 Barlow Condensed scale
            h1 = page.locator("h1:visible").first
            assert_typography(h1, font_family="Barlow Condensed", font_size_px=h1_px, font_weight=700, label=f"{vp_name} H1")


def test_legacy_v1_migration_upgrades_to_cyber_cobalt_dark(ctx: RunContext) -> None:
    """Verify legacy v1 localStorage (theme: 'system' on light OS) upgrades cleanly to Cyber Cobalt Dark."""
    empty_v1 = {
        "version": 1,
        "habits": [],
        "logs": {},
        "settings": {"theme": "system", "weekStartsOn": 1, "reminderEnabled": False, "reminderTime": "09:00"},
    }
    with open_app_context(ctx, viewport=DESKTOP, color_scheme="light", seed_data=empty_v1, clock_iso="2026-12-06T12:00:00Z") as (_, page, _):
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="upgraded dark surface")
        assert len(get_habit_card_ids(page)) == 7

    user_v1 = {
        "version": 1,
        "habits": [build_habit("u1", "Legacy Custom Habit", order=0, include_time_of_day=False)],
        "logs": {"2026-12-06": {"u1": True}},
        "settings": {"theme": "system", "weekStartsOn": 1, "reminderEnabled": False, "reminderTime": "09:00"},
    }
    with open_app_context(ctx, viewport=DESKTOP, color_scheme="light", seed_data=user_v1, clock_iso="2026-12-06T12:00:00Z") as (_, page, _):
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        expect(visible_testid(page, "habit-card-u1")).to_contain_text("Legacy Custom Habit")
        expect(visible_testid(page, "habit-card-u1")).to_have_attribute("aria-pressed", "true")


def test_today_checkin_filter_chips_and_progress_sync(ctx: RunContext) -> None:
    """Verify full-card check/uncheck updates aria-pressed, filter counts, SVG ring, mascot backflip, and Mobile bar."""
    with open_app_context(ctx, viewport=DESKTOP, clock_iso="2026-12-06T12:00:00Z") as (_, page, _):
        card5 = visible_testid(page, "habit-card-stitch-5")
        expect(card5).to_have_attribute("aria-pressed", "false")
        expect(card5).to_contain_text("Check in")

        ring_before = get_svg_ring_metrics(visible_testid(page, "progress-ring-svg"))
        card5.click()
        expect(card5).to_have_attribute("aria-pressed", "true")
        expect(card5).to_contain_text("Done")

        # Articulated mascot backflip SVG appears on check-in, advances through motion phases, and auto-cleans
        mascot = page.get_by_test_id("mascot-celebration")
        expect(mascot).to_be_visible()
        mascot_svg = page.get_by_test_id("mascot-rabbit-svg")
        expect(mascot_svg).to_be_visible()
        phases_seen: list[str] = []
        for _ in range(10):
            if mascot_svg.count() == 0:
                break
            phase = mascot_svg.get_attribute("data-phase")
            if phase and phase not in phases_seen:
                phases_seen.append(phase)
            page.wait_for_timeout(75)
        assert len(phases_seen) >= 2, f"Expected multi-phase articulated motion, observed {phases_seen}"
        assert_zero_shadows_and_blur(page)
        expect(mascot).to_have_count(0, timeout=2_800)

        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text("5 / 7")
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("71%")
        ring_after = get_svg_ring_metrics(visible_testid(page, "progress-ring-svg"))
        assert ring_after["dashoffset"] < ring_before["dashoffset"]

        # Filter chips
        visible_testid(page, "filter-remaining").click()
        assert get_habit_card_ids(page) == ["stitch-6", "stitch-7"]
        visible_testid(page, "filter-completed").click()
        assert len(get_habit_card_ids(page)) == 5
        visible_testid(page, "filter-all").click()
        assert len(get_habit_card_ids(page)) == 7

        # Uncheck restores and does NOT trigger mascot celebration
        card5.click()
        expect(card5).to_have_attribute("aria-pressed", "false")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text("4 / 7")
        page.wait_for_timeout(120)
        expect(page.get_by_test_id("mascot-celebration")).to_have_count(0)

    # Mobile linear bar sync
    with open_app_context(ctx, viewport=MOBILE, clock_iso="2026-12-06T12:00:00Z") as (_, page, _):
        visible_testid(page, "habit-card-stitch-5").click()
        visible_testid(page, "habit-card-stitch-6").click()
        visible_testid(page, "habit-card-stitch-7").click()
        expect(visible_testid(page, "daily-progress-percent")).to_contain_text("100%")
        expect(visible_testid(page, "daily-progress-ratio")).to_contain_text("7 / 7")
        assert_no_horizontal_overflow(page)


def test_week_strip_past_day_backfill_and_return_to_today(ctx: RunContext) -> None:
    """Verify week strip past-day backfill and previous/next week navigation buttons."""
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "week-next-btn")).to_be_disabled()
        past_day = "2026-12-07"
        visible_testid(page, f"week-day-{past_day}").click()
        expect(visible_testid(page, "past-date-banner")).to_be_visible()
        expect(visible_testid(page, f"week-day-{past_day}")).to_have_attribute("aria-pressed", "true")

        # Future day in current week is disabled
        expect(visible_testid(page, "week-day-2026-12-11")).to_be_disabled()

        # Toggle stitch-5 on 2026-12-07 and verify persistence
        card5 = visible_testid(page, "habit-card-stitch-5")
        prev_pressed = card5.get_attribute("aria-pressed")
        card5.click()
        new_pressed = "false" if prev_pressed == "true" else "true"
        expect(card5).to_have_attribute("aria-pressed", new_pressed)

        visible_testid(page, "week-today-btn").click()
        expect(visible_testid(page, "past-date-banner")).to_have_count(0)

        # Previous/next week navigation buttons step back 7 days and return cleanly to Today
        visible_testid(page, "week-prev-btn").click()
        expect(visible_testid(page, "past-date-banner")).to_contain_text("DEC 2")
        expect(visible_testid(page, "week-next-btn")).to_be_enabled()
        visible_testid(page, "week-next-btn").click()
        expect(visible_testid(page, "past-date-banner")).to_have_count(0)
        expect(visible_testid(page, "week-next-btn")).to_be_disabled()


def test_manage_mode_reorder_edit_archive_and_2step_delete(ctx: RunContext) -> None:
    """Verify Manage mode reveals Up/Down/Edit, reorders across reloads, edits, archives, and 2-step deletes."""
    habits = [
        build_habit("h1", "Alpha", time_of_day="morning", order=0),
        build_habit("h2", "Beta", time_of_day="evening", order=1),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "toggle-manage-habits").click()
        expect(visible_testid(page, "habit-up-h1")).to_be_disabled()
        expect(visible_testid(page, "habit-down-h2")).to_be_disabled()

        visible_testid(page, "habit-down-h1").click()
        assert get_habit_card_ids(page) == ["h2", "h1"]

        page.reload(wait_until="domcontentloaded")
        assert get_habit_card_ids(page) == ["h2", "h1"]

        # Edit h2
        visible_testid(page, "toggle-manage-habits").click()
        visible_testid(page, "habit-edit-h2").click()
        visible_testid(page, "habit-name-input").fill("Beta Edited")
        visible_testid(page, "habit-modal-submit").click()
        expect(visible_testid(page, "habit-card-h2")).to_contain_text("Beta Edited")

        # Archive h1
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-archive-btn").click()
        assert get_habit_card_ids(page) == ["h2"]

        # Streaks view -> Archived section -> 2-step delete h1 purges logs
        click_nav(page, "streaks")
        expect(visible_testid(page, "archived-habits-section")).to_contain_text("Alpha")
        visible_testid(page, "archive-delete-h1").click()
        expect(visible_testid(page, "archive-delete-confirm-h1")).to_be_visible()
        visible_testid(page, "archive-delete-confirm-h1").click()
        expect(visible_testid(page, "archived-habits-section")).to_have_count(0)
        stored = read_storage_data(page)
        assert stored is not None and MIDWEEK_TODAY not in stored["logs"]


def test_new_daily_habit_modal_create_escape_and_backdrop(ctx: RunContext) -> None:
    """Verify New Daily Habit modal Escape/backdrop close, Night time option, and 0d starting streak."""
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "new-habit-btn").click()
        modal = visible_testid(page, "habit-modal")
        expect(modal).to_be_visible()
        expect(visible_testid(page, "habit-name-input")).to_be_focused()
        assert_zero_shadows_and_blur(page)

        page.keyboard.press("Escape")
        expect(modal).to_have_count(0)

        # Verify 25 3D depictions picker + live auto-inference on name typing
        visible_testid(page, "new-habit-btn").click()
        expect(modal.locator('[data-testid^="habit-icon-"]')).to_have_count(25)
        visible_testid(page, "habit-name-input").fill("Guided Meditation")
        expect(visible_testid(page, "habit-icon-meditation")).to_have_attribute("aria-pressed", "true")
        preview = visible_testid(page, "habit-modal-card-preview")
        expect(preview).to_contain_text("Guided Meditation")
        expect(preview.locator('[data-habit-icon="meditation"]')).to_be_visible()

        # Create a Night habit with optional note and 5d weekly target
        visible_testid(page, "habit-name-input").fill("Evening Stretch & <Journal>")
        visible_testid(page, "habit-desc-input").fill("Right after dinner")
        visible_testid(page, "habit-time-select").select_option("night")
        visible_testid(page, "habit-target-5").click()
        visible_testid(page, "habit-modal-submit").click()
        expect(modal).to_have_count(0)

        ids = get_habit_card_ids(page)
        assert len(ids) == 8
        new_id = ids[-1]
        new_card = visible_testid(page, f"habit-card-{new_id}")
        expect(new_card).to_contain_text("Evening Stretch & <Journal>")
        expect(new_card).to_contain_text("Night")
        expect(new_card).to_contain_text("0d streak")
        expect(new_card).to_contain_text("Right after dinner")
        stored = read_storage_data(page)
        assert stored is not None
        created = next(h for h in stored["habits"] if h["id"] == new_id)
        assert created["description"] == "Right after dinner"
        assert created["icon"] in ("yoga", "journal")
        expect(new_card.locator(f'[data-habit-icon="{created["icon"]}"]')).to_be_visible()


def test_streaks_kpis_monthly_calendar_and_past_day_inspector(ctx: RunContext) -> None:
    """Verify Streaks tab KPIs, monthly calendar navigation/cap, legend, single-habit filter, and past-day toggling."""
    days = date_range_ending(MIDWEEK_TODAY, 4)
    habits = [build_habit("h1", "Read", order=0), build_habit("h2", "Walk", order=1)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={d: ["h1"] for d in days})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "streaks")
        expect(visible_testid(page, "stats-view")).to_be_visible()
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b4\b"))
        expect(visible_testid(page, "stat-best-streak")).to_contain_text("4 days")
        expect(visible_testid(page, "calendar-legend")).to_be_visible()

        # Future dates disabled, past date inspector toggles h2 on 2026-12-08
        expect(visible_testid(page, "calendar-day-2026-12-10")).to_be_disabled()
        visible_testid(page, "calendar-day-2026-12-08").click()
        visible_testid(page, "calendar-detail-toggle-h2").click()
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b5\b"))

        # Single-habit filter toggles directly on calendar grid
        visible_testid(page, "calendar-filter-h2").click()
        visible_testid(page, "calendar-day-2026-12-07").click()
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b6\b"))

        # Next month capped on current month; prev -> next returns to December 2026
        expect(visible_testid(page, "calendar-next-month")).to_be_disabled()
        visible_testid(page, "calendar-prev-month").click()
        expect(visible_testid(page, "calendar-month-label")).to_contain_text("November 2026")
        expect(visible_testid(page, "calendar-next-month")).to_be_enabled()
        visible_testid(page, "calendar-next-month").click()
        expect(visible_testid(page, "calendar-month-label")).to_contain_text("December 2026")
        expect(visible_testid(page, "calendar-next-month")).to_be_disabled()
        visible_testid(page, "calendar-prev-month").click()
        visible_testid(page, "calendar-today-btn").click()
        expect(visible_testid(page, "calendar-month-label")).to_contain_text("December 2026")

    # Mobile Streaks KPI single-line layout without horizontal overflow
    with open_app_context(ctx, viewport=MOBILE, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "streaks")
        expect(visible_testid(page, "stat-best-streak")).to_contain_text("4 days")
        assert_no_horizontal_overflow(page)


def test_routines_grouping_toggle_reorder_and_add_in_window(ctx: RunContext) -> None:
    """Verify Routines tab groups habits by time of day and supports toggle, scoped Manage reorder, and + Add."""
    with open_app_context(ctx, viewport=DESKTOP, clock_iso="2026-12-06T12:00:00Z") as (_, page, _):
        click_nav(page, "routines")
        expect(visible_testid(page, "routines-view")).to_be_visible()
        expect(visible_testid(page, "routine-group-morning")).to_contain_text("2 / 3 DONE")
        expect(visible_testid(page, "routine-group-evening")).to_contain_text("0 / 1 DONE")
        assert page.locator('[data-testid="routine-up-stitch-1"]').count() == 0

        # Toggle evening habit directly inside Routines
        visible_testid(page, "routine-toggle-stitch-5").click()
        expect(visible_testid(page, "routine-group-evening")).to_contain_text("1 / 1 DONE")

        # Manage mode unlocks scoped within-group Up/Down buttons
        visible_testid(page, "toggle-manage-routines").click()
        expect(visible_testid(page, "routine-up-stitch-1")).to_be_disabled()
        expect(visible_testid(page, "routine-down-stitch-7")).to_be_disabled()
        visible_testid(page, "routine-down-stitch-1").click()
        expect(visible_testid(page, "routine-up-stitch-1")).to_be_enabled()
        page.reload(wait_until="domcontentloaded")
        click_nav(page, "routines")
        morning_buttons = visible_testid(page, "routine-group-morning").locator('[data-testid^="routine-toggle-"]')
        assert [morning_buttons.nth(i).get_attribute("data-testid") for i in range(3)] == [
            "routine-toggle-stitch-2",
            "routine-toggle-stitch-1",
            "routine-toggle-stitch-7",
        ]

        # Add in Night window defaults timeOfDay select to night
        visible_testid(page, "routine-add-night").click()
        expect(visible_testid(page, "habit-time-select")).to_have_value("night")
        visible_testid(page, "habit-name-input").fill("Night Breathwork")
        visible_testid(page, "habit-modal-submit").click()
        expect(visible_testid(page, "routine-group-night")).to_contain_text("Night Breathwork")


def test_settings_profile_theme_week_start_reminders_json_and_reset(ctx: RunContext) -> None:
    """Verify Settings profile name trim, Dark/Light theme, reminders (00:xx), JSON export/import, and 2-step Reset."""
    with open_app_context(ctx, viewport=DESKTOP, clock_iso="2026-12-09T00:10:00Z") as (_, page, _):
        click_nav(page, "settings")

        # Update display name -> blur trims whitespace -> live sidebar footer update
        name_input = visible_testid(page, "profile-name-input")
        name_input.fill("  Alex Rivera  ")
        name_input.blur()
        expect(name_input).to_have_value("Alex Rivera")
        aside = visible_testid(page, "nav-today").locator("xpath=ancestor::aside[1]")
        expect(aside).to_contain_text("Alex Rivera")
        expect(aside).to_contain_text("AR")

        # Switch to Arctic Cobalt Light and verify WCAG contrast + zero shadows
        visible_testid(page, "theme-option-light").click()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label="light bg")
        assert_color_matches(get_effective_bg_rgba(visible_testid(page, "new-habit-btn")), LIGHT_TOKENS["primary-container"], label="light CTA")
        assert_zero_shadows_and_blur(page)
        visible_testid(page, "theme-option-dark").click()

        # Midnight 00:05 reminder triggers banner at 00:10
        visible_testid(page, "reminder-toggle").click()
        visible_testid(page, "reminder-time-input").fill("00:05")
        expect(visible_testid(page, "reminder-banner")).to_be_visible()
        visible_testid(page, "reminder-banner-dismiss").click()
        expect(visible_testid(page, "reminder-banner")).to_have_count(0)

        # JSON export filename uses local date
        with page.expect_download() as dl_info:
            visible_testid(page, "export-json-btn").click()
        dl = dl_info.value
        assert dl.suggested_filename == "gogigi-backup-2026-12-09.json"

        # Malformed JSON import rejected with error status
        with tempfile.TemporaryDirectory() as td:
            bad_path = Path(td) / "bad.json"
            bad_path.write_text('{"habits": [], "logs": null}', encoding="utf-8")
            page.locator('[data-testid="import-json-input"]').set_input_files(str(bad_path))
            status = visible_testid(page, "import-status-message")
            expect(status).to_have_attribute("data-status", "error")

            # Valid JSON import triggers confirmation when habits exist
            good_path = Path(td) / "good.json"
            good_path.write_text(
                json.dumps(
                    {
                        "version": 2,
                        "habits": [build_habit("imp1", "Imported Focus", order=0)],
                        "logs": {},
                        "settings": {"theme": "dark", "weekStartsOn": 0, "reminderEnabled": False, "reminderTime": "09:00"},
                    }
                ),
                encoding="utf-8",
            )
            page.locator('[data-testid="import-json-input"]').set_input_files(str(good_path))
            visible_testid(page, "import-confirm-btn").click()
            expect(visible_testid(page, "import-status-message")).to_have_attribute("data-status", "success")

        # 2-step Reset All Data preserves 8/4 layout with Today empty state
        visible_testid(page, "reset-all-btn").click()
        visible_testid(page, "reset-all-confirm-btn").click()
        click_nav(page, "today")
        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        expect(visible_testid(page, "progress-ring-svg")).to_be_visible()

        # Reload after Reset stays cleanly empty
        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        visible_testid(page, "load-starters-btn").click()
        assert len(get_habit_card_ids(page)) == 7


def test_offline_pwa_service_worker_reload_and_crud(ctx: RunContext) -> None:
    """Verify Workbox Service Worker activates and serves the full interactive app offline."""
    with open_app_context(
        ctx, viewport=DESKTOP, clock_iso="2026-12-06T12:00:00Z", allow_offline_network_errors=True
    ) as (context, page, _):
        assert ensure_sw_controlling(page), "Service Worker did not activate and control page"
        context.set_offline(True)
        page.reload(wait_until="domcontentloaded")
        assert len(get_habit_card_ids(page)) == 7
        visible_testid(page, "habit-card-stitch-5").click()
        expect(visible_testid(page, "habit-card-stitch-5")).to_have_attribute("aria-pressed", "true")
        assert read_storage_data(page)["logs"]["2026-12-06"]["stitch-5"] is True


TESTS: list[tuple[str, Callable[[RunContext], None]]] = [
    ("01_fresh_install_stitch_showcase_and_tokens", test_fresh_install_stitch_showcase_and_tokens),
    ("02_legacy_v1_migration_upgrades_to_cyber_cobalt_dark", test_legacy_v1_migration_upgrades_to_cyber_cobalt_dark),
    ("03_today_checkin_filter_chips_and_progress_sync", test_today_checkin_filter_chips_and_progress_sync),
    ("04_week_strip_past_day_backfill_and_return_to_today", test_week_strip_past_day_backfill_and_return_to_today),
    ("05_manage_mode_reorder_edit_archive_and_2step_delete", test_manage_mode_reorder_edit_archive_and_2step_delete),
    ("06_new_daily_habit_modal_create_escape_and_backdrop", test_new_daily_habit_modal_create_escape_and_backdrop),
    ("07_streaks_kpis_monthly_calendar_and_past_day_inspector", test_streaks_kpis_monthly_calendar_and_past_day_inspector),
    ("08_routines_grouping_toggle_reorder_and_add_in_window", test_routines_grouping_toggle_reorder_and_add_in_window),
    ("09_settings_profile_theme_week_start_reminders_json_and_reset", test_settings_profile_theme_week_start_reminders_json_and_reset),
    ("10_offline_pwa_service_worker_reload_and_crud", test_offline_pwa_service_worker_reload_and_crud),
]


def capture_visual_screenshots(ctx: RunContext, screenshots_dir: Path) -> list[Path]:
    """Capture fresh-open Mobile, Tablet, and Desktop screenshots in Dark & Light modes plus secondary views."""
    screenshots_dir.mkdir(parents=True, exist_ok=True)
    saved: list[Path] = []
    showcase_clock = "2026-12-06T12:00:00Z"

    for fname, vp in (("mobile_dark.png", MOBILE), ("tablet_dark.png", TABLET), ("desktop_dark.png", DESKTOP)):
        context = ctx.browser.new_context(viewport=vp, color_scheme="dark", timezone_id="UTC")
        try:
            page = context.new_page()
            install_clock(page, showcase_clock)
            page.goto(ctx.base_url, wait_until="domcontentloaded")
            visible_testid(page, "nav-today").wait_for(state="visible", timeout=5_000)
            page.evaluate("() => (document.fonts ? document.fonts.ready : Promise.resolve())")
            page.wait_for_timeout(300)
            out_path = screenshots_dir / fname
            page.screenshot(path=str(out_path), full_page=True)
            saved.append(out_path)
            print(f"[SHOT] Saved {out_path}", flush=True)
        finally:
            context.close()

    # Light mode desktop + supplementary views (streaks, routines, settings, modal)
    context = ctx.browser.new_context(viewport=DESKTOP, color_scheme="dark", timezone_id="UTC")
    try:
        page = context.new_page()
        install_clock(page, showcase_clock)
        page.goto(ctx.base_url, wait_until="domcontentloaded")
        visible_testid(page, "nav-today").wait_for(state="visible", timeout=5_000)
        views_dir = screenshots_dir / "views"
        views_dir.mkdir(parents=True, exist_ok=True)
        for tab in ("streaks", "routines", "settings"):
            visible_testid(page, f"nav-{tab}").click()
            page.wait_for_timeout(200)
            p = views_dir / f"{tab}_dark.png"
            page.screenshot(path=str(p), full_page=True)
            saved.append(p)
        visible_testid(page, "theme-option-light").click()
        visible_testid(page, "nav-today").click()
        page.wait_for_timeout(250)
        lp = screenshots_dir / "desktop_light.png"
        page.screenshot(path=str(lp), full_page=True)
        saved.append(lp)
        print(f"[SHOT] Saved {lp}", flush=True)
        visible_testid(page, "nav-settings").click()
        visible_testid(page, "theme-option-dark").click()
        visible_testid(page, "nav-today").click()
        visible_testid(page, "new-habit-btn").click()
        page.wait_for_timeout(250)
        mp = views_dir / "modal_dark.png"
        page.screenshot(path=str(mp), full_page=True)
        saved.append(mp)
        page.keyboard.press("Escape")
        page.wait_for_timeout(120)
        visible_testid(page, "habit-card-stitch-5").click()
        page.wait_for_timeout(720)
        mascot_shot = views_dir / "mascot_midflip.png"
        page.screenshot(path=str(mascot_shot), full_page=True)
        saved.append(mascot_shot)
        page.wait_for_timeout(460)
        mascot_win_shot = views_dir / "mascot_victory.png"
        page.screenshot(path=str(mascot_win_shot), full_page=True)
        saved.append(mascot_win_shot)
    finally:
        context.close()

    # Mobile light theme secondary views (Streaks KPIs, Routines Manage/cards, Settings switch)
    mob_ctx = ctx.browser.new_context(viewport=MOBILE, color_scheme="light", timezone_id="UTC")
    try:
        mob_page = mob_ctx.new_page()
        install_clock(mob_page, showcase_clock)
        mob_page.goto(ctx.base_url, wait_until="domcontentloaded")
        visible_testid(mob_page, "nav-today").wait_for(state="visible", timeout=5_000)
        views_dir = screenshots_dir / "views"
        views_dir.mkdir(parents=True, exist_ok=True)
        visible_testid(mob_page, "nav-settings").click()
        visible_testid(mob_page, "theme-option-light").click()
        mob_page.wait_for_timeout(200)
        for tab in ("streaks", "routines", "settings"):
            visible_testid(mob_page, f"nav-{tab}").click()
            mob_page.wait_for_timeout(250)
            p = views_dir / f"{tab}_mobile_light.png"
            mob_page.screenshot(path=str(p), full_page=True)
            saved.append(p)
    finally:
        mob_ctx.close()

    return saved


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="GOGIGI Cyber Cobalt Playwright E2E Runner")
    parser.add_argument("--list", action="store_true", help="List available E2E tests and exit.")
    parser.add_argument("--base-url", default=None, help="Existing server URL (skips auto-starting vite preview).")
    parser.add_argument("--screenshots-dir", default=None, help="Save viewport x theme screenshots into DIR.")
    parser.add_argument("--screenshots-only", action="store_true", help="Only capture screenshots and exit.")
    parser.add_argument("--filter", dest="pattern", default=None, help="Regex filter on test name.")
    parser.add_argument("--fail-fast", action="store_true", help="Stop on first failing test.")
    parser.add_argument("--timeout-ms", type=int, default=10_000, help="Playwright timeout (default 10000ms).")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    selected = [(name, fn) for name, fn in TESTS if not args.pattern or re.search(args.pattern, name, re.I)]

    if args.list:
        for name, fn in selected:
            print(f"  {name}: {(fn.__doc__ or '').strip()}")
        return 0

    if not args.screenshots_only and not selected:
        print(f"ERROR: 0 tests matched filter={args.pattern!r}", file=sys.stderr)
        return 2

    screenshots_dir = Path(args.screenshots_dir).resolve() if args.screenshots_dir else None
    server: PreviewServer | None = None

    try:
        if args.base_url:
            base_url = args.base_url.rstrip("/")
        else:
            server = PreviewServer(REPO_ROOT)
            base_url = server.start()
            print(f"[SERVER] vite preview listening at {base_url}", flush=True)

        passed = 0
        failures: list[tuple[str, str]] = []
        t_start = time.perf_counter()

        with sync_playwright() as pw:
            browser: Browser = pw.chromium.launch(headless=True)
            try:
                ctx = RunContext(browser=browser, base_url=base_url, timeout_ms=args.timeout_ms, screenshots_dir=screenshots_dir)
                if screenshots_dir is not None:
                    shots = capture_visual_screenshots(ctx, screenshots_dir)
                    print(f"[SHOTS] Captured {len(shots)} screenshot(s)", flush=True)

                if args.screenshots_only:
                    return 0

                for name, fn in selected:
                    t0 = time.perf_counter()
                    try:
                        fn(ctx)
                        passed += 1
                        print(f"[PASS] {name} — {time.perf_counter() - t0:.2f}s", flush=True)
                    except Exception as exc:
                        msg = str(exc).strip().splitlines()[0] if str(exc).strip() else repr(exc)
                        print(f"[FAIL] {name} — {time.perf_counter() - t0:.2f}s :: {msg}", flush=True)
                        failures.append((name, traceback.format_exc()))
                        if args.fail_fast:
                            break
            finally:
                browser.close()

        print(f"\n=== E2E Summary: {passed} / {len(selected)} passed ({time.perf_counter() - t_start:.2f}s) ===", flush=True)
        if failures:
            for name, tb in failures:
                print(f"\n--- {name} ---\n{tb}", flush=True)
            return 1
        return 0
    finally:
        if server is not None:
            server.stop()


if __name__ == "__main__":
    raise SystemExit(main())
