#!/usr/bin/env python3
"""CLI runner, Vite preview lifecycle manager, and screenshot matrix capturer for GOGIGI E2E."""

from __future__ import annotations

import argparse
import atexit
import collections
import os
import signal
import socket
import subprocess
import sys
import threading
import time
import traceback
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from playwright.sync_api import Browser, sync_playwright  # noqa: E402

from e2e.helpers import (  # noqa: E402
    DESKTOP,
    MOBILE,
    TABLET,
    build_habit,
    build_seed_data,
    date_range_ending,
    get_app_schema,
    install_clock,
    seed_local_storage,
    visible_testid,
)
from e2e.registry import (  # noqa: E402
    FEATURE_IDS,
    MIN_PER_FEATURE_T1_T2,
    MIN_TOTAL_TESTS,
    TIER_MIN_THRESHOLDS,
    RunContext,
    TestCase,
    filter_tests,
    load_all_tests,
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
                "Build dist/ before running without --base-url, or pass --base-url URL."
            )

        last_error = ""
        for _attempt in range(3):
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

            deadline = time.monotonic() + self.startup_timeout_s
            while time.monotonic() < deadline:
                if proc.poll() is not None:
                    last_error = (
                        f"vite preview exited early with code {proc.returncode}.\n"
                        + "\n".join(self._logs)
                    )
                    break
                try:
                    with urllib.request.urlopen(f"{self.base_url}/", timeout=1.0) as resp:
                        if 200 <= resp.status < 400:
                            return self.base_url
                except (urllib.error.URLError, TimeoutError, OSError):
                    time.sleep(0.1)
            else:
                last_error = (
                    f"Timed out waiting {self.startup_timeout_s:.1f}s for {self.base_url}.\n"
                    + "\n".join(self._logs)
                )

            self.stop()

        raise RuntimeError(f"Failed to start vite preview server: {last_error}")

    def stop(self) -> None:
        if self._stopped:
            return
        self._stopped = True
        proc = self.proc
        self.proc = None
        if proc is None:
            return
        if proc.poll() is None:
            try:
                pgid = os.getpgid(proc.pid)
                os.killpg(pgid, signal.SIGTERM)
            except ProcessLookupError:
                pass
            except OSError:
                try:
                    proc.terminate()
                except OSError:
                    pass
            try:
                proc.wait(timeout=5.0)
            except subprocess.TimeoutExpired:
                try:
                    pgid = os.getpgid(proc.pid)
                    os.killpg(pgid, signal.SIGKILL)
                except OSError:
                    try:
                        proc.kill()
                    except OSError:
                        pass
                try:
                    proc.wait(timeout=3.0)
                except subprocess.TimeoutExpired:
                    pass
        if proc.stdout is not None:
            try:
                proc.stdout.close()
            except OSError:
                pass

    def __enter__(self) -> str:
        atexit.register(self.stop)
        return self.start()

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        self.stop()


def _build_visual_showcase_seed(ctx: RunContext, theme: str) -> dict[str, Any]:
    """Build a realistic 6-habit Cyber Cobalt showcase dataset for visual screenshots."""
    schema = get_app_schema(ctx)
    today = "2026-12-06"
    days_21 = date_range_ending(today, 21)
    days_14 = date_range_ending(today, 14)
    days_9 = date_range_ending(today, 9)
    days_6 = date_range_ending(today, 6)
    days_11_prev = date_range_ending("2026-12-05", 11)
    days_4_prev = date_range_ending("2026-12-05", 4)

    habits = [
        build_habit(
            "v1", "90m Deep Study", description="Focused morning block", icon="brain",
            color="sky", target_days_per_week=7, time_of_day="morning", order=0,
        ),
        build_habit(
            "v2", "Read 25 Pages", description="Non-fiction or technical", icon="book",
            color="teal", target_days_per_week=7, time_of_day="morning", order=1,
        ),
        build_habit(
            "v3", "2L Hydration", description="Electrolytes + water", icon="droplets",
            color="indigo", target_days_per_week=7, time_of_day="all-day", order=2,
        ),
        build_habit(
            "v4", "30m Strength & Mobility", description="Kettlebell + hips", icon="dumbbell",
            color="emerald", target_days_per_week=5, time_of_day="afternoon", order=3,
        ),
        build_habit(
            "v5", "Sketchbook / Design Practice", description="UI & modular grids", icon="sparkles",
            color="amber", target_days_per_week=6, time_of_day="evening", order=4,
        ),
        build_habit(
            "v6", "No Screens After 10:30 PM", description="Wind-down routine", icon="moon",
            color="rose", target_days_per_week=7, time_of_day="night", order=5,
        ),
    ]
    logs_by_date: dict[str, list[str]] = {}
    for d in days_21:
        logs_by_date.setdefault(d, []).append("v3")
    for d in days_14:
        logs_by_date.setdefault(d, []).append("v1")
    for d in days_9:
        logs_by_date.setdefault(d, []).append("v2")
    for d in days_6:
        logs_by_date.setdefault(d, []).append("v4")
    for d in days_11_prev:
        logs_by_date.setdefault(d, []).append("v5")
    for d in days_4_prev:
        logs_by_date.setdefault(d, []).append("v6")

    return build_seed_data(
        schema,
        habits=habits,
        logs_by_date=logs_by_date,
        theme=theme,
        week_start="mon",
    )


def capture_visual_screenshots(ctx: RunContext, screenshots_dir: Path) -> list[Path]:
    """Capture all 6 mandatory breakpoint x theme PNG screenshots (+ optional view states)."""
    screenshots_dir.mkdir(parents=True, exist_ok=True)
    matrix: tuple[tuple[str, dict[str, int], str], ...] = (
        ("mobile_dark.png", MOBILE, "dark"),
        ("mobile_light.png", MOBILE, "light"),
        ("tablet_dark.png", TABLET, "dark"),
        ("tablet_light.png", TABLET, "light"),
        ("desktop_dark.png", DESKTOP, "dark"),
        ("desktop_light.png", DESKTOP, "light"),
    )
    saved: list[Path] = []
    showcase_clock = "2026-12-06T14:30:00Z"

    for filename, viewport, theme in matrix:
        seed = _build_visual_showcase_seed(ctx, theme)
        context = ctx.browser.new_context(
            viewport=viewport,
            color_scheme=theme,
            timezone_id="UTC",
        )
        try:
            page = context.new_page()
            page.set_default_timeout(min(ctx.timeout_ms, 5_000))
            install_clock(page, showcase_clock)
            seed_local_storage(page, seed)
            page.goto(ctx.base_url, wait_until="domcontentloaded")
            try:
                visible_testid(page, "nav-today").first.wait_for(state="visible", timeout=2_500)
            except Exception:
                pass
            page.evaluate("() => (document.fonts ? document.fonts.ready : Promise.resolve())")
            page.wait_for_timeout(350)

            out_path = screenshots_dir / filename
            page.screenshot(path=str(out_path), full_page=True)
            saved.append(out_path)
            print(f"[SHOT] Saved {out_path}", flush=True)
        finally:
            context.close()

    # Capture supplementary Desktop Dark view screenshots when the full app shell is present
    views_dir = screenshots_dir / "views"
    context = ctx.browser.new_context(viewport=DESKTOP, color_scheme="dark", timezone_id="UTC")
    try:
        page = context.new_page()
        page.set_default_timeout(2_500)
        install_clock(page, showcase_clock)
        seed_local_storage(page, _build_visual_showcase_seed(ctx, "dark"))
        page.goto(ctx.base_url, wait_until="domcontentloaded")
        if visible_testid(page, "nav-calendar").count() == 1:
            views_dir.mkdir(parents=True, exist_ok=True)
            for tab, fname in (
                ("calendar", "calendar_dark.png"),
                ("stats", "streaks_dark.png"),
                ("settings", "settings_dark.png"),
            ):
                visible_testid(page, f"nav-{tab}").click()
                page.wait_for_timeout(250)
                p = views_dir / fname
                page.screenshot(path=str(p), full_page=True)
                saved.append(p)
            visible_testid(page, "nav-today").click()
            page.wait_for_timeout(150)
            if visible_testid(page, "new-habit-btn").count() == 1:
                visible_testid(page, "new-habit-btn").click()
                page.wait_for_timeout(250)
                p = views_dir / "modal_dark.png"
                page.screenshot(path=str(p), full_page=True)
                saved.append(p)
    except Exception:
        pass
    finally:
        context.close()

    return saved


def _print_list_report(all_tests: list[TestCase], selected: list[TestCase]) -> None:
    by_tier: dict[int, list[TestCase]] = {1: [], 2: [], 3: [], 4: []}
    for tc in selected:
        by_tier[tc.tier].append(tc)

    print("=== GOGIGI HabitTracker2.0 — Opaque-Box E2E Test Catalog ===")
    for tier in (1, 2, 3, 4):
        items = by_tier[tier]
        if not items:
            continue
        print(f"\n--- Tier {tier} ({len(items)} tests) ---")
        for tc in items:
            print(f"  {tc.id}  [{tc.feature}]  {tc.description}")

    # Summary & threshold matrix across all loaded tests (and filtered count if filtered)
    full_tier_counts = {t: sum(1 for tc in all_tests if tc.tier == t) for t in (1, 2, 3, 4)}
    print("\n=== Per-Feature Tier 1 / Tier 2 Coverage Matrix (Full Suite) ===")
    print(f"  {'Feature':<8} {'Tier 1':>8} {'Tier 2':>8} {'Status':>10}")
    all_features_ok = True
    for fid in FEATURE_IDS:
        t1 = sum(1 for tc in all_tests if tc.tier == 1 and tc.feature == fid)
        t2 = sum(1 for tc in all_tests if tc.tier == 2 and tc.feature == fid)
        ok = t1 >= MIN_PER_FEATURE_T1_T2 and t2 >= MIN_PER_FEATURE_T1_T2
        all_features_ok = all_features_ok and ok
        status = "OK" if ok else "BELOW MIN"
        print(f"  {fid:<8} {t1:>8} {t2:>8} {status:>10}")

    print("\n=== Tier Threshold Summary (Full Suite) ===")
    for t in (1, 2, 3, 4):
        c = full_tier_counts[t]
        req = TIER_MIN_THRESHOLDS[t]
        mark = "OK" if c >= req else "BELOW MIN"
        print(f"  Tier {t}: {c:>4} / >= {req:<3}  [{mark}]")
    total_all = len(all_tests)
    total_mark = "OK" if total_all >= MIN_TOTAL_TESTS and all_features_ok else "BELOW MIN"
    print(f"  Total : {total_all:>4} / >= {MIN_TOTAL_TESTS:<3}  [{total_mark}]")
    if len(selected) != total_all:
        print(f"  Matched Selection: {len(selected)} tests")


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="GOGIGI HabitTracker2.0 Opaque-Box Playwright E2E Runner"
    )
    parser.add_argument(
        "--tier",
        choices=("1", "2", "3", "4", "all"),
        default="all",
        help="Test tier to execute or list (default: all).",
    )
    parser.add_argument(
        "--list",
        action="store_true",
        help="List matching tests and coverage thresholds without launching Vite or Chromium.",
    )
    parser.add_argument(
        "--base-url",
        default=None,
        help="Target URL of an already running app server (skips auto-starting vite preview).",
    )
    parser.add_argument(
        "--screenshots-dir",
        default=None,
        help="Directory to save 6 canonical viewport x theme PNG visual verification screenshots.",
    )
    parser.add_argument(
        "--filter",
        dest="pattern",
        default=None,
        help="Case-insensitive regex or substring filter on test id, feature, description, or tags.",
    )
    parser.add_argument(
        "--fail-fast",
        action="store_true",
        help="Stop immediately after the first failing test.",
    )
    parser.add_argument(
        "--timeout-ms",
        type=int,
        default=10_000,
        help="Default Playwright action/assertion timeout in milliseconds (default: 10000).",
    )
    parser.add_argument(
        "--screenshots-only",
        action="store_true",
        help="Capture visual screenshots to --screenshots-dir without running test assertions.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    all_tests = load_all_tests()
    selected = filter_tests(all_tests, tier=args.tier, pattern=args.pattern)

    if args.list:
        _print_list_report(all_tests, selected)
        return 0

    if args.screenshots_only and not args.screenshots_dir:
        print("ERROR: --screenshots-only requires --screenshots-dir DIR.", file=sys.stderr)
        return 2

    if not args.screenshots_only and not selected:
        print(
            f"ERROR: 0 tests matched selection (tier={args.tier!r}, filter={args.pattern!r}).",
            file=sys.stderr,
        )
        return 2

    screenshots_dir = Path(args.screenshots_dir).resolve() if args.screenshots_dir else None
    server: PreviewServer | None = None

    def _sig_handler(signum: int, _frame: Any) -> None:
        if server is not None:
            server.stop()
        raise KeyboardInterrupt(f"Received signal {signum}")

    prev_sigterm = signal.getsignal(signal.SIGTERM)
    signal.signal(signal.SIGTERM, _sig_handler)

    try:
        if args.base_url:
            base_url = args.base_url.rstrip("/")
        else:
            server = PreviewServer(REPO_ROOT)
            try:
                base_url = server.start()
            except RuntimeError as exc:
                print(f"ERROR: {exc}", file=sys.stderr)
                return 2
            print(f"[SERVER] vite preview listening at {base_url}", flush=True)

        passed_by_tier: dict[int, int] = {1: 0, 2: 0, 3: 0, 4: 0}
        total_by_tier: dict[int, int] = {1: 0, 2: 0, 3: 0, 4: 0}
        failures: list[tuple[TestCase, str]] = []
        run_start = time.perf_counter()

        with sync_playwright() as pw:
            browser: Browser = pw.chromium.launch(headless=True)
            try:
                ctx = RunContext(
                    browser=browser,
                    base_url=base_url,
                    timeout_ms=args.timeout_ms,
                    screenshots_dir=screenshots_dir,
                )

                if screenshots_dir is not None:
                    shots = capture_visual_screenshots(ctx, screenshots_dir)
                    print(
                        f"[SHOTS] Captured {len(shots)} screenshot(s) in {screenshots_dir}",
                        flush=True,
                    )

                if args.screenshots_only:
                    return 0

                for tc in selected:
                    total_by_tier[tc.tier] += 1
                    t0 = time.perf_counter()
                    try:
                        tc.fn(ctx)
                        elapsed = time.perf_counter() - t0
                        passed_by_tier[tc.tier] += 1
                        print(
                            f"[PASS] {tc.id} (Tier {tc.tier} | {tc.feature}) — {elapsed:.2f}s",
                            flush=True,
                        )
                    except Exception as exc:
                        elapsed = time.perf_counter() - t0
                        summary_msg = str(exc).strip().splitlines()[0] if str(exc).strip() else repr(exc)
                        print(
                            f"[FAIL] {tc.id} (Tier {tc.tier} | {tc.feature}) — {elapsed:.2f}s :: {summary_msg}",
                            flush=True,
                        )
                        failures.append((tc, traceback.format_exc()))
                        if args.fail_fast:
                            break
            finally:
                browser.close()

        total_elapsed = time.perf_counter() - run_start
        executed = sum(total_by_tier.values())
        passed = sum(passed_by_tier.values())
        failed = len(failures)

        print("\n=== E2E Execution Summary ===", flush=True)
        for t in (1, 2, 3, 4):
            if total_by_tier[t] > 0:
                print(
                    f"  Tier {t}: {passed_by_tier[t]} / {total_by_tier[t]} passed",
                    flush=True,
                )
        print(
            f"  Total : {passed} / {executed} passed, {failed} failed ({total_elapsed:.2f}s)",
            flush=True,
        )

        if failures:
            print("\n=== Failure Details ===", flush=True)
            for tc, tb_str in failures:
                print(f"\n--- {tc.id} (Tier {tc.tier} | {tc.feature}) ---", flush=True)
                print(tb_str.rstrip(), flush=True)
            return 1

        return 0
    except KeyboardInterrupt:
        print("\n[ABORTED] Interrupted by signal.", file=sys.stderr, flush=True)
        return 130
    finally:
        signal.signal(signal.SIGTERM, prev_sigterm)
        if server is not None:
            server.stop()


if __name__ == "__main__":
    raise SystemExit(main())
