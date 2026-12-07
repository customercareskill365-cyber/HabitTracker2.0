"""Opaque-box Playwright helpers, design token maps, seeders, and assertions for GOGIGI E2E."""

from __future__ import annotations

import datetime as dt
import json
import math
import re
from contextlib import contextmanager
from dataclasses import dataclass, field
from typing import Any, Callable, Iterator

from pathlib import Path
from playwright.sync_api import Browser, BrowserContext, Locator, Page, expect


@dataclass
class RunContext:
    browser: Browser
    base_url: str
    timeout_ms: int = 10_000
    screenshots_dir: Path | None = None
    _schema_cache: Any = field(default=None, repr=False)

STORAGE_KEY = "gogigi_data_v1"

MOBILE: dict[str, int] = {"width": 390, "height": 844}
TABLET: dict[str, int] = {"width": 768, "height": 1024}
DESKTOP: dict[str, int] = {"width": 1280, "height": 1024}

# Fixed mid-week Wednesday timestamp (UTC) so current week ALWAYS contains past, today, and future
# dates under both Monday-start and Sunday-start configurations.
MIDWEEK_CLOCK_ISO = "2026-12-09T14:00:00Z"
MIDWEEK_TODAY = "2026-12-09"

HABIT_COLORS: tuple[str, ...] = (
    "emerald",
    "coral",
    "sky",
    "amber",
    "rose",
    "teal",
    "indigo",
    "lime",
)

HABIT_ICONS: tuple[str, ...] = (
    "meditation",
    "book",
    "droplets",
    "dumbbell",
    "brain",
    "moon",
    "sparkles",
    "footprints",
    "yoga",
    "journal",
    "nutrition",
    "code",
    "music",
    "coffee",
    "sun",
    "heart",
    "flame",
    "leaf",
    "target",
    "zap",
    "vitamins",
    "language",
    "finance",
    "cleaning",
    "cycling",
)

TIME_OF_DAY_OPTIONS: tuple[tuple[str, str], ...] = (
    ("morning", "Morning"),
    ("afternoon", "Afternoon"),
    ("evening", "Evening"),
    ("night", "Night"),
    ("all-day", "All Day"),
)

# Exact 37 Cyber Cobalt Dark hex tokens from PROJECT.md § Interface Contracts §1
DARK_TOKENS: dict[str, str] = {
    "surface-container-lowest": "#040E1E",
    "surface": "#091424",
    "background": "#091424",
    "surface-dim": "#091424",
    "surface-container-low": "#111C2C",
    "surface-container": "#152030",
    "surface-container-high": "#202A3B",
    "surface-container-highest": "#2B3547",
    "surface-bright": "#2F3A4B",
    "on-surface": "#D8E3FA",
    "on-background": "#D8E3FA",
    "on-surface-variant": "#BDC8D1",
    "outline": "#87929A",
    "outline-variant": "#3E484F",
    "surface-variant": "#3E484F",
    "primary": "#8ED5FF",
    "on-primary": "#00354A",
    "primary-container": "#38BDF8",
    "on-primary-container": "#004965",
    "secondary": "#BDF4FF",
    "on-secondary": "#00363D",
    "secondary-container": "#00E3FD",
    "on-secondary-container": "#00616D",
    "tertiary": "#A1D2FF",
    "on-tertiary": "#003351",
    "tertiary-container": "#5CB9FF",
    "on-tertiary-container": "#00486F",
    "neon-cobalt": "#0284C7",
    "neon-sky": "#00A3FF",
    "neon-ice": "#E0F2FE",
    "error": "#FFB4AB",
    "on-error": "#690005",
    "error-container": "#93000A",
    "on-error-container": "#FFDAD6",
    "inverse-surface": "#D8E3FA",
    "inverse-on-surface": "#263142",
    "inverse-primary": "#00668A",
}

# Exact Arctic Cobalt Light hex tokens from PROJECT.md § Interface Contracts §1
LIGHT_TOKENS: dict[str, str] = {
    "surface-container-lowest": "#E6EFFA",
    "surface": "#F3F7FC",
    "background": "#F3F7FC",
    "surface-dim": "#F3F7FC",
    "surface-container-low": "#ECF2FA",
    "surface-container": "#FFFFFF",
    "surface-container-high": "#E4EEF9",
    "surface-container-highest": "#D4E4F7",
    "surface-bright": "#D9E8F8",
    "on-surface": "#091424",
    "on-background": "#091424",
    "on-surface-variant": "#3B4C63",
    "outline": "#5B6E87",
    "outline-variant": "#B8C7DA",
    "surface-variant": "#B8C7DA",
    "primary": "#00668A",
    "on-primary": "#FFFFFF",
    "primary-container": "#0369A1",
    "on-primary-container": "#FFFFFF",
    "secondary": "#00616D",
    "on-secondary": "#FFFFFF",
    "secondary-container": "#0891B2",
    "on-secondary-container": "#FFFFFF",
    "tertiary": "#0369A1",
    "on-tertiary": "#FFFFFF",
    "tertiary-container": "#0EA5E9",
    "on-tertiary-container": "#002C44",
    "neon-cobalt": "#0284C7",
    "neon-sky": "#0080C9",
    "neon-ice": "#0C4A6E",
    "error": "#BA1A1A",
    "on-error": "#FFFFFF",
    "error-container": "#FFDAD6",
    "on-error-container": "#690005",
    "inverse-surface": "#152030",
    "inverse-on-surface": "#D8E3FA",
    "inverse-primary": "#8ED5FF",
}

# Verbatim Canonical data-testid Registry from PROJECT.md § Interface Contracts §4
STATIC_TESTIDS: frozenset[str] = frozenset(
    {
        # Navigation
        "nav-today",
        "nav-calendar",
        "nav-stats",
        "nav-settings",
        # Global Actions
        "new-habit-btn",
        "theme-quick-toggle",
        "reminder-banner",
        "reminder-banner-dismiss",
        # Today Workspace
        "hero-streak-banner",
        "hero-streak-value",
        "hero-remaining-text",
        "weekly-consistency",
        "week-strip",
        "week-prev-btn",
        "week-next-btn",
        "week-today-btn",
        "daily-progress-percent",
        "daily-progress-ratio",
        "progress-ring-svg",
        "progress-linear-bar",
        "top-habit-streak-card",
        "remaining-focus-card",
        "filter-all",
        "filter-remaining",
        "filter-completed",
        "today-empty-state",
        "load-starters-btn",
        "filter-empty-state",
        # Habit Modal
        "habit-modal",
        "habit-name-input",
        "habit-desc-input",
        "habit-time-select",
        *(f"habit-target-{n}" for n in range(1, 8)),
        *(f"habit-color-{c}" for c in HABIT_COLORS),
        *(f"habit-icon-{i}" for i in HABIT_ICONS),
        "habit-modal-close",
        "habit-modal-cancel",
        "habit-modal-submit",
        "habit-archive-btn",
        "habit-delete-btn",
        "habit-delete-confirm-btn",
        # Calendar View
        "calendar-view",
        "calendar-month-label",
        "calendar-prev-month",
        "calendar-next-month",
        "calendar-today-btn",
        "calendar-filter-all",
        "calendar-day-detail",
        # Streaks View
        "stats-view",
        "stat-total-checkins",
        "stat-best-streak",
        "stat-30d-avg",
        "archived-habits-section",
        # Settings View
        "settings-view",
        "theme-option-dark",
        "theme-option-light",
        "theme-option-system",
        "week-start-mon",
        "week-start-sun",
        "reminder-toggle",
        "reminder-time-input",
        "reminder-permission-warning",
        "export-json-btn",
        "import-json-input",
        "import-confirm-btn",
        "import-cancel-btn",
        "import-status-message",
        "reset-all-btn",
        "reset-all-confirm-btn",
    }
)

DYNAMIC_TESTID_PATTERNS: tuple[str, ...] = (
    r"^week-day-\d{4}-\d{2}-\d{2}$",
    r"^habit-(card|toggle|trail|up|down|edit)-.+$",
    r"^calendar-filter-.+$",
    r"^calendar-day-\d{4}-\d{2}-\d{2}$",
    r"^calendar-detail-toggle-.+$",
    r"^stat-habit-.+$",
    r"^archive-(restore|delete|delete-confirm)-.+$",
)


# ---------------------------------------------------------------------------
# Color Math, Normalization & WCAG Contrast Helpers
# ---------------------------------------------------------------------------


def hex_to_rgb(hex_str: str) -> tuple[int, int, int]:
    """Convert '#RRGGBB' or '#RGB' hex color into (r, g, b) integers 0..255."""
    s = hex_str.strip().lstrip("#")
    if len(s) == 3:
        s = "".join(ch * 2 for ch in s)
    if len(s) != 6:
        raise ValueError(f"Invalid hex color: {hex_str!r}")
    return int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)


def _linear_to_srgb_byte(val: float) -> int:
    clamped = max(0.0, min(1.0, val))
    if clamped <= 0.0031308:
        srgb = 12.92 * clamped
    else:
        srgb = 1.055 * (clamped ** (1.0 / 2.4)) - 0.055
    return int(round(max(0.0, min(1.0, srgb)) * 255.0))


def _oklab_to_rgb(L: float, a: float, b: float) -> tuple[int, int, int]:
    """Exact Björn Ottosson inverse Oklab -> linear sRGB -> sRGB (0..255)."""
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b

    l3 = l_ * l_ * l_
    m3 = m_ * m_ * m_
    s3 = s_ * s_ * s_

    r_lin = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3
    g_lin = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3
    b_lin = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3
    return (
        _linear_to_srgb_byte(r_lin),
        _linear_to_srgb_byte(g_lin),
        _linear_to_srgb_byte(b_lin),
    )


def _parse_alpha(token: str) -> float:
    t = token.strip()
    if t.endswith("%"):
        return max(0.0, min(1.0, float(t[:-1]) / 100.0))
    return max(0.0, min(1.0, float(t)))


def parse_css_color(css_str: str) -> tuple[int, int, int, float]:
    """Parse CSS color string (hex, rgb, rgba, color(srgb ...), oklab, oklch, transparent)."""
    raw = css_str.strip().lower()
    if raw in ("transparent", "none", ""):
        return (0, 0, 0, 0.0)
    if raw.startswith("#"):
        r, g, b = hex_to_rgb(raw)
        return (r, g, b, 1.0)

    # rgb() / rgba() (comma-separated or CSS4 space/slash syntax)
    m_rgb = re.match(r"^rgba?\((.+)\)$", raw)
    if m_rgb:
        inner = m_rgb.group(1).strip()
        alpha = 1.0
        if "/" in inner:
            channels_str, alpha_str = inner.split("/", 1)
            alpha = _parse_alpha(alpha_str)
            parts = [p for p in re.split(r"[\s,]+", channels_str.strip()) if p]
        else:
            parts = [p for p in re.split(r"[\s,]+", inner) if p]
            if len(parts) == 4:
                alpha = _parse_alpha(parts[3])
                parts = parts[:3]
        if len(parts) == 3:
            rgb = []
            for p in parts:
                if p.endswith("%"):
                    rgb.append(int(round(float(p[:-1]) * 2.55)))
                else:
                    rgb.append(int(round(float(p))))
            return (rgb[0], rgb[1], rgb[2], alpha)

    # color(srgb r g b [/ a])
    m_srgb = re.match(r"^color\(\s*srgb\s+(.+)\)$", raw)
    if m_srgb:
        inner = m_srgb.group(1).strip()
        alpha = 1.0
        if "/" in inner:
            inner, alpha_str = inner.split("/", 1)
            alpha = _parse_alpha(alpha_str)
        parts = [float(p) for p in inner.split()]
        if len(parts) == 3:
            return (
                int(round(max(0.0, min(1.0, parts[0])) * 255.0)),
                int(round(max(0.0, min(1.0, parts[1])) * 255.0)),
                int(round(max(0.0, min(1.0, parts[2])) * 255.0)),
                alpha,
            )

    # oklab(L a b [/ a])
    m_oklab = re.match(r"^oklab\((.+)\)$", raw)
    if m_oklab:
        inner = m_oklab.group(1).strip()
        alpha = 1.0
        if "/" in inner:
            inner, alpha_str = inner.split("/", 1)
            alpha = _parse_alpha(alpha_str)
        parts = inner.split()
        if len(parts) == 3:
            L = float(parts[0][:-1]) / 100.0 if parts[0].endswith("%") else float(parts[0])
            a = float(parts[1][:-1]) * 0.004 if parts[1].endswith("%") else float(parts[1])
            b = float(parts[2][:-1]) * 0.004 if parts[2].endswith("%") else float(parts[2])
            r, g, b_ch = _oklab_to_rgb(L, a, b)
            return (r, g, b_ch, alpha)

    # oklch(L C h [/ a])
    m_oklch = re.match(r"^oklch\((.+)\)$", raw)
    if m_oklch:
        inner = m_oklch.group(1).strip()
        alpha = 1.0
        if "/" in inner:
            inner, alpha_str = inner.split("/", 1)
            alpha = _parse_alpha(alpha_str)
        parts = inner.split()
        if len(parts) == 3:
            L = float(parts[0][:-1]) / 100.0 if parts[0].endswith("%") else float(parts[0])
            C = float(parts[1][:-1]) * 0.004 if parts[1].endswith("%") else float(parts[1])
            h_str = parts[2]
            if h_str == "none":
                h_deg = 0.0
            elif h_str.endswith("rad"):
                h_deg = math.degrees(float(h_str[:-3]))
            elif h_str.endswith("turn"):
                h_deg = float(h_str[:-4]) * 360.0
            elif h_str.endswith("deg"):
                h_deg = float(h_str[:-3])
            else:
                h_deg = float(h_str)
            h_rad = math.radians(h_deg)
            r, g, b_ch = _oklab_to_rgb(L, C * math.cos(h_rad), C * math.sin(h_rad))
            return (r, g, b_ch, alpha)

    raise ValueError(f"Unsupported CSS color format: {css_str!r}")


def resolve_color_via_canvas(page: Page, css_str: str) -> tuple[int, int, int, float]:
    """Use browser 1x1 canvas pixel readout to normalize any CSS Color 4 syntax to RGBA."""
    res = page.evaluate(
        """(rawColor) => {
            const c = document.createElement('canvas');
            c.width = 1;
            c.height = 1;
            const ctx = c.getContext('2d');
            if (!ctx) return null;
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = 'rgba(0, 0, 0, 0)';
            ctx.fillStyle = rawColor;
            ctx.fillRect(0, 0, 1, 1);
            const d = ctx.getImageData(0, 0, 1, 1).data;
            return [d[0], d[1], d[2], d[3] / 255];
        }""",
        css_str,
    )
    if not res:
        return parse_css_color(css_str)
    return (int(res[0]), int(res[1]), int(res[2]), float(res[3]))


def _to_rgba(color: str | tuple[int, int, int] | tuple[int, int, int, float], page: Page | None = None) -> tuple[int, int, int, float]:
    if isinstance(color, tuple):
        if len(color) == 3:
            return (color[0], color[1], color[2], 1.0)
        return (color[0], color[1], color[2], float(color[3]))
    try:
        return parse_css_color(color)
    except ValueError:
        if page is not None:
            return resolve_color_via_canvas(page, color)
        raise


def color_matches(
    actual: str | tuple[int, int, int, float],
    expected_hex: str,
    *,
    expected_alpha: float | None = None,
    tolerance: int = 3,
    alpha_tolerance: float = 0.15,
    page: Page | None = None,
) -> bool:
    """Return True if actual CSS color matches expected hex (and optional alpha) within tolerance."""
    r, g, b, a = _to_rgba(actual, page=page)
    er, eg, eb = hex_to_rgb(expected_hex)
    if expected_alpha is None and a < 0.05:
        return False
    rgb_ok = abs(r - er) <= tolerance and abs(g - eg) <= tolerance and abs(b - eb) <= tolerance
    if expected_alpha is not None:
        return rgb_ok and abs(a - expected_alpha) <= alpha_tolerance
    return rgb_ok


def assert_color_matches(
    actual: str | tuple[int, int, int, float],
    expected_hex: str,
    *,
    expected_alpha: float | None = None,
    tolerance: int = 3,
    alpha_tolerance: float = 0.15,
    page: Page | None = None,
    label: str = "color",
) -> None:
    """Assert actual CSS color or RGBA matches expected_hex within channel tolerance."""
    r, g, b, a = _to_rgba(actual, page=page)
    er, eg, eb = hex_to_rgb(expected_hex)
    assert color_matches(
        (r, g, b, a),
        expected_hex,
        expected_alpha=expected_alpha,
        tolerance=tolerance,
        alpha_tolerance=alpha_tolerance,
    ), (
        f"{label} mismatch: got rgba({r}, {g}, {b}, {a:.2f}) from {actual!r}, "
        f"expected {expected_hex} rgb({er}, {eg}, {eb})"
        + (f" alpha≈{expected_alpha}" if expected_alpha is not None else "")
    )


def relative_luminance(color: str | tuple[int, int, int] | tuple[int, int, int, float]) -> float:
    """Compute WCAG 2.1 relative luminance for an sRGB color."""
    r, g, b, _ = _to_rgba(color)

    def _chan(c: int) -> float:
        v = c / 255.0
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4

    return 0.2126 * _chan(r) + 0.7152 * _chan(g) + 0.0722 * _chan(b)


def contrast_ratio(
    color_a: str | tuple[int, int, int] | tuple[int, int, int, float],
    color_b: str | tuple[int, int, int] | tuple[int, int, int, float],
) -> float:
    """Compute WCAG 2.1 contrast ratio between two sRGB colors."""
    la = relative_luminance(color_a)
    lb = relative_luminance(color_b)
    hi, lo = (la, lb) if la >= lb else (lb, la)
    return (hi + 0.05) / (lo + 0.05)


def get_effective_bg_rgba(locator: Locator) -> tuple[int, int, int, float]:
    """Walk ancestors until a non-transparent backgroundColor is found and normalize via canvas."""
    res = locator.evaluate(
        """(el) => {
            const c = document.createElement('canvas');
            c.width = 1;
            c.height = 1;
            const ctx = c.getContext('2d');
            const toRgba = (raw) => {
                if (!raw || raw === 'transparent' || raw === 'rgba(0, 0, 0, 0)') return [0, 0, 0, 0];
                ctx.clearRect(0, 0, 1, 1);
                ctx.fillStyle = 'rgba(0, 0, 0, 0)';
                ctx.fillStyle = raw;
                ctx.fillRect(0, 0, 1, 1);
                const d = ctx.getImageData(0, 0, 1, 1).data;
                return [d[0], d[1], d[2], d[3] / 255];
            };
            let cur = el;
            while (cur) {
                const bg = getComputedStyle(cur).backgroundColor;
                const rgba = toRgba(bg);
                if (rgba[3] > 0.01) return rgba;
                cur = cur.parentElement;
            }
            return [255, 255, 255, 1];
        }"""
    )
    return (int(res[0]), int(res[1]), int(res[2]), float(res[3]))


def get_computed_color_rgba(locator: Locator, css_prop: str = "color") -> tuple[int, int, int, float]:
    """Resolve any computed CSS color property on locator via an in-page 1x1 canvas."""
    res = locator.evaluate(
        """(el, prop) => {
            const raw = getComputedStyle(el)[prop];
            if (!raw || raw === 'transparent' || raw === 'rgba(0, 0, 0, 0)') return [0, 0, 0, 0];
            const c = document.createElement('canvas');
            c.width = 1;
            c.height = 1;
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = raw;
            ctx.fillRect(0, 0, 1, 1);
            const d = ctx.getImageData(0, 0, 1, 1).data;
            return [d[0], d[1], d[2], d[3] / 255];
        }""",
        css_prop,
    )
    return (int(res[0]), int(res[1]), int(res[2]), float(res[3]))


def get_computed_style(locator: Locator, *props: str) -> dict[str, str]:
    """Return a dict of requested getComputedStyle camelCase properties for locator."""
    return locator.evaluate(
        """(el, propNames) => {
            const cs = getComputedStyle(el);
            const out = {};
            for (const p of propNames) out[p] = cs[p] ?? '';
            return out;
        }""",
        list(props),
    )


def get_workspace_bg_rgba(page: Page) -> tuple[int, int, int, float]:
    """Resolve the effective main workspace background color (<main> or root app surface)."""
    res = page.evaluate(
        """() => {
            const c = document.createElement('canvas');
            c.width = 1;
            c.height = 1;
            const ctx = c.getContext('2d');
            const toRgba = (raw) => {
                if (!raw || raw === 'transparent' || raw === 'rgba(0, 0, 0, 0)') return [0, 0, 0, 0];
                ctx.clearRect(0, 0, 1, 1);
                ctx.fillStyle = raw;
                ctx.fillRect(0, 0, 1, 1);
                const d = ctx.getImageData(0, 0, 1, 1).data;
                return [d[0], d[1], d[2], d[3] / 255];
            };
            const candidates = [
                document.querySelector('main'),
                document.querySelector('#root > div'),
                document.body,
                document.documentElement,
            ];
            for (const start of candidates) {
                let cur = start;
                while (cur) {
                    const rgba = toRgba(getComputedStyle(cur).backgroundColor);
                    if (rgba[3] > 0.01) return rgba;
                    cur = cur.parentElement;
                }
            }
            return [0, 0, 0, 0];
        }"""
    )
    return (int(res[0]), int(res[1]), int(res[2]), float(res[3]))


# ---------------------------------------------------------------------------
# Strict :visible Contract Selectors & Widget Helpers
# ---------------------------------------------------------------------------


def visible_testid(page: Page, tid: str) -> Locator:
    """Return strict locator matching visible elements with exact data-testid."""
    return page.locator(f'[data-testid="{tid}"]:visible')


def visible_testid_first(page: Page, tid: str) -> Locator:
    """Return first visible element with exact data-testid."""
    return page.locator(f'[data-testid="{tid}"]:visible').first


def testid(page: Page, tid: str) -> Locator:
    """Return locator matching exact data-testid (including hidden inputs like file upload)."""
    return page.locator(f'[data-testid="{tid}"]')


def click_nav(page: Page, tab: str) -> None:
    """Click a visible navigation tab ('today'|'calendar'|'stats'|'settings') and assert active."""
    nav = visible_testid(page, f"nav-{tab}")
    expect(nav).to_have_count(1)
    nav.click()
    expect(nav).to_have_attribute("aria-current", "page")


def is_switch_checked(locator: Locator) -> bool:
    """Detect boolean state of a switch/checkbox regardless of <button role=switch> or <input>."""
    return bool(
        locator.evaluate(
            """(el) => {
                if (el.tagName === 'INPUT') return Boolean(el.checked);
                const ariaChecked = el.getAttribute('aria-checked');
                if (ariaChecked !== null) return ariaChecked === 'true';
                const ariaPressed = el.getAttribute('aria-pressed');
                if (ariaPressed !== null) return ariaPressed === 'true';
                const dataState = el.getAttribute('data-state');
                if (dataState !== null) return dataState === 'checked' || dataState === 'on';
                const nested = el.querySelector('input[type="checkbox"]');
                if (nested) return Boolean(nested.checked);
                return false;
            }"""
        )
    )


def set_switch_checked(locator: Locator, desired: bool) -> None:
    """Toggle switch/checkbox only if its current state differs from desired."""
    if is_switch_checked(locator) != desired:
        locator.click()


def get_habit_card_ids(page: Page) -> list[str]:
    """Return visible rendered habit IDs in DOM order by reading habit-card-<id> attributes."""
    return page.evaluate(
        """() => {
            const cards = Array.from(document.querySelectorAll('[data-testid^="habit-card-"]'));
            const ids = [];
            for (const el of cards) {
                const rect = el.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                    const tid = el.getAttribute('data-testid') || '';
                    ids.push(tid.slice('habit-card-'.length));
                }
            }
            return ids;
        }"""
    )


def get_modal_parts(page: Page) -> tuple[Locator, Locator]:
    """Return (backdrop_locator, dialog_card_locator) resilient to testid placement."""
    modal = visible_testid(page, "habit-modal")
    expect(modal).to_be_visible()
    is_overlay = modal.evaluate(
        """(el) => {
            const r = el.getBoundingClientRect();
            return r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.9;
        }"""
    )
    if is_overlay:
        # Modal testid is on the full-screen backdrop; inner card is the direct container with form/inputs.
        card = modal.locator(":scope > div, :scope > form, :scope > section").first
        return modal, card
    backdrop = modal.locator("xpath=..")
    return backdrop, modal


def dismiss_modal_backdrop(page: Page) -> None:
    """Click the dimmed outer backdrop outside the inner modal dialog card."""
    _, card = get_modal_parts(page)
    box = card.bounding_box()
    assert box is not None, "Habit modal card bounding box missing"
    # Choose a point strictly outside the dialog card bounding box
    if box["y"] > 20:
        click_x, click_y = 10, 10
    elif box["x"] > 20:
        click_x, click_y = 10, max(10, int(box["y"] + 20))
    else:
        click_x, click_y = 10, 10
    page.mouse.click(click_x, click_y)


# ---------------------------------------------------------------------------
# Date Key Math (Local Calendar, Zero UTC Drift)
# ---------------------------------------------------------------------------


def date_key_offset(base_key: str, delta_days: int) -> str:
    """Shift a 'YYYY-MM-DD' date key by delta_days."""
    d = dt.date.fromisoformat(base_key) + dt.timedelta(days=delta_days)
    return d.isoformat()


def date_range_ending(end_key: str, count: int) -> list[str]:
    """Return `count` consecutive YYYY-MM-DD keys ending on `end_key` (oldest -> newest)."""
    return [date_key_offset(end_key, -(count - 1 - i)) for i in range(count)]


def week_keys_for_date(date_key: str, week_start: str = "mon") -> list[str]:
    """Return the 7 YYYY-MM-DD date keys of the week containing `date_key`."""
    d = dt.date.fromisoformat(date_key)
    py_wd = d.weekday()  # Mon=0 .. Sun=6
    if week_start == "sun":
        offset = (py_wd + 1) % 7
    else:
        offset = py_wd
    start = d - dt.timedelta(days=offset)
    return [(start + dt.timedelta(days=i)).isoformat() for i in range(7)]


def get_browser_today_key(page: Page) -> str:
    """Evaluate browser local YYYY-MM-DD directly from new Date() inside page."""
    return str(
        page.evaluate(
            """() => {
                const d = new Date();
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
            }"""
        )
    )


# ---------------------------------------------------------------------------
# Opaque-Box Storage Schema Discovery & Seeding
# ---------------------------------------------------------------------------


@dataclass(frozen=True)
class AppSchema:
    """Empirically discovered black-box localStorage representation for gogigi_data_v1."""

    logs_format: str = "date_to_map"  # 'date_to_map' | 'date_to_list' | 'habit_to_map' | 'habit_to_list'
    week_start_mon: Any = "mon"
    week_start_sun: Any = "sun"
    reminder_enabled_key: str = "reminderEnabled"
    reminder_time_key: str = "reminderTime"
    default_settings: dict[str, Any] = field(default_factory=dict)


DEFAULT_SCHEMA = AppSchema(
    logs_format="date_to_map",
    week_start_mon="mon",
    week_start_sun="sun",
    reminder_enabled_key="reminderEnabled",
    reminder_time_key="reminderTime",
    default_settings={
        "theme": "dark",
        "weekStartsOn": "mon",
        "reminderEnabled": False,
        "reminderTime": "09:00",
    },
)

_SCHEMA_CACHE: dict[tuple[int, str], AppSchema] = {}


def get_app_schema(ctx: RunContext) -> AppSchema:
    """Discover gogigi_data_v1 shape via one-time opaque-box UI interaction (never reads src/)."""
    cache_key = (id(ctx.browser), ctx.base_url)
    if cache_key in _SCHEMA_CACHE:
        return _SCHEMA_CACHE[cache_key]

    context: BrowserContext | None = None
    try:
        context = ctx.browser.new_context(viewport=DESKTOP, color_scheme="dark", timezone_id="UTC")
        page = context.new_page()
        page.set_default_timeout(2_500)
        install_clock(page, MIDWEEK_CLOCK_ISO)
        install_notification_mock(page, initial_permission="granted")
        page.goto(ctx.base_url, wait_until="domcontentloaded")

        # Wait for shell to mount; if running against a minimal mock server, fall back safely
        btn = visible_testid(page, "new-habit-btn")
        btn.wait_for(state="visible", timeout=2_500)
        btn.click()
        visible_testid(page, "habit-name-input").fill("Schema Probe Habit")
        visible_testid(page, "habit-modal-submit").click()
        visible_testid(page, "habit-modal").wait_for(state="hidden", timeout=2_500)

        ids = get_habit_card_ids(page)
        assert ids, "Probe created habit did not render"
        hid = ids[0]
        visible_testid(page, f"habit-card-{hid}").click()
        page.wait_for_timeout(100)

        raw_after_toggle = page.evaluate(f"() => window.localStorage.getItem({json.dumps(STORAGE_KEY)})")
        data_after_toggle = json.loads(raw_after_toggle) if raw_after_toggle else {}

        # Detect logs representation
        logs_obj = data_after_toggle.get("logs", {})
        logs_format = "date_to_map"
        if isinstance(logs_obj, dict):
            if MIDWEEK_TODAY in logs_obj:
                val = logs_obj[MIDWEEK_TODAY]
                logs_format = "date_to_list" if isinstance(val, list) else "date_to_map"
            elif hid in logs_obj:
                val = logs_obj[hid]
                logs_format = "habit_to_list" if isinstance(val, list) else "habit_to_map"

        settings_before = dict(data_after_toggle.get("settings") or {})
        mon_val = settings_before.get("weekStartsOn", "mon")

        # Navigate to settings and flip week-start to Sunday and enable reminders
        visible_testid(page, "nav-settings").click()
        visible_testid(page, "week-start-sun").click()
        page.wait_for_timeout(100)
        raw_after_sun = page.evaluate(f"() => window.localStorage.getItem({json.dumps(STORAGE_KEY)})")
        data_after_sun = json.loads(raw_after_sun) if raw_after_sun else {}
        sun_val = (data_after_sun.get("settings") or {}).get("weekStartsOn", "sun")

        # Detect reminder keys
        rem_toggle = visible_testid(page, "reminder-toggle")
        set_switch_checked(rem_toggle, True)
        page.wait_for_timeout(100)
        raw_after_rem = page.evaluate(f"() => window.localStorage.getItem({json.dumps(STORAGE_KEY)})")
        settings_after_rem = (json.loads(raw_after_rem) if raw_after_rem else {}).get("settings") or {}

        rem_enabled_key = "reminderEnabled"
        for k, v in settings_after_rem.items():
            if "remind" in k.lower() and isinstance(v, bool) and v is True:
                rem_enabled_key = k
                break
        rem_time_key = "reminderTime"
        for k, v in settings_after_rem.items():
            if "remind" in k.lower() and "time" in k.lower() and isinstance(v, str):
                rem_time_key = k
                break

        schema = AppSchema(
            logs_format=logs_format,
            week_start_mon=mon_val,
            week_start_sun=sun_val,
            reminder_enabled_key=rem_enabled_key,
            reminder_time_key=rem_time_key,
            default_settings=settings_before,
        )
        _SCHEMA_CACHE[cache_key] = schema
        return schema
    except Exception:
        # Fallback for mock servers or pre-flight environments without the full React app
        return DEFAULT_SCHEMA
    finally:
        if context is not None:
            context.close()


def build_habit(
    habit_id: str,
    name: str,
    *,
    description: str | None = None,
    icon: str = "flame",
    color: str = "sky",
    target_days_per_week: int = 7,
    time_of_day: str | None = "morning",
    include_time_of_day: bool = True,
    order: int = 0,
    archived: bool = False,
    created_at: str = "2026-01-01T12:00:00.000Z",
) -> dict[str, Any]:
    """Construct a valid Habit object conforming to PROJECT.md §2."""
    obj: dict[str, Any] = {
        "id": habit_id,
        "name": name,
        "icon": icon,
        "color": color,
        "targetDaysPerWeek": target_days_per_week,
        "order": order,
        "archived": archived,
        "createdAt": created_at,
    }
    if description is not None:
        obj["description"] = description
    if include_time_of_day and time_of_day is not None:
        obj["timeOfDay"] = time_of_day
    return obj


def encode_logs(schema: AppSchema, logs_by_date: dict[str, list[str]]) -> dict[str, Any]:
    """Encode canonical {dateKey: [habitIds]} into the app's native storage logs format."""
    if schema.logs_format == "date_to_list":
        return {d: list(ids) for d, ids in logs_by_date.items() if ids}
    if schema.logs_format == "habit_to_list":
        out: dict[str, list[str]] = {}
        for d, ids in logs_by_date.items():
            for hid in ids:
                out.setdefault(hid, []).append(d)
        return out
    if schema.logs_format == "habit_to_map":
        out_m: dict[str, dict[str, bool]] = {}
        for d, ids in logs_by_date.items():
            for hid in ids:
                out_m.setdefault(hid, {})[d] = True
        return out_m
    # Default: date_to_map (Record<dateKey, Record<habitId, boolean>>)
    return {d: {hid: True for hid in ids} for d, ids in logs_by_date.items() if ids}


def build_seed_data(
    schema_or_ctx: AppSchema | RunContext,
    *,
    habits: list[dict[str, Any]] | None = None,
    logs_by_date: dict[str, list[str]] | None = None,
    theme: str = "dark",
    week_start: str = "mon",
    reminder_enabled: bool = False,
    reminder_time: str = "09:00",
    extra_settings: dict[str, Any] | None = None,
    version: int = 2,
) -> dict[str, Any]:
    """Build a valid gogigi_data_v1 seed payload adapted to detected app schema."""
    schema = (
        get_app_schema(schema_or_ctx)
        if isinstance(schema_or_ctx, RunContext)
        else schema_or_ctx
    )
    settings = dict(schema.default_settings)
    settings["theme"] = theme
    settings["weekStartsOn"] = schema.week_start_sun if week_start == "sun" else schema.week_start_mon
    settings[schema.reminder_enabled_key] = reminder_enabled
    settings[schema.reminder_time_key] = reminder_time
    if extra_settings:
        settings.update(extra_settings)

    return {
        "version": version,
        "habits": list(habits or []),
        "logs": encode_logs(schema, logs_by_date or {}),
        "settings": settings,
    }


def read_storage_data(page: Page, storage_key: str = STORAGE_KEY) -> dict[str, Any] | None:
    """Read and parse gogigi_data_v1 from browser localStorage."""
    raw = page.evaluate(f"() => window.localStorage.getItem({json.dumps(storage_key)})")
    if raw is None:
        return None
    return json.loads(raw)


def is_logged_in_storage(data: dict[str, Any] | None, date_key: str, habit_id: str) -> bool:
    """Check whether habit_id is marked completed on date_key in gogigi_data_v1 (schema-agnostic)."""
    if not isinstance(data, dict):
        return False
    logs = data.get("logs")
    if not isinstance(logs, dict):
        return False
    by_date = logs.get(date_key)
    if isinstance(by_date, list):
        return habit_id in by_date
    if isinstance(by_date, dict):
        return bool(by_date.get(habit_id))
    by_habit = logs.get(habit_id)
    if isinstance(by_habit, list):
        return date_key in by_habit
    if isinstance(by_habit, dict):
        return bool(by_habit.get(date_key))
    return False


def habit_exists_in_any_log(data: dict[str, Any] | None, habit_id: str) -> bool:
    """Return True if habit_id appears anywhere inside logs (for deletion-purge assertions)."""
    if not isinstance(data, dict):
        return False
    logs = data.get("logs")
    if not isinstance(logs, dict):
        return False
    if habit_id in logs:
        entry = logs[habit_id]
        if isinstance(entry, list) and len(entry) > 0:
            return True
        if isinstance(entry, dict) and any(entry.values()):
            return True
    for _, entry in logs.items():
        if isinstance(entry, list) and habit_id in entry:
            return True
        if isinstance(entry, dict) and entry.get(habit_id):
            return True
    return False


def week_start_matches(settings: dict[str, Any] | None, expected: str) -> bool:
    """Check settings.weekStartsOn matches 'mon' or 'sun' regardless of string vs numeric coding."""
    if not isinstance(settings, dict):
        return False
    val = settings.get("weekStartsOn")
    if expected == "sun":
        return val in ("sun", "sunday", 0, "0")
    return val in ("mon", "monday", 1, "1")


def seed_local_storage(
    page: Page,
    data: dict[str, Any] | str,
    *,
    storage_key: str = STORAGE_KEY,
    extra_keys: dict[str, str] | None = None,
) -> None:
    """One-shot sessionStorage-guarded IIFE seeding localStorage BEFORE pre-paint scripts.

    Never re-seeds across page.reload() or after Reset All clears localStorage.
    """
    raw_payload = data if isinstance(data, str) else json.dumps(data)
    extra_json = json.dumps(extra_keys or {})
    script = f"""(() => {{
        const GUARD = '__gogigi_e2e_seeded__';
        if (!window.sessionStorage.getItem(GUARD)) {{
            window.localStorage.setItem({json.dumps(storage_key)}, {json.dumps(raw_payload)});
            const extras = {extra_json};
            for (const [k, v] of Object.entries(extras)) {{
                window.localStorage.setItem(k, v);
            }}
            window.sessionStorage.setItem(GUARD, '1');
        }}
    }})();"""
    page.add_init_script(script)


# ---------------------------------------------------------------------------
# Clock & Notification Mocks
# ---------------------------------------------------------------------------

_RFC3339_TZ_RE = re.compile(r"(Z|[+-]\d{2}:\d{2})$")


def install_clock(page: Page, iso_with_tz: str) -> None:
    """Install Playwright deterministic clock requiring explicit RFC3339 timezone offset."""
    if not _RFC3339_TZ_RE.search(iso_with_tz):
        raise ValueError(
            f"install_clock requires explicit RFC3339 timezone offset (Z or ±HH:MM), got {iso_with_tz!r}"
        )
    page.clock.install(time=iso_with_tz)


def install_notification_mock(
    page: Page,
    *,
    initial_permission: str = "granted",
    request_result: str | None = None,
) -> None:
    """Install deterministic window.Notification mock via IIFE add_init_script.

    Supports initial_permission in {'granted', 'denied', 'default', 'unsupported'}.
    """
    if initial_permission == "unsupported":
        script = """(() => {
            try {
                Object.defineProperty(window, 'Notification', {
                    value: undefined,
                    writable: true,
                    configurable: true,
                });
                delete window.Notification;
            } catch (_) {
                window.Notification = undefined;
            }
        })();"""
        page.add_init_script(script)
        return

    resolved_req = request_result if request_result is not None else initial_permission
    script = f"""(() => {{
        const fired = [];
        let reqCount = 0;
        let perm = {json.dumps(initial_permission)};
        const reqResult = {json.dumps(resolved_req)};

        class MockNotification {{
            constructor(title, options) {{
                this.title = title;
                this.options = options || {{}};
                fired.push({{ title: String(title), options: options || {{}}, at: Date.now() }});
            }}
            close() {{}}
            static get permission() {{
                return perm;
            }}
            static requestPermission(cb) {{
                reqCount += 1;
                perm = reqResult;
                if (typeof cb === 'function') cb(perm);
                return Promise.resolve(perm);
            }}
        }}

        Object.defineProperty(window, 'Notification', {{
            value: MockNotification,
            writable: true,
            configurable: true,
        }});
        window.__gogigiFiredNotifications = fired;
        window.__gogigiGetNotifReqCount = () => reqCount;
    }})();"""
    page.add_init_script(script)


def get_fired_notifications(page: Page) -> list[dict[str, Any]]:
    """Return list of Notification payloads created via MockNotification."""
    return page.evaluate("() => window.__gogigiFiredNotifications || []")


def get_notification_request_count(page: Page) -> int:
    """Return number of Notification.requestPermission() invocations."""
    return int(page.evaluate("() => (window.__gogigiGetNotifReqCount ? window.__gogigiGetNotifReqCount() : 0)"))


# ---------------------------------------------------------------------------
# Console / PageError Tracking & Isolated Context Manager
# ---------------------------------------------------------------------------


class ConsoleErrorCollector:
    """Collects uncaught pageerror and console.error messages per isolated BrowserContext."""

    def __init__(self, page: Page, *, allow_offline_network_errors: bool = False) -> None:
        self.page_errors: list[str] = []
        self.console_errors: list[str] = []
        self.allow_offline_network_errors = allow_offline_network_errors

        page.on("pageerror", self._on_pageerror)
        page.on("console", self._on_console)

    def _on_pageerror(self, exc: Any) -> None:
        self.page_errors.append(str(exc))

    def _on_console(self, msg: Any) -> None:
        if msg.type != "error":
            return
        text = msg.text or ""
        if self.allow_offline_network_errors and any(
            token in text
            for token in (
                "ERR_INTERNET_DISCONNECTED",
                "Failed to load resource",
                "Failed to fetch",
                "net::ERR_",
            )
        ):
            return
        self.console_errors.append(text)

    def assert_no_errors(self) -> None:
        assert not self.page_errors, f"Uncaught pageerror(s): {self.page_errors}"
        assert not self.console_errors, f"Console error(s): {self.console_errors}"


@contextmanager
def open_app_context(
    ctx: RunContext,
    *,
    viewport: dict[str, int] = DESKTOP,
    color_scheme: str = "dark",
    reduced_motion: str = "no-preference",
    timezone_id: str = "UTC",
    seed_data: dict[str, Any] | str | None = None,
    extra_storage: dict[str, str] | None = None,
    clock_iso: str | None = None,
    notif_permission: str | None = None,
    notif_request_result: str | None = None,
    route_setup: Callable[[Page], None] | None = None,
    navigate: bool = True,
    wait_for_shell: bool = True,
    check_console_errors: bool = True,
    allow_offline_network_errors: bool = False,
) -> Iterator[tuple[BrowserContext, Page, ConsoleErrorCollector]]:
    """Open an isolated BrowserContext + Page with guaranteed teardown in finally."""
    context = ctx.browser.new_context(
        viewport=viewport,
        color_scheme=color_scheme,
        reduced_motion=reduced_motion,
        timezone_id=timezone_id,
        accept_downloads=True,
    )
    page = context.new_page()
    page.set_default_timeout(ctx.timeout_ms)
    errors = ConsoleErrorCollector(page, allow_offline_network_errors=allow_offline_network_errors)

    try:
        if clock_iso is not None:
            install_clock(page, clock_iso)
        if notif_permission is not None:
            install_notification_mock(
                page,
                initial_permission=notif_permission,
                request_result=notif_request_result,
            )
        if seed_data is not None or extra_storage is not None:
            if seed_data is not None:
                seed_local_storage(page, seed_data, extra_keys=extra_storage)
            else:
                # Seed only extra_storage keys without setting gogigi_data_v1
                extra_json = json.dumps(extra_storage or {})
                page.add_init_script(
                    f"""(() => {{
                        const GUARD = '__gogigi_e2e_extra_seeded__';
                        if (!window.sessionStorage.getItem(GUARD)) {{
                            for (const [k, v] of Object.entries({extra_json})) {{
                                window.localStorage.setItem(k, v);
                            }}
                            window.sessionStorage.setItem(GUARD, '1');
                        }}
                    }})();"""
                )
        if route_setup is not None:
            route_setup(page)

        if navigate:
            page.goto(ctx.base_url, wait_until="domcontentloaded")
            if wait_for_shell:
                expect(visible_testid(page, "nav-today")).to_have_count(1)

        yield context, page, errors

        if check_console_errors:
            errors.assert_no_errors()
    finally:
        context.close()


# ---------------------------------------------------------------------------
# Layout, Visual Invariant & Typography Assertions
# ---------------------------------------------------------------------------


def blur_active_element(page: Page) -> None:
    """Blur any focused DOM element so resting box-shadow checks ignore focus-visible rings."""
    page.evaluate(
        """() => {
            if (document.activeElement && typeof document.activeElement.blur === 'function') {
                document.activeElement.blur();
            }
        }"""
    )


def assert_no_horizontal_overflow(page: Page, *, tolerance_px: int = 1) -> None:
    """Assert document does not overflow viewport horizontally."""
    metrics = page.evaluate(
        """() => ({
            innerWidth: window.innerWidth,
            docScrollWidth: document.documentElement.scrollWidth,
            bodyScrollWidth: document.body ? document.body.scrollWidth : 0,
        })"""
    )
    limit = metrics["innerWidth"] + tolerance_px
    assert metrics["docScrollWidth"] <= limit and metrics["bodyScrollWidth"] <= limit, (
        f"Horizontal overflow detected: innerWidth={metrics['innerWidth']}, "
        f"docScrollWidth={metrics['docScrollWidth']}, bodyScrollWidth={metrics['bodyScrollWidth']}"
    )


def assert_zero_shadows_and_blur(
    page: Page,
    root_selector: str = "body",
    *,
    blur_first: bool = True,
) -> None:
    """Assert zero drop shadows and zero backdrop blur across all visible elements in root_selector."""
    if blur_first:
        blur_active_element(page)

    violations = page.evaluate(
        r"""(sel) => {
            const root = document.querySelector(sel) || document.body;
            const els = [root, ...root.querySelectorAll('*')];
            const bad = [];
            for (const el of els) {
                const rect = el.getBoundingClientRect();
                if (rect.width === 0 && rect.height === 0) continue;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden') continue;

                const bf = cs.backdropFilter || 'none';
                const wbf = cs.webkitBackdropFilter || 'none';
                if (bf !== 'none' || wbf !== 'none') {
                    bad.push({
                        tag: el.tagName,
                        tid: el.getAttribute('data-testid'),
                        issue: `backdropFilter=${bf} webkitBackdropFilter=${wbf}`,
                    });
                }

                const bs = cs.boxShadow || 'none';
                if (bs !== 'none') {
                    // Distinguish zero-blur zero-offset focus-visible ring on activeElement
                    const isFocused = el === document.activeElement;
                    const isPureRing = isFocused && /^((rgb|rgba|oklab|oklch|color)\([^)]+\)\s+)?0px\s+0px\s+0px\s+\d+(\.\d+)?px/.test(bs);
                    if (!isPureRing) {
                        bad.push({
                            tag: el.tagName,
                            tid: el.getAttribute('data-testid'),
                            issue: `boxShadow=${bs}`,
                        });
                    }
                }
                if (bad.length >= 10) break;
            }
            return bad;
        }""",
        root_selector,
    )
    assert not violations, f"Zero-shadow / zero-blur invariant violated: {violations}"


def assert_border_radius(
    locator: Locator,
    expected_px: float | None = None,
    *,
    tolerance: float = 1.0,
    min_px: float | None = None,
    label: str = "element",
) -> None:
    """Assert computed borderTopLeftRadius matches expected_px (±tolerance) or >= min_px."""
    info = locator.evaluate(
        """(el) => {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return {
                radius: parseFloat(cs.borderTopLeftRadius) || 0,
                width: r.width,
                height: r.height,
                raw: cs.borderTopLeftRadius,
            };
        }"""
    )
    val = float(info["radius"])
    if expected_px is not None:
        assert abs(val - expected_px) <= tolerance, (
            f"{label} border-radius={val}px ({info['raw']}), expected {expected_px}px ±{tolerance}px"
        )
    if min_px is not None:
        # Pill / circular elements may report 9999px or half of height/width
        half_min = min(float(info["width"]), float(info["height"])) / 2.0
        assert val >= min_px or (half_min > 0 and val >= half_min - 1.0), (
            f"{label} border-radius={val}px ({info['raw']}), expected pill/circle (>= {min_px}px or >= {half_min:.1f}px)"
        )


def assert_typography(
    locator: Locator,
    *,
    font_family: str | None = None,
    font_size_px: float | None = None,
    font_size_tolerance: float = 1.0,
    font_weight: int | None = None,
    tabular_nums: bool = False,
    label: str = "element",
) -> None:
    """Assert font family substring, size, weight, and optional tabular-nums."""
    styles = get_computed_style(
        locator, "fontFamily", "fontSize", "fontWeight", "fontVariantNumeric"
    )
    if font_family is not None:
        assert font_family.lower() in styles["fontFamily"].lower(), (
            f"{label} fontFamily={styles['fontFamily']!r} does not contain {font_family!r}"
        )
    if font_size_px is not None:
        actual_px = float(styles["fontSize"].replace("px", "") or 0)
        assert abs(actual_px - font_size_px) <= font_size_tolerance, (
            f"{label} fontSize={actual_px}px, expected {font_size_px}px ±{font_size_tolerance}px"
        )
    if font_weight is not None:
        actual_w = int(float(styles["fontWeight"] or 0))
        assert actual_w == font_weight, (
            f"{label} fontWeight={actual_w}, expected {font_weight}"
        )
    if tabular_nums:
        assert "tabular-nums" in styles["fontVariantNumeric"].lower(), (
            f"{label} fontVariantNumeric={styles['fontVariantNumeric']!r} lacks 'tabular-nums'"
        )


def has_tabular_nums_inside(locator: Locator) -> bool:
    """Return True if locator itself or a numeric descendant has font-variant-numeric: tabular-nums."""
    return bool(
        locator.evaluate(
            """(el) => {
                const check = (node) => (getComputedStyle(node).fontVariantNumeric || '').toLowerCase().includes('tabular-nums');
                if (check(el)) return true;
                for (const child of el.querySelectorAll('*')) {
                    if (/\\d/.test(child.textContent || '') && check(child)) return true;
                }
                return false;
            }"""
        )
    )


def has_font_family_inside(locator: Locator, family_substr: str) -> bool:
    """Return True if locator itself or a visible descendant uses font_family matching family_substr."""
    return bool(
        locator.evaluate(
            """(el, target) => {
                const needle = target.toLowerCase();
                if ((getComputedStyle(el).fontFamily || '').toLowerCase().includes(needle)) return true;
                for (const child of el.querySelectorAll('*')) {
                    const r = child.getBoundingClientRect();
                    if (r.width === 0 && r.height === 0) continue;
                    if ((getComputedStyle(child).fontFamily || '').toLowerCase().includes(needle)) return true;
                }
                return false;
            }""",
            family_substr,
        )
    )


def get_linear_progress_ratio(bar_locator: Locator) -> float:
    """Compute fill ratio (0.0..1.0) of Mobile progress-linear-bar whether testid is on track or fill."""
    return float(
        bar_locator.evaluate(
            """(el) => {
                const styleWidth = el.style && el.style.width ? el.style.width : '';
                if (styleWidth.endsWith('%')) {
                    return parseFloat(styleWidth) / 100;
                }
                const child = el.firstElementChild;
                if (child) {
                    const childStyleW = child.style && child.style.width ? child.style.width : '';
                    if (childStyleW.endsWith('%')) {
                        return parseFloat(childStyleW) / 100;
                    }
                    const trackW = el.getBoundingClientRect().width;
                    const fillW = child.getBoundingClientRect().width;
                    if (trackW > 0) return fillW / trackW;
                }
                const parentW = el.parentElement ? el.parentElement.getBoundingClientRect().width : 0;
                const elW = el.getBoundingClientRect().width;
                if (parentW > 0) return elW / parentW;
                return 0;
            }"""
        )
    )


def get_svg_ring_metrics(ring_svg: Locator) -> dict[str, float]:
    """Read circumference and stroke-dashoffset of the active progress circle inside progress-ring-svg."""
    return ring_svg.evaluate(
        """(svg) => {
            const circles = Array.from(svg.querySelectorAll('circle'));
            if (circles.length === 0) return { circumference: 0, dashoffset: 0, count: 0 };
            // Active progress circle is the one carrying stroke-dasharray (usually the 2nd circle)
            let active = circles.find((c) => {
                const da = c.getAttribute('stroke-dasharray') || getComputedStyle(c).strokeDasharray;
                return da && da !== 'none' && parseFloat(da) > 0;
            }) || circles[circles.length - 1];
            const r = parseFloat(active.getAttribute('r') || '50');
            const daAttr = active.getAttribute('stroke-dasharray') || getComputedStyle(active).strokeDasharray || '0';
            const circumference = parseFloat(daAttr) || (2 * Math.PI * r);
            const doAttr = active.getAttribute('stroke-dashoffset') || getComputedStyle(active).strokeDashoffset || '0';
            const dashoffset = parseFloat(doAttr) || 0;
            return { circumference, dashoffset, count: circles.length, radius: r };
        }"""
    )


# ---------------------------------------------------------------------------
# High-Level UI Action Helpers (Strictly Canonical data-testid Contract)
# ---------------------------------------------------------------------------


def create_habit_via_modal(
    page: Page,
    name: str,
    *,
    description: str | None = None,
    time_of_day: str | None = None,
    target: int | None = None,
    color: str | None = None,
    icon: str | None = None,
    submit: bool = True,
) -> str | None:
    """Open Habit Modal via new-habit-btn, fill fields, submit, and return newly created habit ID."""
    before_ids = set(get_habit_card_ids(page))
    visible_testid(page, "new-habit-btn").click()
    expect(visible_testid(page, "habit-modal")).to_be_visible()

    visible_testid(page, "habit-name-input").fill(name)
    if description is not None:
        visible_testid(page, "habit-desc-input").fill(description)
    if time_of_day is not None:
        sel = visible_testid(page, "habit-time-select")
        try:
            sel.select_option(value=time_of_day)
        except Exception:
            label_map = dict(TIME_OF_DAY_OPTIONS)
            sel.select_option(label=label_map.get(time_of_day, time_of_day))
    if target is not None:
        visible_testid(page, f"habit-target-{target}").click()
    if color is not None:
        visible_testid(page, f"habit-color-{color}").click()
    if icon is not None:
        visible_testid(page, f"habit-icon-{icon}").click()

    if not submit:
        return None

    visible_testid(page, "habit-modal-submit").click()
    expect(visible_testid(page, "habit-modal")).to_have_count(0)
    after_ids = get_habit_card_ids(page)
    new_ids = [hid for hid in after_ids if hid not in before_ids]
    return new_ids[-1] if new_ids else (after_ids[-1] if after_ids else None)


def upload_json_backup(
    page: Page,
    payload: dict[str, Any] | list[Any] | str | bytes,
    *,
    filename: str = "backup.json",
) -> None:
    """Feed an in-memory JSON payload into import-json-input (works even when visually hidden)."""
    if isinstance(payload, bytes):
        buf = payload
    elif isinstance(payload, str):
        buf = payload.encode("utf-8")
    else:
        buf = json.dumps(payload).encode("utf-8")
    testid(page, "import-json-input").set_input_files(
        {"name": filename, "mimeType": "application/json", "buffer": buf}
    )


def ensure_sw_controlling(page: Page, timeout_ms: int = 10_000) -> bool:
    """Wait for Service Worker activation and ensure navigator.serviceWorker.controller is active."""
    ready = page.evaluate(
        f"""() => new Promise((resolve) => {{
            if (!('serviceWorker' in navigator)) return resolve({{ supported: false, active: false, controlling: false }});
            const timer = setTimeout(() => resolve({{ supported: true, active: false, controlling: Boolean(navigator.serviceWorker.controller) }}), {timeout_ms});
            navigator.serviceWorker.ready.then((reg) => {{
                const sw = reg && reg.active;
                if (!sw) {{
                    clearTimeout(timer);
                    return resolve({{ supported: true, active: false, controlling: false }});
                }}
                if (sw.state === 'activated') {{
                    clearTimeout(timer);
                    return resolve({{ supported: true, active: true, controlling: Boolean(navigator.serviceWorker.controller) }});
                }}
                sw.addEventListener('statechange', () => {{
                    if (sw.state === 'activated') {{
                        clearTimeout(timer);
                        resolve({{ supported: true, active: true, controlling: Boolean(navigator.serviceWorker.controller) }});
                    }}
                }});
            }}).catch(() => {{
                clearTimeout(timer);
                resolve({{ supported: true, active: false, controlling: false }});
            }});
        }})"""
    )
    if not ready.get("active"):
        return False
    if not ready.get("controlling"):
        page.reload(wait_until="domcontentloaded")
        expect(visible_testid(page, "nav-today")).to_have_count(1)
        controlling = page.evaluate("() => Boolean(navigator.serviceWorker && navigator.serviceWorker.controller)")
        return bool(controlling)
    return True
