"""Tier 1 Happy-Path E2E Tests — Design System, Theme, Typography, Shell, Storage & PWA (F01–F06)."""

from __future__ import annotations

import re
import urllib.parse

from playwright.sync_api import expect

from e2e.helpers import (
    DARK_TOKENS,
    DESKTOP,
    LIGHT_TOKENS,
    MIDWEEK_CLOCK_ISO,
    MIDWEEK_TODAY,
    MOBILE,
    TABLET,
    assert_border_radius,
    assert_color_matches,
    assert_no_horizontal_overflow,
    assert_typography,
    assert_zero_shadows_and_blur,
    blur_active_element,
    build_habit,
    build_seed_data,
    click_nav,
    color_matches,
    create_habit_via_modal,
    date_key_offset,
    ensure_sw_controlling,
    get_computed_color_rgba,
    get_computed_style,
    get_effective_bg_rgba,
    get_habit_card_ids,
    get_modal_parts,
    get_workspace_bg_rgba,
    habit_exists_in_any_log,
    has_tabular_nums_inside,
    is_logged_in_storage,
    open_app_context,
    read_storage_data,
    relative_luminance,
    visible_testid,
    week_start_matches,
)
from e2e.registry import RunContext, register_test


def _two_habit_seed(ctx: RunContext, *, theme: str = "dark", today: str = MIDWEEK_TODAY) -> dict:
    habits = [
        build_habit("h1", "Deep Study", description="90m focus", icon="brain", color="sky", time_of_day="morning", order=0),
        build_habit("h2", "Evening Read", description="25 pages", icon="book", color="teal", time_of_day="evening", order=1),
    ]
    return build_seed_data(ctx, habits=habits, logs_by_date={today: ["h1"]}, theme=theme)


# ===========================================================================
# F01 — Cyber Cobalt Dark Design System (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F01",
    "T1-F01-01_dark_surface_elevation_ladder",
    "Verify Cyber Cobalt tonal navy-slate elevation ladder (#040E1E -> #2B3547) and primary text (#D8E3FA).",
    tags=("design", "dark", "tokens"),
)
def t1_f01_01_dark_surface_elevation_ladder(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="dark")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        blur_active_element(page)

        sidebar = visible_testid(page, "nav-today").locator("xpath=ancestor::aside[1] | ancestor::nav[1]").first
        assert_color_matches(
            get_effective_bg_rgba(sidebar), DARK_TOKENS["surface-container-lowest"], label="desktop left rail bg"
        )
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="workspace canvas bg")
        assert_color_matches(
            get_effective_bg_rgba(visible_testid(page, "hero-streak-banner")),
            DARK_TOKENS["surface-container"],
            label="hero-streak-banner bg",
        )
        assert_color_matches(
            get_effective_bg_rgba(visible_testid(page, "habit-card-h2")),
            DARK_TOKENS["surface-container"],
            label="pending habit card bg",
        )
        assert_color_matches(
            get_effective_bg_rgba(visible_testid(page, "habit-card-h1")),
            DARK_TOKENS["surface-container-high"],
            label="completed habit card bg",
        )
        today_tile = visible_testid(page, f"week-day-{MIDWEEK_TODAY}")
        assert_color_matches(
            get_effective_bg_rgba(today_tile),
            DARK_TOKENS["surface-container-highest"],
            label="today week-strip tile bg",
        )
        h1 = page.locator("h1:visible").first
        assert_color_matches(get_computed_color_rgba(h1, "color"), DARK_TOKENS["on-surface"], label="H1 text color")


@register_test(
    1,
    "F01",
    "T1-F01-02_neon_accent_and_border_tokens",
    "Verify neon sky/cyan accent fills, crisp 1px structural borders, and zero legacy emerald classes.",
    tags=("design", "tokens", "borders"),
)
def t1_f01_02_neon_accent_and_border_tokens(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="dark")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        blur_active_element(page)

        cta = visible_testid(page, "new-habit-btn")
        assert_color_matches(get_effective_bg_rgba(cta), DARK_TOKENS["primary-container"], label="new-habit-btn bg")
        assert_color_matches(get_computed_color_rgba(cta, "color"), DARK_TOKENS["on-primary-container"], label="new-habit-btn fg")
        assert_color_matches(get_computed_color_rgba(cta, "borderTopColor"), DARK_TOKENS["primary"], label="new-habit-btn border")
        assert get_computed_style(cta, "borderTopWidth")["borderTopWidth"] == "1px"

        chip_all = visible_testid(page, "filter-all")
        assert_color_matches(get_effective_bg_rgba(chip_all), DARK_TOKENS["primary-container"], label="active filter-all bg")
        assert_color_matches(get_computed_color_rgba(chip_all, "color"), DARK_TOKENS["on-primary-container"], label="active filter-all fg")

        pending_card = visible_testid(page, "habit-card-h2")
        assert get_computed_style(pending_card, "borderTopWidth")["borderTopWidth"] == "1px"
        assert_color_matches(get_computed_color_rgba(pending_card, "borderTopColor"), DARK_TOKENS["outline-variant"], label="pending card border")

        done_card = visible_testid(page, "habit-card-h1")
        assert get_computed_style(done_card, "borderTopWidth")["borderTopWidth"] == "1px"
        assert_color_matches(get_computed_color_rgba(done_card, "borderTopColor"), DARK_TOKENS["primary-container"], label="completed card border")

        consistency = visible_testid(page, "weekly-consistency")
        assert_color_matches(get_computed_color_rgba(consistency, "color"), DARK_TOKENS["secondary"], label="weekly-consistency fg")

        # Verify CTA is NOT legacy emerald (#10B981 / #059669)
        cta_bg = get_effective_bg_rgba(cta)
        assert not color_matches(cta_bg, "#10B981", tolerance=12)
        assert not color_matches(cta_bg, "#059669", tolerance=12)


@register_test(
    1,
    "F01",
    "T1-F01-03_zero_box_shadow_and_zero_backdrop_blur",
    "Verify strictly zero box-shadow and zero backdrop-filter blur across Today workspace & shell.",
    tags=("design", "elevation"),
)
def t1_f01_03_zero_box_shadow_and_zero_backdrop_blur(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="dark")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        blur_active_element(page)
        for tid in (
            "hero-streak-banner",
            "habit-card-h1",
            "habit-card-h2",
            "new-habit-btn",
            "filter-all",
            "top-habit-streak-card",
            "remaining-focus-card",
            "week-strip",
        ):
            el = visible_testid(page, tid)
            expect(el).to_be_visible()
            st = get_computed_style(el, "boxShadow", "backdropFilter", "webkitBackdropFilter")
            assert st["boxShadow"] == "none", f"{tid} has boxShadow={st['boxShadow']}"
            assert st["backdropFilter"] == "none", f"{tid} has backdropFilter={st['backdropFilter']}"
            assert st["webkitBackdropFilter"] in ("none", ""), f"{tid} has webkitBackdropFilter={st['webkitBackdropFilter']}"
        assert_zero_shadows_and_blur(page)


@register_test(
    1,
    "F01",
    "T1-F01-04_sharp_modular_border_radii",
    "Verify Sharp Modular radii: 6px controls, 8px cards, and full pill chips/dots.",
    tags=("design", "radius"),
)
def t1_f01_04_sharp_modular_border_radii(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="dark")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        for tid in ("new-habit-btn", "nav-today", f"week-day-{MIDWEEK_TODAY}"):
            assert_border_radius(visible_testid(page, tid), expected_px=6.0, label=tid)
        for tid in ("hero-streak-banner", "habit-card-h1", "top-habit-streak-card"):
            assert_border_radius(visible_testid(page, tid), expected_px=8.0, label=tid)
        for tid in ("filter-all", "filter-remaining", "filter-completed"):
            assert_border_radius(visible_testid(page, tid), min_px=999.0, label=tid)

        trail = visible_testid(page, "habit-trail-h1")
        dots = trail.locator(":scope > *")
        assert dots.count() == 7, f"Expected 7 trail dots, got {dots.count()}"
        assert_border_radius(dots.last, min_px=999.0, label="habit-trail dot")


@register_test(
    1,
    "F01",
    "T1-F01-05_habit_state_toggle_surface_border_transition",
    "Verify toggling pending habit transitions surface (#152030 -> #202A3B), border (#3E484F -> #38BDF8), and today trail dot (#00E3FD).",
    tags=("design", "interaction"),
)
def t1_f01_05_habit_state_toggle_surface_border_transition(ctx: RunContext) -> None:
    habits = [build_habit("h1", "Hydration", color="sky", order=0)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={}, theme="dark")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        card = visible_testid(page, "habit-card-h1")
        toggle = visible_testid(page, "habit-toggle-h1")
        expect(toggle).to_have_attribute("aria-pressed", "false")
        blur_active_element(page)

        assert_color_matches(get_effective_bg_rgba(card), DARK_TOKENS["surface-container"], label="pending bg")
        assert_color_matches(get_computed_color_rgba(card, "borderTopColor"), DARK_TOKENS["outline-variant"], label="pending border")

        toggle.click()
        page.mouse.move(0, 0)
        blur_active_element(page)
        page.wait_for_timeout(200)

        expect(toggle).to_have_attribute("aria-pressed", "true")
        assert_color_matches(get_effective_bg_rgba(card), DARK_TOKENS["surface-container-high"], label="completed bg")
        assert_color_matches(get_computed_color_rgba(card, "borderTopColor"), DARK_TOKENS["primary-container"], label="completed border")

        last_dot = visible_testid(page, "habit-trail-h1").locator(":scope > *").last
        assert_color_matches(get_effective_bg_rgba(last_dot), DARK_TOKENS["secondary-container"], label="today completed trail dot")


@register_test(
    1,
    "F01",
    "T1-F01-06_modal_flat_backdrop_and_surface_tokens",
    "Verify Habit Modal uses flat translucent #040E1E backdrop (zero blur), #152030 surface, #38BDF8 border, 8px card & 6px input radii.",
    tags=("design", "modal"),
)
def t1_f01_06_modal_flat_backdrop_and_surface_tokens(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "new-habit-btn").click()
        backdrop, card = get_modal_parts(page)
        blur_active_element(page)

        st_bg = get_computed_style(backdrop, "backdropFilter", "webkitBackdropFilter")
        assert st_bg["backdropFilter"] == "none", f"Modal backdrop has blur: {st_bg['backdropFilter']}"
        assert st_bg["webkitBackdropFilter"] in ("none", "")

        backdrop_rgba = get_computed_color_rgba(backdrop, "backgroundColor")
        assert_color_matches(
            backdrop_rgba,
            DARK_TOKENS["surface-container-lowest"],
            expected_alpha=0.8,
            alpha_tolerance=0.22,
            tolerance=6,
            label="modal backdrop bg",
        )
        assert_color_matches(get_effective_bg_rgba(card), DARK_TOKENS["surface-container"], label="modal card bg")
        assert_color_matches(get_computed_color_rgba(card, "borderTopColor"), DARK_TOKENS["primary-container"], label="modal card border")
        assert_border_radius(card, expected_px=8.0, label="modal card")
        assert get_computed_style(card, "boxShadow")["boxShadow"] == "none"

        name_input = visible_testid(page, "habit-name-input")
        assert_color_matches(get_effective_bg_rgba(name_input), DARK_TOKENS["surface-container-lowest"], label="modal input bg")
        assert_border_radius(name_input, expected_px=6.0, label="modal input")


# ===========================================================================
# F02 — Light / Dark / System Theme Toggle (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F02",
    "T1-F02-01_fresh_install_defaults_to_cyber_cobalt_dark",
    "Verify fresh install with empty storage defaults to Cyber Cobalt Dark even when OS color_scheme is light.",
    tags=("theme", "dark-default"),
)
def t1_f02_01_fresh_install_defaults_to_cyber_cobalt_dark(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, color_scheme="light", clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        is_dark = page.evaluate("() => document.documentElement.classList.contains('dark')")
        assert is_dark is True, "Fresh install must default to .dark on <html>"

        meta_color = page.evaluate(
            "() => document.querySelector('meta[name=\"theme-color\"]')?.getAttribute('content') || ''"
        )
        assert meta_color.strip().upper() == DARK_TOKENS["surface"], f"Unexpected dark theme-color meta: {meta_color!r}"
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="default dark workspace bg")
        assert_color_matches(
            get_computed_color_rgba(page.locator("h1:visible").first, "color"),
            DARK_TOKENS["on-surface"],
            label="default dark text",
        )


@register_test(
    1,
    "F02",
    "T1-F02-02_quick_toggle_switches_dark_to_light_and_back",
    "Verify quick theme toggle transitions Dark -> Arctic Cobalt Light -> Dark and updates meta theme-color & storage.",
    tags=("theme", "quick-toggle"),
)
def t1_f02_02_quick_toggle_switches_dark_to_light_and_back(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="dark")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        toggle = visible_testid(page, "theme-quick-toggle")
        expect(toggle).to_have_count(1)
        toggle.click()

        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label="light workspace bg")
        assert_color_matches(
            get_effective_bg_rgba(visible_testid(page, "habit-card-h2")),
            LIGHT_TOKENS["surface-container"],
            label="light card bg",
        )
        assert_color_matches(
            get_effective_bg_rgba(visible_testid(page, "new-habit-btn")),
            LIGHT_TOKENS["primary-container"],
            label="light CTA bg",
        )
        meta_light = page.evaluate(
            "() => document.querySelector('meta[name=\"theme-color\"]')?.getAttribute('content') || ''"
        )
        assert meta_light.strip().upper() != DARK_TOKENS["surface"]
        assert relative_luminance(meta_light) > 0.75, f"Light theme-color meta too dark: {meta_light!r}"
        stored = read_storage_data(page)
        assert stored is not None and stored["settings"]["theme"] == "light"

        # Toggle back to Dark
        toggle.click()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="restored dark workspace bg")
        meta_dark = page.evaluate(
            "() => document.querySelector('meta[name=\"theme-color\"]')?.getAttribute('content') || ''"
        )
        assert meta_dark.strip().upper() == DARK_TOKENS["surface"]
        stored2 = read_storage_data(page)
        assert stored2 is not None and stored2["settings"]["theme"] == "dark"


@register_test(
    1,
    "F02",
    "T1-F02-03_settings_three_way_theme_selector_light_and_dark",
    "Verify Settings 3-way theme selector (Dark / Light / System) switches themes and persists.",
    tags=("theme", "settings"),
)
def t1_f02_03_settings_three_way_theme_selector_light_and_dark(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "settings")
        expect(visible_testid(page, "settings-view")).to_be_visible()
        for tid in ("theme-option-dark", "theme-option-light", "theme-option-system"):
            expect(visible_testid(page, tid)).to_be_visible()

        visible_testid(page, "theme-option-light").click()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label="settings light bg")
        assert (read_storage_data(page) or {})["settings"]["theme"] == "light"

        visible_testid(page, "theme-option-dark").click()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="settings dark bg")
        assert (read_storage_data(page) or {})["settings"]["theme"] == "dark"


@register_test(
    1,
    "F02",
    "T1-F02-04_system_theme_mode_follows_media_color_scheme",
    "Verify System theme mode tracks live OS prefers-color-scheme changes without reload.",
    tags=("theme", "system"),
)
def t1_f02_04_system_theme_mode_follows_media_color_scheme(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, color_scheme="light", clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "settings")
        visible_testid(page, "theme-option-system").click()

        assert (read_storage_data(page) or {})["settings"]["theme"] == "system"
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label="system-light bg")

        page.emulate_media(color_scheme="dark")
        page.wait_for_timeout(150)
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="system-dark bg")
        meta = page.evaluate("() => document.querySelector('meta[name=\"theme-color\"]')?.getAttribute('content') || ''")
        assert meta.strip().upper() == DARK_TOKENS["surface"]


@register_test(
    1,
    "F02",
    "T1-F02-05_theme_selection_persists_across_reload",
    "Verify Light and Dark theme selections survive full page reload.",
    tags=("theme", "persistence"),
)
def t1_f02_05_theme_selection_persists_across_reload(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "settings")
        visible_testid(page, "theme-option-light").click()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "nav-today")).to_have_count(1)
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label="reloaded light bg")

        visible_testid(page, "theme-quick-toggle").click()
        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "nav-today")).to_have_count(1)
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="reloaded dark bg")


@register_test(
    1,
    "F02",
    "T1-F02-06_quick_toggle_works_across_all_three_breakpoints",
    "Verify theme-quick-toggle is uniquely visible and functional across Mobile, Tablet, and Desktop.",
    tags=("theme", "responsive"),
)
def t1_f02_06_quick_toggle_works_across_all_three_breakpoints(ctx: RunContext) -> None:
    for name, vp in (("mobile", MOBILE), ("tablet", TABLET), ("desktop", DESKTOP)):
        with open_app_context(ctx, viewport=vp, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
            toggle = visible_testid(page, "theme-quick-toggle")
            expect(toggle).to_have_count(1)
            toggle.click()
            assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False, f"{name} failed to enter light"
            assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label=f"{name} light bg")
            toggle.click()
            assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True, f"{name} failed to restore dark"
            assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label=f"{name} dark bg")


# ===========================================================================
# F03 — Tri-Family Typography Scale (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F03",
    "T1-F03-01_tri_family_font_assignments_desktop",
    "Verify Barlow Condensed on H1/hero streak, Commissioner on body/cards/chips, Fragment Mono on numeric counters.",
    tags=("typography", "fonts"),
)
def t1_f03_01_tri_family_font_assignments_desktop(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="dark")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_typography(page.locator("h1:visible").first, font_family="Barlow Condensed", label="Today H1")
        assert_typography(visible_testid(page, "hero-streak-value"), font_family="Barlow Condensed", label="hero-streak-value")
        assert_typography(page.locator("body"), font_family="Commissioner", label="body")
        assert_typography(visible_testid(page, "filter-all"), font_family="Commissioner", label="filter-all")
        title_el = visible_testid(page, "habit-card-h1").get_by_text("Deep Study", exact=True)
        assert_typography(title_el, font_family="Commissioner", label="habit card title")
        assert_typography(visible_testid(page, "daily-progress-ratio"), font_family="Fragment Mono", label="daily-progress-ratio")
        assert_typography(visible_testid(page, "weekly-consistency"), font_family="Fragment Mono", label="weekly-consistency")


@register_test(
    1,
    "F03",
    "T1-F03-02_tabular_nums_on_all_numeric_counters",
    "Verify font-variant-numeric: tabular-nums on Today ratios/consistency/streaks and Streaks KPI cards.",
    tags=("typography", "tabular-nums"),
)
def t1_f03_02_tabular_nums_on_all_numeric_counters(ctx: RunContext) -> None:
    days = [date_key_offset(MIDWEEK_TODAY, -i) for i in range(3)]
    habits = [build_habit("h1", "Focus", order=0), build_habit("h2", "Walk", order=1)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={d: ["h1"] for d in days})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        for tid in ("daily-progress-ratio", "daily-progress-percent", "weekly-consistency", "habit-card-h1"):
            assert has_tabular_nums_inside(visible_testid(page, tid)), f"{tid} missing tabular-nums on numeric readout"
        click_nav(page, "stats")
        expect(visible_testid(page, "stats-view")).to_be_visible()
        for tid in ("stat-total-checkins", "stat-best-streak", "stat-30d-avg"):
            assert has_tabular_nums_inside(visible_testid(page, tid)), f"{tid} missing tabular-nums on KPI readout"


@register_test(
    1,
    "F03",
    "T1-F03-03_responsive_h1_typography_scale",
    "Verify Today H1 uses Barlow Condensed 700 across Desktop (48px), Tablet (36px), and Mobile (32px).",
    tags=("typography", "responsive"),
)
def t1_f03_03_responsive_h1_typography_scale(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="dark")
    for name, vp, expected_px in (("desktop", DESKTOP, 48.0), ("tablet", TABLET, 36.0), ("mobile", MOBILE, 32.0)):
        with open_app_context(ctx, viewport=vp, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
            h1 = page.locator("h1:visible").first
            assert_typography(
                h1,
                font_family="Barlow Condensed",
                font_size_px=expected_px,
                font_weight=700,
                label=f"{name} H1",
            )


@register_test(
    1,
    "F03",
    "T1-F03-04_hero_streak_and_card_title_scale_tokens",
    "Verify hero-streak-value (36px desktop / 28px mobile), habit title (16px 600), and mono-md stats (13px).",
    tags=("typography", "scale"),
)
def t1_f03_04_hero_streak_and_card_title_scale_tokens(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="dark")
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_typography(
            visible_testid(page, "hero-streak-value"),
            font_family="Barlow Condensed",
            font_size_px=36.0,
            font_weight=700,
            label="desktop hero-streak-value",
        )
        title_el = visible_testid(page, "habit-card-h1").get_by_text("Deep Study", exact=True)
        assert_typography(title_el, font_family="Commissioner", font_size_px=16.0, font_weight=600, label="habit title")
        assert_typography(visible_testid(page, "daily-progress-ratio"), font_family="Fragment Mono", font_size_px=13.0, label="daily-progress-ratio")
        assert_typography(visible_testid(page, "weekly-consistency"), font_family="Fragment Mono", font_size_px=13.0, label="weekly-consistency")

    with open_app_context(ctx, viewport=MOBILE, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_typography(
            visible_testid(page, "hero-streak-value"),
            font_family="Barlow Condensed",
            font_size_px=28.0,
            font_weight=700,
            label="mobile hero-streak-value",
        )


@register_test(
    1,
    "F03",
    "T1-F03-05_zero_material_symbols_font_dependency",
    "Verify zero Material Symbols Outlined links, DOM classes, document.fonts entries, or network requests.",
    tags=("typography", "icons"),
)
def t1_f03_05_zero_material_symbols_font_dependency(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="dark")
    seen_urls: list[str] = []

    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso=MIDWEEK_CLOCK_ISO,
        navigate=False,
    ) as (_, page, _):
        page.on("request", lambda req: seen_urls.append(req.url))
        page.goto(ctx.base_url, wait_until="domcontentloaded")
        expect(visible_testid(page, "nav-today")).to_have_count(1)
        for tab in ("calendar", "stats", "settings", "today"):
            click_nav(page, tab)

        bad_dom = page.evaluate(
            r"""() => {
                const links = Array.from(document.querySelectorAll('link')).map((l) => l.href || '');
                const matLinks = links.filter((h) => /material[\s+_-]*symbols/i.test(h));
                const matNodes = document.querySelectorAll('.material-symbols-outlined').length;
                const matFonts = Array.from(document.fonts || [])
                    .map((f) => f.family)
                    .filter((f) => /material\s+symbols/i.test(f));
                return { matLinks, matNodes, matFonts };
            }"""
        )
        assert not bad_dom["matLinks"], f"Material Symbols <link> found: {bad_dom['matLinks']}"
        assert bad_dom["matNodes"] == 0, f"Material Symbols DOM nodes found: {bad_dom['matNodes']}"
        assert not bad_dom["matFonts"], f"Material Symbols font face registered: {bad_dom['matFonts']}"
        mat_reqs = [u for u in seen_urls if re.search(r"material[\s+_-]*symbols", u, re.IGNORECASE)]
        assert not mat_reqs, f"Material Symbols network requests fired: {mat_reqs}"


@register_test(
    1,
    "F03",
    "T1-F03-06_webfonts_load_cleanly_without_404s",
    "Verify tri-family fonts register cleanly in document.fonts with zero 4xx/5xx font asset responses.",
    tags=("typography", "fonts"),
)
def t1_f03_06_webfonts_load_cleanly_without_404s(ctx: RunContext) -> None:
    failed_font_resps: list[tuple[int, str]] = []

    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO, navigate=False) as (_, page, _):
        page.on(
            "response",
            lambda r: failed_font_resps.append((r.status, r.url))
            if re.search(r"\.(woff2?|ttf|otf)(\?|$)", r.url, re.I) and r.status >= 400
            else None,
        )
        page.goto(ctx.base_url, wait_until="domcontentloaded")
        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        fonts_info = page.evaluate(
            """async () => {
                if (!document.fonts) return [];
                await document.fonts.ready;
                return Array.from(document.fonts).map((f) => ({ family: f.family.replace(/['"]/g, ''), status: f.status }));
            }"""
        )
        assert not failed_font_resps, f"Font responses returned 4xx/5xx: {failed_font_resps}"
        families = {item["family"].lower() for item in fonts_info}
        for req_family in ("barlow condensed", "commissioner", "fragment mono"):
            assert any(req_family in fam for fam in families), (
                f"Expected font family {req_family!r} in document.fonts, got {sorted(families)}"
            )


# ===========================================================================
# F04 — Responsive 3-Breakpoint App Shell (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F04",
    "T1-F04-01_mobile_shell_header_and_fixed_4_tab_bottom_nav",
    "Verify Mobile (390x844) top header + fixed 4-tab bottom navigation bar and zero horizontal overflow.",
    tags=("shell", "mobile"),
)
def t1_f04_01_mobile_shell_header_and_fixed_4_tab_bottom_nav(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(ctx, viewport=MOBILE, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_no_horizontal_overflow(page)
        header_cta = visible_testid(page, "new-habit-btn")
        toggle = visible_testid(page, "theme-quick-toggle")
        expect(header_cta).to_have_count(1)
        expect(toggle).to_have_count(1)
        assert (header_cta.bounding_box() or {})["y"] < 80
        assert (toggle.bounding_box() or {})["y"] < 80
        assert "GOGIGI" in (page.locator("header:visible").first.inner_text()).upper()

        for tid in ("nav-today", "nav-calendar", "nav-stats", "nav-settings"):
            nav = visible_testid(page, tid)
            expect(nav).to_have_count(1)
            box = nav.bounding_box()
            assert box is not None and box["y"] >= 730 and (box["y"] + box["height"]) <= 846, (
                f"Mobile {tid} not positioned in bottom nav bar: {box}"
            )

        bottom_nav_pos = visible_testid(page, "nav-today").evaluate(
            """(el) => {
                let cur = el;
                while (cur) {
                    if (getComputedStyle(cur).position === 'fixed') return 'fixed';
                    cur = cur.parentElement;
                }
                return 'static';
            }"""
        )
        assert bottom_nav_pos == "fixed", "Mobile bottom nav bar must use position: fixed"
        expect(visible_testid(page, "nav-today")).to_have_attribute("aria-current", "page")
        for other in ("nav-calendar", "nav-stats", "nav-settings"):
            assert visible_testid(page, other).get_attribute("aria-current") != "page"


@register_test(
    1,
    "F04",
    "T1-F04-02_tablet_shell_top_nav_with_all_4_tabs_including_settings",
    "Verify Tablet (768x1024) top nav bar renders ALL 4 tabs including Settings, quick toggle, and New Habit CTA.",
    tags=("shell", "tablet"),
)
def t1_f04_02_tablet_shell_top_nav_with_all_4_tabs_including_settings(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(ctx, viewport=TABLET, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_no_horizontal_overflow(page)
        for tid in ("nav-today", "nav-calendar", "nav-stats", "nav-settings", "theme-quick-toggle", "new-habit-btn"):
            el = visible_testid(page, tid)
            expect(el).to_have_count(1)
            box = el.bounding_box()
            assert box is not None and box["y"] < 110, f"Tablet {tid} expected in top bar (y < 110), got {box}"
        expect(visible_testid(page, "nav-today")).to_have_attribute("aria-current", "page")


@register_test(
    1,
    "F04",
    "T1-F04-03_desktop_shell_240px_left_rail_and_local_first_footer",
    "Verify Desktop (1280x1024) persistent 240px left rail, 4 icon nav items, Local-First footer, and zero 'Maya Lin'.",
    tags=("shell", "desktop"),
)
def t1_f04_03_desktop_shell_240px_left_rail_and_local_first_footer(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_no_horizontal_overflow(page)
        aside = visible_testid(page, "nav-today").locator("xpath=ancestor::aside[1]").first
        box = aside.bounding_box()
        assert box is not None, "Desktop left rail <aside> missing"
        assert box["x"] <= 2 and 232 <= box["width"] <= 248, f"Expected 240px left rail at x=0, got {box}"

        aside_text = aside.inner_text()
        assert "GOGIGI" in aside_text.upper()
        assert "HABIT TRACKER" in aside_text.upper()
        assert "LOCAL-FIRST" in aside_text.upper() or "LOCAL" in aside_text.upper()
        assert "maya lin" not in page.locator("body").inner_text().lower(), "Fake 'Maya Lin' profile text must be removed"

        for tid in ("nav-today", "nav-calendar", "nav-stats", "nav-settings"):
            nav = visible_testid(page, tid)
            expect(nav).to_have_count(1)
            assert nav.locator("svg").count() >= 1, f"Desktop {tid} missing inline SVG icon"
        expect(visible_testid(page, "theme-quick-toggle")).to_have_count(1)


@register_test(
    1,
    "F04",
    "T1-F04-04_tab_navigation_and_aria_current_updates_desktop",
    "Verify Desktop tab navigation mounts all 4 views and keeps aria-current='page' exclusively on active tab.",
    tags=("shell", "navigation"),
)
def t1_f04_04_tab_navigation_and_aria_current_updates_desktop(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        tab_views = (
            ("calendar", "calendar-view"),
            ("stats", "stats-view"),
            ("settings", "settings-view"),
            ("today", "hero-streak-banner"),
        )
        for tab, view_tid in tab_views:
            click_nav(page, tab)
            expect(visible_testid(page, view_tid)).to_be_visible()
            for other in ("today", "calendar", "stats", "settings"):
                if other != tab:
                    assert visible_testid(page, f"nav-{other}").get_attribute("aria-current") != "page"


@register_test(
    1,
    "F04",
    "T1-F04-05_tab_navigation_all_4_views_mobile_and_tablet",
    "Verify Mobile bottom nav and Tablet top nav navigate across all 4 views (including Settings on Tablet).",
    tags=("shell", "navigation", "responsive"),
)
def t1_f04_05_tab_navigation_all_4_views_mobile_and_tablet(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    for vp in (MOBILE, TABLET):
        with open_app_context(ctx, viewport=vp, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
            for tab, view_tid in (
                ("calendar", "calendar-view"),
                ("stats", "stats-view"),
                ("settings", "settings-view"),
                ("today", "hero-streak-banner"),
            ):
                click_nav(page, tab)
                expect(visible_testid(page, view_tid)).to_be_visible()


@register_test(
    1,
    "F04",
    "T1-F04-06_desktop_workspace_max_width_and_two_column_split",
    "Verify wide desktop (1600x1024) constrains inner workspace and places progress rail to the right of habit list.",
    tags=("shell", "layout"),
)
def t1_f04_06_desktop_workspace_max_width_and_two_column_split(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(
        ctx, viewport={"width": 1600, "height": 1024}, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, _):
        card_box = visible_testid(page, "habit-card-h1").bounding_box()
        ring_box = visible_testid(page, "progress-ring-svg").bounding_box()
        streak_box = visible_testid(page, "top-habit-streak-card").bounding_box()
        hero_box = visible_testid(page, "hero-streak-banner").bounding_box()
        assert card_box and ring_box and streak_box and hero_box
        assert hero_box["width"] <= 1220, f"Desktop workspace exceeded max-width constraint: {hero_box['width']}px"
        assert ring_box["x"] >= card_box["x"] + card_box["width"] - 5, (
            f"Progress ring should sit in right column beside habit cards: card={card_box}, ring={ring_box}"
        )
        assert streak_box["x"] >= card_box["x"] + card_box["width"] - 5


# ===========================================================================
# F05 — Local-First Persistence & Hardened Storage (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F05",
    "T1-F05-01_creates_persists_gogigi_data_v1_schema_across_reload",
    "Verify creating and checking in a habit persists valid version:1 schema under gogigi_data_v1 across reload.",
    tags=("storage", "persistence"),
)
def t1_f05_01_creates_persists_gogigi_data_v1_schema_across_reload(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        hid = create_habit_via_modal(page, "Morning Stretch", target=5)
        assert hid is not None
        visible_testid(page, f"habit-toggle-{hid}").click()
        expect(visible_testid(page, f"habit-toggle-{hid}")).to_have_attribute("aria-pressed", "true")

        data = read_storage_data(page)
        assert data is not None and data.get("version") == 1
        matching = [h for h in data.get("habits", []) if h.get("id") == hid]
        assert len(matching) == 1
        assert matching[0]["name"] == "Morning Stretch"
        assert matching[0]["targetDaysPerWeek"] == 5
        assert matching[0]["archived"] is False
        assert is_logged_in_storage(data, MIDWEEK_TODAY, hid)

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, f"habit-card-{hid}")).to_be_visible()
        expect(visible_testid(page, f"habit-toggle-{hid}")).to_have_attribute("aria-pressed", "true")


@register_test(
    1,
    "F05",
    "T1-F05-02_persists_all_mutations_edit_reorder_settings_across_reload",
    "Verify habit edits, reordering, and week-start settings persist together across reload.",
    tags=("storage", "persistence"),
)
def t1_f05_02_persists_all_mutations_edit_reorder_settings_across_reload(ctx: RunContext) -> None:
    habits = [build_habit("h1", "First Habit", order=0), build_habit("h2", "Second Habit", order=1)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-name-input").fill("Edited Habit")
        visible_testid(page, "habit-modal-submit").click()
        expect(visible_testid(page, "habit-modal")).to_have_count(0)

        visible_testid(page, "habit-up-h2").click()
        click_nav(page, "settings")
        visible_testid(page, "week-start-sun").click()

        page.reload(wait_until="domcontentloaded")
        click_nav(page, "today")
        assert get_habit_card_ids(page) == ["h2", "h1"]
        expect(visible_testid(page, "habit-card-h1")).to_contain_text("Edited Habit")
        stored = read_storage_data(page)
        assert stored is not None and week_start_matches(stored.get("settings"), "sun")


@register_test(
    1,
    "F05",
    "T1-F05-03_legacy_data_without_time_of_day_loads_cleanly",
    "Verify legacy gogigi_data_v1 habits omitting timeOfDay load with zero loss, show All Day, and preserve streaks.",
    tags=("storage", "migration"),
)
def t1_f05_03_legacy_data_without_time_of_day_loads_cleanly(ctx: RunContext) -> None:
    d1 = date_key_offset(MIDWEEK_TODAY, -1)
    d2 = date_key_offset(MIDWEEK_TODAY, -2)
    habits = [
        build_habit("h1", "Legacy Run", include_time_of_day=False, order=0),
        build_habit("h2", "Legacy Journal", include_time_of_day=False, order=1),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={d1: ["h1"], d2: ["h1"]})
    assert "timeOfDay" not in seed["habits"][0]

    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "habit-card-h1")).to_contain_text("All Day")
        expect(visible_testid(page, "habit-card-h2")).to_contain_text("All Day")
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "hero-streak-value")).to_contain_text("3-DAY STREAK", ignore_case=True)

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "true")
        expect(visible_testid(page, "hero-streak-value")).to_contain_text("3-DAY STREAK", ignore_case=True)


@register_test(
    1,
    "F05",
    "T1-F05-04_reset_all_two_step_clears_data_and_notified_keys",
    "Verify 2-step Reset All deletes habits, logs, and all gogigi_notified_* keys across reload.",
    tags=("storage", "reset"),
)
def t1_f05_04_reset_all_two_step_clears_data_and_notified_keys(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    extras = {
        "gogigi_notified_2026-12-09": "1",
        "gogigi_notified_2026-12-08": "1",
    }
    with open_app_context(
        ctx, viewport=DESKTOP, seed_data=seed, extra_storage=extras, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, _):
        click_nav(page, "settings")
        visible_testid(page, "reset-all-btn").click()
        expect(visible_testid(page, "reset-all-confirm-btn")).to_be_visible()

        # Before confirmation, habits must still exist
        mid_data = read_storage_data(page)
        assert mid_data is not None and len(mid_data.get("habits", [])) == 2

        visible_testid(page, "reset-all-confirm-btn").click()
        notified_keys = page.evaluate(
            "() => Object.keys(window.localStorage).filter((k) => k.startsWith('gogigi_notified_'))"
        )
        assert notified_keys == [], f"gogigi_notified_* keys leaked after Reset All: {notified_keys}"

        after = read_storage_data(page)
        if after is not None:
            assert len(after.get("habits", [])) == 0
            assert len(after.get("logs", {})) == 0

        click_nav(page, "today")
        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "today-empty-state")).to_be_visible()


@register_test(
    1,
    "F05",
    "T1-F05-05_permanent_delete_purges_habit_and_historical_logs",
    "Verify permanent habit deletion removes the habit and purges its ID from all historical logs while keeping siblings.",
    tags=("storage", "delete"),
)
def t1_f05_05_permanent_delete_purges_habit_and_historical_logs(ctx: RunContext) -> None:
    days = [date_key_offset(MIDWEEK_TODAY, -i) for i in range(5)]
    habits = [build_habit("h1", "To Delete", order=0), build_habit("h2", "To Keep", order=1)]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={d: ["h1", "h2"] for d in days})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-delete-btn").click()
        visible_testid(page, "habit-delete-confirm-btn").click()
        expect(visible_testid(page, "habit-modal")).to_have_count(0)

        data = read_storage_data(page)
        assert data is not None
        assert [h["id"] for h in data.get("habits", [])] == ["h2"]
        assert not habit_exists_in_any_log(data, "h1"), "Deleted habit ID leaked in logs"
        for d in days:
            assert is_logged_in_storage(data, d, "h2"), f"Sibling habit log missing for {d}"

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "habit-card-h2")).to_be_visible()
        expect(visible_testid(page, "habit-card-h1")).to_have_count(0)


@register_test(
    1,
    "F05",
    "T1-F05-06_load_starter_habits_persists_with_valid_schema",
    "Verify Load Starter Habits populates valid unique-order habits with timeOfDay and persists across reload.",
    tags=("storage", "starters"),
)
def t1_f05_06_load_starter_habits_persists_with_valid_schema(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        visible_testid(page, "load-starters-btn").click()
        expect(visible_testid(page, "today-empty-state")).to_have_count(0)

        data = read_storage_data(page)
        assert data is not None and data.get("version") == 1
        habits = data.get("habits", [])
        assert len(habits) >= 3
        ids = [h["id"] for h in habits]
        orders = [h["order"] for h in habits]
        assert len(set(ids)) == len(ids), "Starter habit IDs not unique"
        assert len(set(orders)) == len(orders), "Starter habit orders not unique"
        for h in habits:
            assert 1 <= int(h["targetDaysPerWeek"]) <= 7
            assert h.get("timeOfDay") in ("morning", "afternoon", "evening", "night", "all-day")

        page.reload(wait_until="domcontentloaded")
        assert len(get_habit_card_ids(page)) == len(habits)


# ===========================================================================
# F06 — Offline-First PWA & Cyber Cobalt Icons (6 Tier 1 Tests)
# ===========================================================================


@register_test(
    1,
    "F06",
    "T1-F06-01_manifest_link_and_cyber_cobalt_metadata",
    "Verify PWA manifest returns HTTP 200 with Cyber Cobalt #091424 colors, standalone display, no portrait lock, and 192/512 icons.",
    tags=("pwa", "manifest"),
)
def t1_f06_01_manifest_link_and_cyber_cobalt_metadata(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        href = page.evaluate("() => document.querySelector('link[rel=\"manifest\"]')?.getAttribute('href') || ''")
        assert href, "Missing <link rel='manifest'> in document head"
        manifest_url = urllib.parse.urljoin(page.url, href)
        resp = page.request.get(manifest_url)
        assert resp.status == 200, f"Manifest request returned HTTP {resp.status}"
        manifest = resp.json()

        assert str(manifest.get("theme_color", "")).upper() == DARK_TOKENS["surface"]
        assert str(manifest.get("background_color", "")).upper() == DARK_TOKENS["surface"]
        assert manifest.get("display") == "standalone"
        assert "gogigi" in str(manifest.get("name", "")).lower()
        orient = str(manifest.get("orientation", "")).lower()
        assert "portrait" not in orient, f"Manifest must not lock orientation to portrait: {orient!r}"
        sizes = {str(icon.get("sizes", "")) for icon in manifest.get("icons", [])}
        assert "192x192" in sizes and "512x512" in sizes, f"Manifest icons missing 192x192/512x512: {sizes}"


@register_test(
    1,
    "F06",
    "T1-F06-02_pwa_and_apple_touch_icons_load_valid_dimensions",
    "Verify all manifest icons and apple-touch-icon return HTTP 200 images with matching natural dimensions.",
    tags=("pwa", "icons"),
)
def t1_f06_02_pwa_and_apple_touch_icons_load_valid_dimensions(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        href = page.evaluate("() => document.querySelector('link[rel=\"manifest\"]')?.getAttribute('href') || ''")
        manifest_url = urllib.parse.urljoin(page.url, href)
        manifest = page.request.get(manifest_url).json()

        icon_checks: list[tuple[str, str]] = [
            (urllib.parse.urljoin(manifest_url, str(ic["src"])), str(ic.get("sizes", "")))
            for ic in manifest.get("icons", [])
        ]
        apple_href = page.evaluate(
            "() => document.querySelector('link[rel=\"apple-touch-icon\"]')?.getAttribute('href') || ''"
        )
        assert apple_href, "Missing <link rel='apple-touch-icon'>"
        icon_checks.append((urllib.parse.urljoin(page.url, apple_href), ""))

        for url, declared_size in icon_checks:
            resp = page.request.get(url)
            assert resp.status == 200, f"Icon {url} returned HTTP {resp.status}"
            ctype = resp.headers.get("content-type", "")
            assert ctype.startswith("image/"), f"Icon {url} invalid content-type: {ctype!r}"
            dims = page.evaluate(
                """(src) => new Promise((resolve) => {
                    const img = new Image();
                    img.onload = () => resolve({ ok: true, w: img.naturalWidth, h: img.naturalHeight });
                    img.onerror = () => resolve({ ok: false, w: 0, h: 0 });
                    img.src = src;
                })""",
                url,
            )
            assert dims["ok"] and dims["w"] > 0 and dims["h"] > 0, f"Icon {url} failed to decode: {dims}"
            if declared_size == "192x192":
                assert dims["w"] == 192 and dims["h"] == 192, f"Expected 192x192 icon, got {dims}"
            elif declared_size == "512x512":
                assert dims["w"] == 512 and dims["h"] == 512, f"Expected 512x512 icon, got {dims}"


@register_test(
    1,
    "F06",
    "T1-F06-03_service_worker_registers_and_activates",
    "Verify PWA Service Worker registers, activates, and controls localhost preview cleanly.",
    tags=("pwa", "service-worker"),
)
def t1_f06_03_service_worker_registers_and_activates(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert ensure_sw_controlling(page), "Service Worker did not activate and take control of page"
        state = page.evaluate(
            """async () => {
                const reg = await navigator.serviceWorker.ready;
                return { state: reg.active ? reg.active.state : null, controlled: Boolean(navigator.serviceWorker.controller) };
            }"""
        )
        assert state["state"] == "activated" and state["controlled"] is True


@register_test(
    1,
    "F06",
    "T1-F06-04_offline_reload_renders_full_interactive_app",
    "Verify full interactive app reloads from Service Worker cache while offline and persists check-ins.",
    tags=("pwa", "offline"),
)
def t1_f06_04_offline_reload_renders_full_interactive_app(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso=MIDWEEK_CLOCK_ISO,
        allow_offline_network_errors=True,
    ) as (context, page, _):
        assert ensure_sw_controlling(page), "Service Worker must control page before going offline"
        context.set_offline(True)
        page.reload(wait_until="domcontentloaded")

        expect(visible_testid(page, "habit-card-h1")).to_be_visible()
        expect(visible_testid(page, "habit-card-h2")).to_be_visible()
        visible_testid(page, "habit-toggle-h2").click()
        expect(visible_testid(page, "habit-toggle-h2")).to_have_attribute("aria-pressed", "true")

        for tab, view_tid in (("calendar", "calendar-view"), ("stats", "stats-view"), ("settings", "settings-view"), ("today", "hero-streak-banner")):
            click_nav(page, tab)
            expect(visible_testid(page, view_tid)).to_be_visible()

        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "habit-toggle-h2")).to_have_attribute("aria-pressed", "true")


@register_test(
    1,
    "F06",
    "T1-F06-05_inline_lucide_svg_icons_exclusively_across_views",
    "Verify inline Lucide <svg> icons render with non-zero geometry across all views with zero broken <img> tags.",
    tags=("pwa", "icons"),
)
def t1_f06_05_inline_lucide_svg_icons_exclusively_across_views(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        for tid in ("nav-today", "nav-calendar", "nav-stats", "nav-settings", "new-habit-btn", "theme-quick-toggle", "hero-streak-banner", "habit-card-h1"):
            svg = visible_testid(page, tid).locator("svg").first
            expect(svg).to_be_visible()
            box = svg.bounding_box()
            assert box is not None and box["width"] > 0 and box["height"] > 0, f"{tid} SVG collapsed: {box}"

        for tab in ("today", "calendar", "stats", "settings"):
            click_nav(page, tab)
            broken_imgs = page.evaluate(
                "() => Array.from(document.querySelectorAll('img')).filter((i) => !i.complete || i.naturalWidth === 0).length"
            )
            assert broken_imgs == 0, f"Found {broken_imgs} broken <img> elements on tab {tab}"


@register_test(
    1,
    "F06",
    "T1-F06-06_zero_console_errors_and_pageerrors_full_walkthrough",
    "Verify zero console.error and zero uncaught pageerror across full starter load, toggle, modal, views, and theme flip.",
    tags=("pwa", "stability"),
)
def t1_f06_06_zero_console_errors_and_pageerrors_full_walkthrough(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, errors):
        visible_testid(page, "load-starters-btn").click()
        ids = get_habit_card_ids(page)
        assert ids, "Starter habits did not render"
        visible_testid(page, f"habit-toggle-{ids[0]}").click()

        visible_testid(page, "new-habit-btn").click()
        expect(visible_testid(page, "habit-modal")).to_be_visible()
        visible_testid(page, "habit-modal-close").click()
        expect(visible_testid(page, "habit-modal")).to_have_count(0)

        for tab in ("calendar", "stats", "settings", "today"):
            click_nav(page, tab)
        visible_testid(page, "theme-quick-toggle").click()
        visible_testid(page, "theme-quick-toggle").click()
        errors.assert_no_errors()
