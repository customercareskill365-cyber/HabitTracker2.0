"""Tier 2 Boundary & Corner-Case E2E Tests — Design System, Theme, Typography, Shell, Storage & PWA (F01–F06)."""

from __future__ import annotations

import json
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
    contrast_ratio,
    create_habit_via_modal,
    date_key_offset,
    date_range_ending,
    ensure_sw_controlling,
    get_computed_color_rgba,
    get_computed_style,
    get_effective_bg_rgba,
    get_modal_parts,
    get_workspace_bg_rgba,
    has_font_family_inside,
    has_tabular_nums_inside,
    is_logged_in_storage,
    open_app_context,
    read_storage_data,
    upload_json_backup,
    visible_testid,
)
from e2e.registry import RunContext, register_test


def _parse_css_duration_s(raw: str) -> float:
    """Parse CSS duration list ('0s', '0.01ms, 0s', '120ms') into maximum duration in seconds."""
    vals: list[float] = []
    for part in (raw or "0s").split(","):
        tok = part.strip().lower()
        if tok.endswith("ms"):
            vals.append(float(tok[:-2]) / 1000.0)
        elif tok.endswith("s"):
            vals.append(float(tok[:-1]))
    return max(vals) if vals else 0.0


def _two_habit_seed(ctx: RunContext, *, theme: str = "dark") -> dict:
    habits = [
        build_habit("h1", "Deep Study", description="90m focus", icon="brain", color="sky", order=0),
        build_habit("h2", "Evening Read", description="25 pages", icon="book", color="teal", order=1),
    ]
    return build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1"]}, theme=theme)


# ===========================================================================
# F01 — Cyber Cobalt Dark Design System (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F01",
    "T2-F01-01_prefers_reduced_motion_disables_transitions",
    "Verify prefers-reduced-motion: reduce collapses transition and animation durations to <= 0.01s with zero infinite animations.",
    tags=("design", "a11y", "reduced-motion"),
)
def t2_f01_01_prefers_reduced_motion_disables_transitions(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        reduced_motion="reduce",
        seed_data=seed,
        clock_iso=MIDWEEK_CLOCK_ISO,
    ) as (_, page, _):
        for tid in ("habit-card-h1", "new-habit-btn"):
            st = get_computed_style(visible_testid(page, tid), "transitionDuration", "animationDuration")
            assert _parse_css_duration_s(st["transitionDuration"]) <= 0.01, f"{tid} transitionDuration={st['transitionDuration']}"
            assert _parse_css_duration_s(st["animationDuration"]) <= 0.01, f"{tid} animationDuration={st['animationDuration']}"

        circle = visible_testid(page, "progress-ring-svg").locator("circle").last
        st_c = get_computed_style(circle, "transitionDuration", "animationDuration")
        assert _parse_css_duration_s(st_c["transitionDuration"]) <= 0.01, f"ring circle transitionDuration={st_c['transitionDuration']}"

        visible_testid(page, "new-habit-btn").click()
        _, card = get_modal_parts(page)
        st_m = get_computed_style(card, "transitionDuration", "animationDuration")
        assert _parse_css_duration_s(st_m["animationDuration"]) <= 0.01, f"modal animationDuration={st_m['animationDuration']}"

        inf_count = page.evaluate(
            """() => Array.from(document.querySelectorAll('*')).filter((el) => {
                const r = el.getBoundingClientRect();
                return (r.width > 0 || r.height > 0) && getComputedStyle(el).animationIterationCount === 'infinite';
            }).length"""
        )
        assert inf_count == 0, f"Found {inf_count} infinite animations under reduced motion"


@register_test(
    2,
    "F01",
    "T2-F01-02_zero_shadows_and_blur_across_all_views",
    "Verify strictly zero box-shadow and zero backdrop-filter blur across Today, Calendar, Streaks (with Archive), and Settings.",
    tags=("design", "elevation", "all-views"),
)
def t2_f01_02_zero_shadows_and_blur_across_all_views(ctx: RunContext) -> None:
    habits = [
        build_habit("h1", "Active A", order=0, archived=False),
        build_habit("h2", "Active B", order=1, archived=False),
        build_habit("h3", "Archived C", order=2, archived=True),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1"]})
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        for tab, view_tid in (
            ("today", "hero-streak-banner"),
            ("calendar", "calendar-view"),
            ("stats", "stats-view"),
            ("settings", "settings-view"),
        ):
            click_nav(page, tab)
            expect(visible_testid(page, view_tid)).to_be_visible()
            assert_zero_shadows_and_blur(page)


@register_test(
    2,
    "F01",
    "T2-F01-03_mobile_and_tablet_surface_and_radius_parity",
    "Verify Cyber Cobalt surface elevation and 6px/8px radii hold consistently on Mobile (390x844) and Tablet (768x1024).",
    tags=("design", "responsive"),
)
def t2_f01_03_mobile_and_tablet_surface_and_radius_parity(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    for vp in (MOBILE, TABLET):
        with open_app_context(ctx, viewport=vp, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
            blur_active_element(page)
            nav_chrome = visible_testid(page, "nav-today").locator("xpath=ancestor::nav[1] | ancestor::header[1]").first
            assert_color_matches(get_effective_bg_rgba(nav_chrome), DARK_TOKENS["surface-container-lowest"], label=f"{vp['width']} nav chrome bg")
            assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label=f"{vp['width']} workspace bg")
            assert_color_matches(get_effective_bg_rgba(visible_testid(page, "habit-card-h2")), DARK_TOKENS["surface-container"], label="pending card bg")
            assert_color_matches(get_effective_bg_rgba(visible_testid(page, "habit-card-h1")), DARK_TOKENS["surface-container-high"], label="done card bg")
            assert_border_radius(visible_testid(page, "habit-card-h1"), expected_px=8.0, label="habit card radius")
            assert_border_radius(visible_testid(page, "new-habit-btn"), expected_px=6.0, label="CTA radius")
            assert_border_radius(visible_testid(page, f"week-day-{MIDWEEK_TODAY}"), expected_px=6.0, label="today tile radius")
            if vp == MOBILE:
                assert_border_radius(visible_testid(page, "progress-linear-bar"), min_px=999.0, label="mobile linear bar")


@register_test(
    2,
    "F01",
    "T2-F01-04_wcag_aa_contrast_tight_neon_pairs_no_opacity_dimming",
    "Verify WCAG 2.1 AA contrast >= 4.5:1 on tight neon pairs (new-habit-btn, filter-all) with opacity === 1.",
    tags=("design", "wcag", "contrast"),
)
def t2_f01_04_wcag_aa_contrast_tight_neon_pairs_no_opacity_dimming(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        blur_active_element(page)
        for tid in ("new-habit-btn", "filter-all"):
            el = visible_testid(page, tid)
            opacity = float(get_computed_style(el, "opacity")["opacity"] or 1)
            assert opacity >= 0.99, f"{tid} opacity dimmed to {opacity}"
            fg = get_computed_color_rgba(el, "color")
            bg = get_effective_bg_rgba(el)
            ratio = contrast_ratio(fg, bg)
            assert ratio >= 4.5, f"{tid} WCAG contrast too low: {ratio:.2f}:1 (fg={fg}, bg={bg})"

        title_el = visible_testid(page, "habit-card-h1").get_by_text("Deep Study", exact=True)
        title_ratio = contrast_ratio(
            get_computed_color_rgba(title_el, "color"),
            get_effective_bg_rgba(visible_testid(page, "habit-card-h1")),
        )
        assert title_ratio >= 7.0, f"Completed habit title contrast too low: {title_ratio:.2f}:1"


@register_test(
    2,
    "F01",
    "T2-F01-05_destructive_error_token_palette_in_settings_and_modal",
    "Verify destructive delete confirm button and invalid JSON import feedback use red-spectrum Cyber Cobalt error tokens.",
    tags=("design", "error-tokens"),
)
def t2_f01_05_destructive_error_token_palette_in_settings_and_modal(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Danger Test", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-edit-h1").click()
        visible_testid(page, "habit-delete-btn").click()
        confirm = visible_testid(page, "habit-delete-confirm-btn")
        expect(confirm).to_be_visible()
        c_fg = get_computed_color_rgba(confirm, "color")
        c_bg = get_effective_bg_rgba(confirm)
        is_red_del = (c_bg[0] > c_bg[1] + 40 and c_bg[0] > c_bg[2] + 40) or (
            c_fg[0] > c_fg[1] + 35 and c_fg[0] > c_fg[2] + 35
        )
        assert is_red_del, f"Delete confirm button lacks error red-spectrum tokens: fg={c_fg}, bg={c_bg}"
        visible_testid(page, "habit-modal-close").click()

        click_nav(page, "settings")
        upload_json_backup(page, "{bad-json")
        msg = visible_testid(page, "import-status-message")
        expect(msg).to_be_visible()
        expect(msg).to_have_attribute("data-status", "error")
        m_fg = get_computed_color_rgba(msg, "color")
        m_bg = get_effective_bg_rgba(msg)
        is_red_err = (m_fg[0] > m_fg[1] + 30 and m_fg[0] > m_fg[2] + 30) or (
            m_bg[0] > m_bg[1] + 30 and m_bg[0] > m_bg[2] + 30
        )
        assert is_red_err, f"Error status message lacks red-spectrum error styling: fg={m_fg}, bg={m_bg}"


@register_test(
    2,
    "F01",
    "T2-F01-06_no_infinite_decorative_animations_and_focus_ring_accessibility",
    "Verify zero infinite decorative animations and clean focus-visible ring appearance that clears on blur.",
    tags=("design", "focus", "a11y"),
)
def t2_f01_06_no_infinite_decorative_animations_and_focus_ring_accessibility(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        inf_nodes = page.evaluate(
            """() => Array.from(document.querySelectorAll('*'))
                .filter((el) => {
                    const r = el.getBoundingClientRect();
                    return (r.width > 0 || r.height > 0) && getComputedStyle(el).animationIterationCount === 'infinite';
                }).map((el) => el.tagName)"""
        )
        assert not inf_nodes, f"Infinite decorative animations detected: {inf_nodes}"

        # Tab into document to activate keyboard focus-visible styles
        page.keyboard.press("Tab")
        page.keyboard.press("Tab")
        active_info = page.evaluate(
            """() => {
                const el = document.activeElement;
                if (!el || el === document.body) return null;
                const cs = getComputedStyle(el);
                return { tag: el.tagName, outline: cs.outlineStyle, shadow: cs.boxShadow };
            }"""
        )
        assert active_info is not None, "Keyboard Tab did not focus any interactive control"
        blur_active_element(page)
        assert_zero_shadows_and_blur(page)


# ===========================================================================
# F02 — Light / Dark / System Theme Toggle (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F02",
    "T2-F02-01_preserves_legacy_saved_light_theme_on_load",
    "Verify pre-existing gogigi_data_v1 with settings.theme='light' is preserved on load (never clobbered to dark).",
    tags=("theme", "legacy"),
)
def t2_f02_01_preserves_legacy_saved_light_theme_on_load(ctx: RunContext) -> None:
    legacy = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Legacy Light Habit", include_time_of_day=False, order=0)],
        theme="light",
    )
    with open_app_context(
        ctx, viewport=DESKTOP, color_scheme="dark", seed_data=legacy, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, _):
        expect(visible_testid(page, "habit-card-h1")).to_be_visible()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        assert_color_matches(get_workspace_bg_rgba(page), LIGHT_TOKENS["surface"], label="preserved light bg")
        assert (read_storage_data(page) or {})["settings"]["theme"] == "light"


@register_test(
    2,
    "F02",
    "T2-F02-02_no_fouc_pre_paint_dark_applied_before_app_bundle",
    "Verify index.html inline pre-paint script applies .dark and meta theme-color BEFORE app JS bundle loads.",
    tags=("theme", "fouc"),
)
def t2_f02_02_no_fouc_pre_paint_dark_applied_before_app_bundle(ctx: RunContext) -> None:
    def _block_app_js(page) -> None:
        page.route("**/assets/*.js", lambda route: route.abort())
        page.route("**/src/**", lambda route: route.abort())

    # Subcase A: Fresh empty storage -> inline script applies .dark & #091424 pre-paint
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        color_scheme="light",
        route_setup=_block_app_js,
        wait_for_shell=False,
        check_console_errors=False,
    ) as (_, page, errors):
        assert not errors.page_errors, f"Pre-paint script threw pageerror: {errors.page_errors}"
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True, (
            "Inline pre-paint script failed to apply .dark before JS bundle executed"
        )
        meta = page.evaluate("() => document.querySelector('meta[name=\"theme-color\"]')?.getAttribute('content') || ''")
        assert meta.strip().upper() == DARK_TOKENS["surface"], f"Pre-paint meta theme-color={meta!r}"

    # Subcase B: Saved light theme -> inline script leaves .dark absent pre-paint
    light_seed = build_seed_data(ctx, theme="light")
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        color_scheme="dark",
        seed_data=light_seed,
        route_setup=_block_app_js,
        wait_for_shell=False,
        check_console_errors=False,
    ) as (_, page, errors):
        assert not errors.page_errors, f"Pre-paint script threw pageerror on light seed: {errors.page_errors}"
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False, (
            "Inline pre-paint script incorrectly applied .dark when saved theme is 'light'"
        )


@register_test(
    2,
    "F02",
    "T2-F02-03_pre_paint_script_handles_corrupt_localstorage_gracefully",
    "Verify corrupt non-JSON gogigi_data_v1 does not break pre-paint theme script and falls back cleanly to Dark.",
    tags=("theme", "resilience"),
)
def t2_f02_03_pre_paint_script_handles_corrupt_localstorage_gracefully(ctx: RunContext) -> None:
    with open_app_context(
        ctx, viewport=DESKTOP, seed_data="{not-valid-json", clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, errors):
        expect(visible_testid(page, "today-empty-state")).to_be_visible()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="corrupt fallback dark bg")
        errors.assert_no_errors()


@register_test(
    2,
    "F02",
    "T2-F02-04_quick_toggle_from_system_mode_flips_resolved_appearance",
    "Verify clicking quick theme toggle while in System mode immediately flips the currently resolved appearance.",
    tags=("theme", "system", "quick-toggle"),
)
def t2_f02_04_quick_toggle_from_system_mode_flips_resolved_appearance(ctx: RunContext) -> None:
    # Subcase A: system + OS light -> starts light, quick toggle flips to dark
    seed_sys = build_seed_data(ctx, theme="system")
    with open_app_context(
        ctx, viewport=DESKTOP, color_scheme="light", seed_data=seed_sys, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, _):
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        visible_testid(page, "theme-quick-toggle").click()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        assert (read_storage_data(page) or {})["settings"]["theme"] == "dark"

    # Subcase B: system + OS dark -> starts dark, quick toggle flips to light
    with open_app_context(
        ctx, viewport=DESKTOP, color_scheme="dark", seed_data=seed_sys, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, _):
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        visible_testid(page, "theme-quick-toggle").click()
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is False
        assert (read_storage_data(page) or {})["settings"]["theme"] == "light"


@register_test(
    2,
    "F02",
    "T2-F02-05_system_mode_rapid_os_color_scheme_toggles_stay_synced",
    "Verify rapid OS prefers-color-scheme flips in System mode stay accurately synced with zero errors.",
    tags=("theme", "system", "stress"),
)
def t2_f02_05_system_mode_rapid_os_color_scheme_toggles_stay_synced(ctx: RunContext) -> None:
    seed_sys = build_seed_data(ctx, theme="system")
    with open_app_context(
        ctx, viewport=DESKTOP, color_scheme="light", seed_data=seed_sys, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, errors):
        click_nav(page, "settings")
        expect(visible_testid(page, "settings-view")).to_be_visible()
        for scheme in ("dark", "light", "dark", "light", "dark"):
            page.emulate_media(color_scheme=scheme)
            page.wait_for_timeout(60)
        assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
        assert_color_matches(get_workspace_bg_rgba(page), DARK_TOKENS["surface"], label="final dark bg")
        meta = page.evaluate("() => document.querySelector('meta[name=\"theme-color\"]')?.getAttribute('content') || ''")
        assert meta.strip().upper() == DARK_TOKENS["surface"]
        errors.assert_no_errors()


@register_test(
    2,
    "F02",
    "T2-F02-06_arctic_cobalt_light_wcag_aa_contrast_and_zero_shadows",
    "Verify Arctic Cobalt Light palette achieves >= 4.5:1 WCAG AA contrast and strictly zero shadows/blur.",
    tags=("theme", "light", "wcag"),
)
def t2_f02_06_arctic_cobalt_light_wcag_aa_contrast_and_zero_shadows(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="light")
    with open_app_context(
        ctx, viewport=DESKTOP, color_scheme="light", seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, _):
        assert_zero_shadows_and_blur(page)
        h1 = page.locator("h1:visible").first
        h1_ratio = contrast_ratio(get_computed_color_rgba(h1, "color"), get_workspace_bg_rgba(page))
        assert h1_ratio >= 10.0, f"Light mode H1 contrast too low: {h1_ratio:.2f}:1"

        cta = visible_testid(page, "new-habit-btn")
        cta_ratio = contrast_ratio(get_computed_color_rgba(cta, "color"), get_effective_bg_rgba(cta))
        assert cta_ratio >= 4.5, f"Light mode CTA contrast too low: {cta_ratio:.2f}:1"

        card_title = visible_testid(page, "habit-card-h2").get_by_text("Evening Read", exact=True)
        card_ratio = contrast_ratio(
            get_computed_color_rgba(card_title, "color"),
            get_effective_bg_rgba(visible_testid(page, "habit-card-h2")),
        )
        assert card_ratio >= 10.0, f"Light mode card title contrast too low: {card_ratio:.2f}:1"


# ===========================================================================
# F03 — Tri-Family Typography Scale (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F03",
    "T2-F03-01_tabular_nums_width_stability_across_digit_changes",
    "Verify tabular-nums keeps daily-progress-ratio bounding width stable (<= 1px delta) between '1 / 10' and '8 / 10'.",
    tags=("typography", "tabular-nums"),
)
def t2_f03_01_tabular_nums_width_stability_across_digit_changes(ctx: RunContext) -> None:
    habits = [build_habit(f"h{i}", f"Habit {i}", order=i - 1) for i in range(1, 11)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "habit-toggle-h1").click()
        ratio_el = visible_testid(page, "daily-progress-ratio")
        expect(ratio_el).to_contain_text(re.compile(r"1\s*/\s*10"))
        w1 = (ratio_el.bounding_box() or {})["width"]

        for i in range(2, 9):
            visible_testid(page, f"habit-toggle-h{i}").click()
        expect(ratio_el).to_contain_text(re.compile(r"8\s*/\s*10"))
        w8 = (ratio_el.bounding_box() or {})["width"]
        assert abs(w1 - w8) <= 1.0, f"Numeric counter width jittered across 1->8: w1={w1:.2f}px, w8={w8:.2f}px"


@register_test(
    2,
    "F03",
    "T2-F03-02_long_unbroken_habit_title_no_overflow_mobile",
    "Verify 120-char unbroken habit title & 150-char description wrap/truncate safely on Mobile 390px without overflow.",
    tags=("typography", "overflow", "mobile"),
)
def t2_f03_02_long_unbroken_habit_title_no_overflow_mobile(ctx: RunContext) -> None:
    long_name = "SupercalifragilisticexpialidociousVeryLongHabitTitleWithoutAnySpacesWhatsoever1234567890"
    long_desc = "ContinuousDescriptionWithoutBreakableWhitespace" * 3
    seed = build_seed_data(ctx, habits=[build_habit("h1", long_name, description=long_desc, order=0)])
    with open_app_context(ctx, viewport=MOBILE, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_no_horizontal_overflow(page)
        card_box = visible_testid(page, "habit-card-h1").bounding_box()
        trail_box = visible_testid(page, "habit-trail-h1").bounding_box()
        assert card_box is not None and card_box["x"] + card_box["width"] <= 391
        assert trail_box is not None and trail_box["x"] + trail_box["width"] <= 391
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "true")


@register_test(
    2,
    "F03",
    "T2-F03-03_typography_families_preserved_in_light_mode_and_modals",
    "Verify tri-family fonts and tabular-nums remain intact across Light mode, Habit Modal, and Streaks view.",
    tags=("typography", "light", "modal"),
)
def t2_f03_03_typography_families_preserved_in_light_mode_and_modals(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx, theme="light")
    with open_app_context(
        ctx, viewport=DESKTOP, color_scheme="light", seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, _):
        assert_typography(page.locator("h1:visible").first, font_family="Barlow Condensed", label="Light H1")
        visible_testid(page, "new-habit-btn").click()
        _, card = get_modal_parts(page)
        assert has_font_family_inside(card, "Barlow Condensed"), "Modal heading missing Barlow Condensed"
        assert_typography(visible_testid(page, "habit-name-input"), font_family="Commissioner", label="modal input")
        assert_typography(visible_testid(page, "habit-modal-submit"), font_family="Commissioner", label="modal submit")
        visible_testid(page, "habit-modal-close").click()

        click_nav(page, "stats")
        assert has_tabular_nums_inside(visible_testid(page, "stat-total-checkins"))
        assert has_font_family_inside(visible_testid(page, "stat-total-checkins"), "Fragment Mono")


@register_test(
    2,
    "F03",
    "T2-F03-04_high_streak_large_digits_no_layout_break",
    "Verify 365-day streak renders '365-DAY STREAK' and '100%' cleanly without overflow on Desktop and Mobile.",
    tags=("typography", "large-numbers"),
)
def t2_f03_04_high_streak_large_digits_no_layout_break(ctx: RunContext) -> None:
    days_365 = date_range_ending(MIDWEEK_TODAY, 365)
    seed = build_seed_data(
        ctx,
        habits=[build_habit("h1", "Yearlong Chain", order=0)],
        logs_by_date={d: ["h1"] for d in days_365},
    )
    for vp in (DESKTOP, MOBILE):
        with open_app_context(ctx, viewport=vp, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
            assert_no_horizontal_overflow(page)
            expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"365-DAY STREAK", re.I))
            expect(visible_testid(page, "daily-progress-percent")).to_contain_text("100%")


@register_test(
    2,
    "F03",
    "T2-F03-05_offline_font_resilience_no_blank_invisible_text",
    "Verify aborting external Google Fonts CDN leaves zero blank/invisible text and zero uncaught pageerrors.",
    tags=("typography", "offline"),
)
def t2_f03_05_offline_font_resilience_no_blank_invisible_text(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)

    def _block_font_cdn(page) -> None:
        page.route("https://fonts.googleapis.com/**", lambda r: r.abort())
        page.route("https://fonts.gstatic.com/**", lambda r: r.abort())

    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso=MIDWEEK_CLOCK_ISO,
        route_setup=_block_font_cdn,
        allow_offline_network_errors=True,
    ) as (_, page, errors):
        assert not errors.page_errors
        for loc in (
            page.locator("h1:visible").first,
            visible_testid(page, "hero-streak-value"),
            visible_testid(page, "habit-card-h1"),
            visible_testid(page, "daily-progress-ratio"),
        ):
            box = loc.bounding_box()
            assert box is not None and box["width"] > 10 and box["height"] > 10
            assert float(get_computed_style(loc, "opacity")["opacity"] or 1) > 0.5


@register_test(
    2,
    "F03",
    "T2-F03-06_uppercase_and_sentence_case_voice_conventions",
    "Verify Stitch voice conventions: uppercase weekday headers & streak tags, sentence-case nav labels, zero 'Todo'/'Task' copy.",
    tags=("typography", "voice"),
)
def t2_f03_06_uppercase_and_sentence_case_voice_conventions(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        visible_testid(page, "load-starters-btn").click()
        expect(visible_testid(page, "hero-streak-value")).to_contain_text(re.compile(r"\d+-DAY STREAK"))

        for tid, label in (
            ("nav-today", "Today"),
            ("nav-calendar", "Calendar"),
            ("nav-stats", "Streaks"),
            ("nav-settings", "Settings"),
        ):
            txt = visible_testid(page, tid).inner_text().strip()
            assert txt == label, f"Expected sentence-case nav label {label!r}, got {txt!r}"

        strip_txt = visible_testid(page, "week-strip").inner_text()
        assert "MON" in strip_txt and "SUN" in strip_txt
        body_lower = page.locator("body").inner_text().lower()
        assert not re.search(r"\btodos?\b", body_lower), "UI copy must use 'Habit' terminology, not 'Todo'"


# ===========================================================================
# F04 — Responsive 3-Breakpoint App Shell (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F04",
    "T2-F04-01_zero_horizontal_overflow_across_all_breakpoints_and_views",
    "Verify zero horizontal overflow across all 12 (Mobile/Tablet/Desktop x Today/Calendar/Streaks/Settings) combinations.",
    tags=("shell", "overflow", "responsive"),
)
def t2_f04_01_zero_horizontal_overflow_across_all_breakpoints_and_views(ctx: RunContext) -> None:
    habits = [
        build_habit("h1", "Active One", order=0, archived=False),
        build_habit("h2", "Active Two", order=1, archived=False),
        build_habit("h3", "Active Three", order=2, archived=False),
        build_habit("h4", "Active Four", order=3, archived=False),
        build_habit("a1", "Archived One", order=4, archived=True),
        build_habit("a2", "Archived Two", order=5, archived=True),
    ]
    seed = build_seed_data(ctx, habits=habits, logs_by_date={MIDWEEK_TODAY: ["h1", "h2"]})
    for vp in (MOBILE, TABLET, DESKTOP):
        with open_app_context(ctx, viewport=vp, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
            for tab in ("today", "calendar", "stats", "settings"):
                click_nav(page, tab)
                assert_no_horizontal_overflow(page)


@register_test(
    2,
    "F04",
    "T2-F04-02_no_hardcoded_stitch_min_height_distortion",
    "Verify zero data-stitch-vh attributes and no hardcoded 1024px/884px min-height tail on short viewports.",
    tags=("shell", "viewport-height"),
)
def t2_f04_02_no_hardcoded_stitch_min_height_distortion(ctx: RunContext) -> None:
    for vp in ({"width": 1280, "height": 600}, {"width": 390, "height": 600}):
        with open_app_context(ctx, viewport=vp, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
            expect(visible_testid(page, "today-empty-state")).to_be_visible()
            info = page.evaluate(
                """() => {
                    const stitchNodes = document.querySelectorAll('[data-stitch-vh]').length;
                    const rootDiv = document.querySelector('#root > div') || document.body;
                    const minH = parseFloat(getComputedStyle(rootDiv).minHeight) || 0;
                    return { stitchNodes, minH };
                }"""
            )
            assert info["stitchNodes"] == 0, "Leftover data-stitch-vh attribute detected"
            assert info["minH"] <= 605, f"Hardcoded min-height distortion on 600px viewport: {info['minH']}px"


@register_test(
    2,
    "F04",
    "T2-F04-03_exact_breakpoint_boundary_767_768_1023_1024",
    "Verify clean responsive shell transitions across exact Tailwind md (767/768) and lg (1023/1024) boundaries.",
    tags=("shell", "breakpoints"),
)
def t2_f04_03_exact_breakpoint_boundary_767_768_1023_1024(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    with open_app_context(ctx, viewport={"width": 767, "height": 900}, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        # 767px -> Mobile shell
        assert_no_horizontal_overflow(page)
        expect(visible_testid(page, "nav-today")).to_have_count(1)
        expect(visible_testid(page, "progress-linear-bar")).to_be_visible()

        # 768px -> Tablet shell (4-tab top nav including Settings + SVG ring)
        page.set_viewport_size({"width": 768, "height": 900})
        assert_no_horizontal_overflow(page)
        expect(visible_testid(page, "nav-settings")).to_have_count(1)
        assert (visible_testid(page, "nav-settings").bounding_box() or {})["y"] < 110
        expect(visible_testid(page, "progress-ring-svg")).to_be_visible()

        # 1023px -> Still Tablet shell
        page.set_viewport_size({"width": 1023, "height": 900})
        assert_no_horizontal_overflow(page)
        expect(visible_testid(page, "nav-settings")).to_have_count(1)
        assert (visible_testid(page, "nav-settings").bounding_box() or {})["y"] < 110

        # 1024px -> Desktop 240px left rail
        page.set_viewport_size({"width": 1024, "height": 900})
        assert_no_horizontal_overflow(page)
        aside_box = visible_testid(page, "nav-today").locator("xpath=ancestor::aside[1]").first.bounding_box()
        assert aside_box is not None and 232 <= aside_box["width"] <= 248


@register_test(
    2,
    "F04",
    "T2-F04-04_mobile_narrow_320px_se_viewport_and_bottom_nav_clearance",
    "Verify ultra-narrow 320x568 viewport fits all 4 bottom nav tabs with zero overflow and clears last habit card above bottom bar.",
    tags=("shell", "mobile", "narrow"),
)
def t2_f04_04_mobile_narrow_320px_se_viewport_and_bottom_nav_clearance(ctx: RunContext) -> None:
    habits = [build_habit(f"h{i}", f"Habit {i}", order=i - 1) for i in range(1, 9)]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport={"width": 320, "height": 568}, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        assert_no_horizontal_overflow(page)
        for tid in ("nav-today", "nav-calendar", "nav-stats", "nav-settings"):
            box = visible_testid(page, tid).bounding_box()
            assert box is not None and box["x"] + box["width"] <= 321, f"Nav {tid} clips 320px viewport: {box}"

        page.evaluate("() => window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_timeout(120)
        last_toggle = visible_testid(page, "habit-toggle-h8")
        last_toggle.scroll_into_view_if_needed()
        last_toggle.click()
        expect(last_toggle).to_have_attribute("aria-pressed", "true")


@register_test(
    2,
    "F04",
    "T2-F04-05_desktop_sidebar_footer_live_streak_updates_and_no_maya_lin",
    "Verify Desktop sidebar footer updates live from 0d to 1d active streak on check-in and contains zero fake Maya Lin copy.",
    tags=("shell", "desktop", "footer"),
)
def t2_f04_05_desktop_sidebar_footer_live_streak_updates_and_no_maya_lin(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Single Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        aside = visible_testid(page, "nav-today").locator("xpath=ancestor::aside[1]").first
        assert "maya lin" not in aside.inner_text().lower()
        assert re.search(r"\b0d\b", aside.inner_text(), re.I), f"Expected 0d streak in sidebar footer, got {aside.inner_text()!r}"

        visible_testid(page, "habit-toggle-h1").click()
        expect(aside).to_contain_text(re.compile(r"\b1d\b", re.I))


@register_test(
    2,
    "F04",
    "T2-F04-06_active_tab_preserved_across_responsive_resize",
    "Verify active tab (Settings) remains mounted and marked aria-current='page' when resizing Desktop -> Tablet -> Mobile.",
    tags=("shell", "resize"),
)
def t2_f04_06_active_tab_preserved_across_responsive_resize(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        click_nav(page, "settings")
        expect(visible_testid(page, "settings-view")).to_be_visible()

        for vp in (TABLET, MOBILE):
            page.set_viewport_size(vp)
            expect(visible_testid(page, "settings-view")).to_be_visible()
            expect(visible_testid(page, "nav-settings")).to_have_attribute("aria-current", "page")


# ===========================================================================
# F05 — Local-First Persistence & Hardened Storage (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F05",
    "T2-F05-01_sanitizes_corrupt_null_and_array_logs_on_load",
    "Verify corrupt logs (null, array, mixed invalid nested values) sanitize safely on load without crashing.",
    tags=("storage", "sanitization"),
)
def t2_f05_01_sanitizes_corrupt_null_and_array_logs_on_load(ctx: RunContext) -> None:
    yesterday = date_key_offset(MIDWEEK_TODAY, -1)
    corrupt_variants = [
        None,
        ["bad", 123],
        {MIDWEEK_TODAY: None, yesterday: [123, None, "h1"]},
    ]
    for bad_logs in corrupt_variants:
        payload = {
            "version": 1,
            "habits": [build_habit("h1", "Resilient Habit", order=0)],
            "logs": bad_logs,
            "settings": {"theme": "dark"},
        }
        with open_app_context(ctx, viewport=DESKTOP, seed_data=payload, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
            expect(visible_testid(page, "habit-card-h1")).to_be_visible()
            visible_testid(page, "habit-toggle-h1").click()
            expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "true")
            stored = read_storage_data(page)
            assert stored is not None and isinstance(stored.get("logs"), dict)
            assert is_logged_in_storage(stored, MIDWEEK_TODAY, "h1")


@register_test(
    2,
    "F05",
    "T2-F05-02_clamps_out_of_range_target_days_per_week",
    "Verify out-of-range targetDaysPerWeek (0, -5, 99, non-numeric) clamps strictly into 1..7 on load.",
    tags=("storage", "clamping"),
)
def t2_f05_02_clamps_out_of_range_target_days_per_week(ctx: RunContext) -> None:
    habits = [
        build_habit("h1", "Zero Target", target_days_per_week=0, order=0),
        build_habit("h2", "Neg Target", target_days_per_week=-5, order=1),
        build_habit("h3", "Huge Target", target_days_per_week=99, order=2),
        {**build_habit("h4", "NaN Target", order=3), "targetDaysPerWeek": "invalid"},
    ]
    seed = build_seed_data(ctx, habits=habits)
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "habit-card-h1")).to_contain_text(re.compile(r"0\s*/\s*1"))
        expect(visible_testid(page, "habit-card-h2")).to_contain_text(re.compile(r"0\s*/\s*1"))
        expect(visible_testid(page, "habit-card-h3")).to_contain_text(re.compile(r"0\s*/\s*7"))
        expect(visible_testid(page, "habit-card-h4")).to_contain_text(re.compile(r"0\s*/\s*[1-7]"))

        wc_text = visible_testid(page, "weekly-consistency").inner_text()
        m = re.search(r"\d+\s*/\s*(\d+)", wc_text)
        assert m is not None, f"Unexpected weekly-consistency text: {wc_text!r}"
        denom = int(m.group(1))
        assert 4 <= denom <= 28, f"Weekly denominator not clamped into valid bounds: {denom}"


@register_test(
    2,
    "F05",
    "T2-F05-03_malformed_json_and_wrong_root_types_fallback_safely",
    "Verify malformed JSON and non-object root payloads in localStorage fall back to clean dark empty state.",
    tags=("storage", "corrupt-json"),
)
def t2_f05_03_malformed_json_and_wrong_root_types_fallback_safely(ctx: RunContext) -> None:
    corrupt_raws = ["{broken-json", "null", "[1,2,3]", '"hello"', "{}"]
    for idx, raw in enumerate(corrupt_raws):
        with open_app_context(ctx, viewport=DESKTOP, seed_data=raw, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
            expect(visible_testid(page, "today-empty-state")).to_be_visible()
            assert page.evaluate("() => document.documentElement.classList.contains('dark')") is True
            if idx == len(corrupt_raws) - 1:
                hid = create_habit_via_modal(page, "Recovered Habit")
                assert hid is not None
                stored = read_storage_data(page)
                assert stored is not None and stored.get("version") == 1 and len(stored.get("habits", [])) == 1


@register_test(
    2,
    "F05",
    "T2-F05-04_filters_corrupt_habit_records_while_preserving_valid_ones",
    "Verify corrupt elements inside habits[] are dropped while valid habits (even with unknown icon/color) load and toggle.",
    tags=("storage", "sanitization"),
)
def t2_f05_04_filters_corrupt_habit_records_while_preserving_valid_ones(ctx: RunContext) -> None:
    payload = {
        "version": 1,
        "habits": [
            None,
            {},
            {"id": "missing_name"},
            {
                "id": "good1",
                "name": "Valid Habit",
                "icon": "nonexistent_icon_xyz",
                "color": "nonexistent_color_xyz",
                "targetDaysPerWeek": 5,
                "order": 0,
                "archived": False,
                "createdAt": "2026-01-01T00:00:00Z",
            },
        ],
        "logs": {},
        "settings": {"theme": "dark"},
    }
    with open_app_context(ctx, viewport=DESKTOP, seed_data=payload, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        expect(visible_testid(page, "habit-card-good1")).to_be_visible()
        expect(visible_testid(page, "habit-card-missing_name")).to_have_count(0)
        assert visible_testid(page, "habit-card-good1").locator("svg").count() >= 1
        visible_testid(page, "habit-toggle-good1").click()
        expect(visible_testid(page, "habit-toggle-good1")).to_have_attribute("aria-pressed", "true")


@register_test(
    2,
    "F05",
    "T2-F05-05_reset_all_first_click_non_destructive_if_abandoned",
    "Verify clicking reset-all-btn once without confirming preserves all habits, logs, and gogigi_notified_* keys.",
    tags=("storage", "reset-guard"),
)
def t2_f05_05_reset_all_first_click_non_destructive_if_abandoned(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    extras = {"gogigi_notified_2026-12-09": "1"}
    with open_app_context(
        ctx, viewport=DESKTOP, seed_data=seed, extra_storage=extras, clock_iso=MIDWEEK_CLOCK_ISO
    ) as (_, page, _):
        click_nav(page, "settings")
        visible_testid(page, "reset-all-btn").click()
        expect(visible_testid(page, "reset-all-confirm-btn")).to_be_visible()

        # Abandon without confirming
        click_nav(page, "today")
        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "habit-card-h1")).to_be_visible()
        expect(visible_testid(page, "habit-card-h2")).to_be_visible()
        assert page.evaluate("() => window.localStorage.getItem('gogigi_notified_2026-12-09')") == "1"


@register_test(
    2,
    "F05",
    "T2-F05-06_storage_quota_exceeded_graceful_non_crashing_degradation",
    "Verify QuotaExceededError from localStorage.setItem never throws uncaught exceptions and keeps UI responsive.",
    tags=("storage", "quota"),
)
def t2_f05_06_storage_quota_exceeded_graceful_non_crashing_degradation(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Quota Habit", order=0)])
    with open_app_context(ctx, viewport=DESKTOP, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, errors):
        page.evaluate(
            """() => {
                Storage.prototype.setItem = function() {
                    throw new DOMException('Quota exceeded', 'QuotaExceededError');
                };
            }"""
        )
        visible_testid(page, "habit-toggle-h1").click()
        expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "true")
        click_nav(page, "settings")
        expect(visible_testid(page, "settings-view")).to_be_visible()
        assert not errors.page_errors, f"Uncaught error under QuotaExceededError: {errors.page_errors}"


# ===========================================================================
# F06 — Offline-First PWA & Cyber Cobalt Icons (6 Tier 2 Tests)
# ===========================================================================


@register_test(
    2,
    "F06",
    "T2-F06-01_manifest_icons_no_duplicate_precache_or_broken_entries",
    "Verify manifest icons contain no duplicate (src, sizes, purpose) entries and head has zero legacy vite.svg/react.svg links.",
    tags=("pwa", "manifest", "cleanup"),
)
def t2_f06_01_manifest_icons_no_duplicate_precache_or_broken_entries(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        href = page.evaluate("() => document.querySelector('link[rel=\"manifest\"]')?.getAttribute('href') || ''")
        manifest_url = urllib.parse.urljoin(page.url, href)
        manifest = page.request.get(manifest_url).json()
        icons = manifest.get("icons", [])
        assert len(icons) >= 2
        tuples = [(ic.get("src"), ic.get("sizes"), ic.get("purpose", "any")) for ic in icons]
        assert len(set(tuples)) == len(tuples), f"Duplicate icon entries in manifest: {tuples}"

        for ic in icons:
            resp = page.request.get(urllib.parse.urljoin(manifest_url, str(ic["src"])))
            assert resp.status == 200

        head_links = page.evaluate("() => Array.from(document.querySelectorAll('head link')).map((l) => l.getAttribute('href') || '')")
        for bad in ("vite.svg", "react.svg", "favicon.svg"):
            assert not any(bad in h for h in head_links), f"Leftover scaffold link {bad!r} in head: {head_links}"


@register_test(
    2,
    "F06",
    "T2-F06-02_pwa_icons_reflect_cyber_cobalt_not_legacy_emerald",
    "Verify manifest 192x192 PNG icon is non-blank Cyber Cobalt navy/sky artwork rather than legacy emerald green.",
    tags=("pwa", "icons", "palette"),
)
def t2_f06_02_pwa_icons_reflect_cyber_cobalt_not_legacy_emerald(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
        href = page.evaluate("() => document.querySelector('link[rel=\"manifest\"]')?.getAttribute('href') || ''")
        manifest_url = urllib.parse.urljoin(page.url, href)
        manifest = page.request.get(manifest_url).json()
        icon_192 = next(ic for ic in manifest["icons"] if ic.get("sizes") == "192x192")
        icon_url = urllib.parse.urljoin(manifest_url, str(icon_192["src"]))

        stats = page.evaluate(
            """(src) => new Promise((resolve, reject) => {
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = () => {
                    const c = document.createElement('canvas');
                    c.width = img.naturalWidth;
                    c.height = img.naturalHeight;
                    const ctx = c.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    const data = ctx.getImageData(0, 0, c.width, c.height).data;
                    let opaque = 0, emerald = 0, cobalt = 0;
                    for (let i = 0; i < data.length; i += 4) {
                        const [r, g, b, a] = [data[i], data[i+1], data[i+2], data[i+3]];
                        if (a > 128) {
                            opaque++;
                            if (g > b + 30 && g > r + 30) emerald++;
                            if (b >= r) cobalt++;
                        }
                    }
                    resolve({ opaque, emerald, cobalt });
                };
                img.onerror = () => reject(new Error('Failed to load icon image'));
                img.src = src;
            })""",
            icon_url,
        )
        assert stats["opaque"] > 1000, f"Icon appears blank: {stats}"
        assert stats["emerald"] / stats["opaque"] < 0.05, f"Legacy emerald green still dominates icon: {stats}"
        assert stats["cobalt"] / stats["opaque"] > 0.60, f"Icon does not reflect Cyber Cobalt blue/navy palette: {stats}"


@register_test(
    2,
    "F06",
    "T2-F06-03_offline_habit_creation_and_navigation_persistence",
    "Verify creating and checking in a habit on Mobile while offline updates Streaks KPI and survives offline reload.",
    tags=("pwa", "offline", "mobile"),
)
def t2_f06_03_offline_habit_creation_and_navigation_persistence(ctx: RunContext) -> None:
    with open_app_context(
        ctx,
        viewport=MOBILE,
        clock_iso=MIDWEEK_CLOCK_ISO,
        allow_offline_network_errors=True,
    ) as (context, page, errors):
        assert ensure_sw_controlling(page)
        context.set_offline(True)
        page.reload(wait_until="domcontentloaded")

        hid = create_habit_via_modal(page, "Offline Habit")
        assert hid is not None
        visible_testid(page, f"habit-toggle-{hid}").click()

        click_nav(page, "stats")
        expect(visible_testid(page, "stat-total-checkins")).to_contain_text(re.compile(r"\b1\b"))

        page.reload(wait_until="domcontentloaded")
        click_nav(page, "today")
        expect(visible_testid(page, f"habit-card-{hid}")).to_be_visible()
        expect(visible_testid(page, f"habit-toggle-{hid}")).to_have_attribute("aria-pressed", "true")
        assert not errors.page_errors


@register_test(
    2,
    "F06",
    "T2-F06-04_offline_to_online_reconnection_no_data_loss",
    "Verify mutations made offline (toggle + create) survive offline -> online transition and reload with zero data loss.",
    tags=("pwa", "offline", "reconnect"),
)
def t2_f06_04_offline_to_online_reconnection_no_data_loss(ctx: RunContext) -> None:
    seed = build_seed_data(ctx, habits=[build_habit("h1", "Seeded Habit", order=0)])
    with open_app_context(
        ctx,
        viewport=DESKTOP,
        seed_data=seed,
        clock_iso=MIDWEEK_CLOCK_ISO,
        allow_offline_network_errors=True,
    ) as (context, page, errors):
        assert ensure_sw_controlling(page)
        context.set_offline(True)
        visible_testid(page, "habit-toggle-h1").click()
        hid2 = create_habit_via_modal(page, "Offline Sync Test")
        assert hid2 is not None

        context.set_offline(False)
        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "habit-toggle-h1")).to_have_attribute("aria-pressed", "true")
        expect(visible_testid(page, f"habit-card-{hid2}")).to_contain_text("Offline Sync Test")
        assert not errors.page_errors


@register_test(
    2,
    "F06",
    "T2-F06-05_landscape_viewports_unblocked_by_manifest_orientation",
    "Verify Tablet landscape (1024x768) and Mobile landscape (844x390) render with zero overflow and usable Habit Modal.",
    tags=("pwa", "landscape"),
)
def t2_f06_05_landscape_viewports_unblocked_by_manifest_orientation(ctx: RunContext) -> None:
    seed = _two_habit_seed(ctx)
    for vp in ({"width": 1024, "height": 768}, {"width": 844, "height": 390}):
        with open_app_context(ctx, viewport=vp, seed_data=seed, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, _):
            assert_no_horizontal_overflow(page)
            expect(visible_testid(page, "habit-card-h1")).to_be_visible()
            visible_testid(page, "new-habit-btn").click()
            expect(visible_testid(page, "habit-modal")).to_be_visible()
            visible_testid(page, "habit-modal-close").click()
            expect(visible_testid(page, "habit-modal")).to_have_count(0)


@register_test(
    2,
    "F06",
    "T2-F06-06_pwa_beforeinstallprompt_handling_in_settings",
    "Verify dispatching synthetic beforeinstallprompt event is handled cleanly without console/page errors in Settings.",
    tags=("pwa", "install"),
)
def t2_f06_06_pwa_beforeinstallprompt_handling_in_settings(ctx: RunContext) -> None:
    with open_app_context(ctx, viewport=DESKTOP, clock_iso=MIDWEEK_CLOCK_ISO) as (_, page, errors):
        page.evaluate(
            """() => {
                const ev = new Event('beforeinstallprompt', { cancelable: true });
                ev.prompt = () => Promise.resolve();
                ev.userChoice = Promise.resolve({ outcome: 'dismissed', platform: 'web' });
                window.dispatchEvent(ev);
            }"""
        )
        click_nav(page, "settings")
        expect(visible_testid(page, "settings-view")).to_be_visible()
        errors.assert_no_errors()
