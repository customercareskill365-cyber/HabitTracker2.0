"""Test registry, metadata dataclasses, loader, and filter utilities for GOGIGI E2E."""

from __future__ import annotations

import importlib
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

from playwright.sync_api import Browser

FEATURE_IDS: tuple[str, ...] = tuple(f"F{i:02d}" for i in range(1, 16))

TIER_MIN_THRESHOLDS: dict[int, int] = {
    1: 75,
    2: 75,
    3: 15,
    4: 8,
}
MIN_PER_FEATURE_T1_T2 = 5
MIN_TOTAL_TESTS = 173

TEST_MODULES: tuple[str, ...] = (
    "e2e.tier1_design_shell",
    "e2e.tier1_today_modal",
    "e2e.tier1_secondary",
    "e2e.tier2_design_shell",
    "e2e.tier2_today_modal",
    "e2e.tier2_secondary",
    "e2e.tier3_cross_feature",
    "e2e.tier4_journeys",
)


@dataclass(frozen=True)
class RunContext:
    """Shared execution context passed into every E2E test function."""

    browser: Browser
    base_url: str
    timeout_ms: int = 10_000
    screenshots_dir: Path | None = None


@dataclass(frozen=True)
class TestCase:
    """Registered opaque-box E2E test descriptor."""

    id: str
    tier: int
    feature: str
    description: str
    fn: Callable[[RunContext], None]
    tags: tuple[str, ...] = ()


REGISTRY: list[TestCase] = []
_REGISTERED_IDS: set[str] = set()
_LOADED = False


def register_test(
    tier: int,
    feature: str,
    test_id: str,
    description: str,
    tags: tuple[str, ...] = (),
) -> Callable[[Callable[[RunContext], None]], Callable[[RunContext], None]]:
    """Decorator registering an E2E test with import-time ID/tier validation."""
    if tier not in (1, 2, 3, 4):
        raise ValueError(f"Invalid tier {tier!r} for test {test_id!r}; must be 1..4.")
    if not test_id or not isinstance(test_id, str):
        raise ValueError("test_id must be a non-empty string.")
    if not feature or not isinstance(feature, str):
        raise ValueError(f"feature must be a non-empty string for test {test_id!r}.")
    if tier in (1, 2) and feature not in FEATURE_IDS:
        raise ValueError(
            f"Tier {tier} test {test_id!r} must use a canonical feature F01..F15, got {feature!r}."
        )
    if not description or not isinstance(description, str):
        raise ValueError(f"description must be non-empty for test {test_id!r}.")

    def _decorator(fn: Callable[[RunContext], None]) -> Callable[[RunContext], None]:
        if test_id in _REGISTERED_IDS:
            raise ValueError(f"Duplicate E2E test_id registered: {test_id!r}")
        _REGISTERED_IDS.add(test_id)
        REGISTRY.append(
            TestCase(
                id=test_id,
                tier=tier,
                feature=feature,
                description=description,
                fn=fn,
                tags=tuple(tags),
            )
        )
        return fn

    return _decorator


def load_all_tests() -> list[TestCase]:
    """Deterministically import all E2E tier modules and return registered tests."""
    global _LOADED
    if not _LOADED:
        for module_name in TEST_MODULES:
            importlib.import_module(module_name)
        _LOADED = True
    return list(REGISTRY)


def filter_tests(
    tests: list[TestCase],
    *,
    tier: str = "all",
    pattern: str | None = None,
) -> list[TestCase]:
    """Filter test list by tier ('all' or '1'..'4') and optional case-insensitive pattern."""
    if tier != "all":
        try:
            tier_int = int(tier)
        except ValueError as exc:
            raise ValueError(f"Invalid tier filter: {tier!r}") from exc
        if tier_int not in (1, 2, 3, 4):
            raise ValueError(f"Tier must be 1, 2, 3, 4, or 'all', got {tier!r}")
        selected = [tc for tc in tests if tc.tier == tier_int]
    else:
        selected = list(tests)

    if pattern:
        try:
            rx = re.compile(pattern, re.IGNORECASE)
        except re.error:
            rx = re.compile(re.escape(pattern), re.IGNORECASE)
        selected = [
            tc
            for tc in selected
            if rx.search(tc.id)
            or rx.search(tc.feature)
            or rx.search(tc.description)
            or any(rx.search(tag) for tag in tc.tags)
        ]

    return selected
