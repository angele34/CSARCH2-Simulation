"""Comparison helpers: decide whether an actual result satisfies an expected one."""

import re

# A string made only of 0, 1 and spaces is treated as a binary pattern, so "0001 0101"
# and "00010101" count as equal (the UI groups bits, the core may not).
_BINARY_LIKE = re.compile(r"^[01 ]+$")


def _short(value, limit=80):
    """Returns repr(value), shortened so long bit strings do not flood the report."""
    text = repr(value)
    return text if len(text) <= limit else text[: limit - 3] + "..."


def _scalars_equal(expected, actual):
    """Compares two non-container values.

    Booleans must match exactly. A number and its decimal string are treated as equal
    (a core may return 21 or "21"). Binary-like strings ignore spaces.
    """
    if isinstance(expected, bool) or isinstance(actual, bool):
        return expected is actual
    if isinstance(expected, str) and isinstance(actual, str):
        if _BINARY_LIKE.match(expected) and _BINARY_LIKE.match(actual):
            return expected.replace(" ", "") == actual.replace(" ", "")
        return expected == actual
    if isinstance(expected, str) and isinstance(actual, int):
        return expected == str(actual)
    if isinstance(expected, int) and isinstance(actual, str):
        return str(expected) == actual
    return expected == actual


def mismatches(expected, actual, path="result"):
    """Lists every way `actual` fails to satisfy `expected`.

    Objects are matched as subsets: only the keys named in `expected` are checked, so a
    test can ignore fields it does not care about. Lists must have the same length.

    Args:
        expected: the expected value from a test case.
        actual: the value the code under test returned.
        path: dotted location used in messages.

    Returns:
        A list of human-readable problems; empty when everything matches.
    """
    if isinstance(expected, dict):
        if not isinstance(actual, dict):
            return [f"{path}: expected an object, got {_short(actual)}"]
        problems = []
        for key, value in expected.items():
            if key not in actual:
                problems.append(f"{path}.{key}: missing from the result")
            else:
                problems.extend(mismatches(value, actual[key], f"{path}.{key}"))
        return problems

    if isinstance(expected, list):
        if not isinstance(actual, list):
            return [f"{path}: expected a list, got {_short(actual)}"]
        if len(expected) != len(actual):
            return [f"{path}: expected {len(expected)} items, got {len(actual)}"]
        problems = []
        for index, (want, got) in enumerate(zip(expected, actual)):
            problems.extend(mismatches(want, got, f"{path}[{index}]"))
        return problems

    if _scalars_equal(expected, actual):
        return []
    return [f"{path}: expected {_short(expected)}, got {_short(actual)}"]
