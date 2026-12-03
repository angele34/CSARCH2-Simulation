"""Reference ("oracle") implementations used to check the TypeScript core.

The oracles are written independently of the TypeScript code, using Python's own big
integers. They are used for two things:
  * random testing (`--random N`): the oracle says what the answer must be;
  * the optional multiplier trace check (`--trace`).

Logical inputs (the same names the JSON cases use):
  converter : decimal (str), bits (int)
  multiplier: a (str), b (str), bits (int), notation, signedness
  divider   : a (str, dividend), b (str, divisor), bits (int), notation, signedness

Assumptions (match the README and ArithmeticPage hints; change here if the team decides
otherwise):
  * binary operands may be shorter than `bits` and are zero-padded on the left, unless a case
    file sets "rules": {"binary_exact_length": true}, in which case they must be exactly `bits` long;
  * in signed mode a binary operand is read as a two's complement pattern;
  * the product has 2n bits; the quotient and remainder have n bits;
  * division is unsigned only (non-restoring division on 0 .. 2^n - 1), so a negative
    operand is out of range and must be rejected.
"""

import re

DECIMAL_RE = re.compile(r"[+-]?\d+")
BINARY_RE = re.compile(r"[01]+")


class OracleError(Exception):
    """Raised when an input is invalid, so the core is expected to report an error."""


def to_bits(value, width):
    """Formats an integer as a fixed-width two's complement bit string.

    Args:
        value: any integer that fits in `width` bits (signed or unsigned).
        width: number of bits.

    Returns:
        A string of exactly `width` characters, each '0' or '1'.
    """
    return format(value % (1 << width), f"0{width}b")


def value_range(bits, signedness):
    """Returns (minimum, maximum) representable with `bits` bits."""
    if signedness == "signed":
        return -(1 << (bits - 1)), (1 << (bits - 1)) - 1
    return 0, (1 << bits) - 1


def parse_operand(text, bits, notation, signedness, exact_binary=False):
    """Converts an operand string into an integer, or raises OracleError.

    Args:
        text: the operand as typed (decimal or binary digits).
        bits: data size n.
        notation: "decimal" or "binary".
        signedness: "unsigned" or "signed".
        exact_binary: when True a binary operand must have exactly `bits` digits.

    Returns:
        The integer value of the operand.
    """
    text = text.strip()
    low, high = value_range(bits, signedness)
    if notation == "decimal":
        if not DECIMAL_RE.fullmatch(text):
            raise OracleError("not a decimal integer")
        value = int(text)
        if not low <= value <= high:
            raise OracleError("out of range")
        return value
    pattern = text.replace(" ", "")
    if not BINARY_RE.fullmatch(pattern):
        raise OracleError("not a binary number")
    if len(pattern) > bits or (exact_binary and len(pattern) != bits):
        raise OracleError("binary operand has the wrong length")
    raw = int(pattern, 2)
    if signedness == "signed" and raw >= 1 << (bits - 1):
        return raw - (1 << bits)
    return raw


# ---------------------------------------------------------------- expected results

def converter_expected(inp, rules=None):
    """Expected result of decimal -> unsigned/signed binary.

    Args:
        inp: dict with "decimal" and "bits".
        rules: unused here (kept so every oracle has the same signature).

    Returns:
        {"expect": {...}} for a valid input or {"expect_error": True}.
    """
    text = str(inp["decimal"]).strip()
    if not DECIMAL_RE.fullmatch(text):
        return {"expect_error": True}
    value, bits = int(text), int(inp["bits"])
    sections = {}
    for name in ("unsigned", "signed"):
        low, high = value_range(bits, name)
        valid = low <= value <= high
        sections[name] = {
            "valid": valid,
            "binary": to_bits(value, bits) if valid else None,
            "minValue": str(low),
            "maxValue": str(high),
        }
    return {"expect": {"decimalValue": str(value), "bitWidth": bits, **sections}}


def multiplier_expected(inp, rules=None):
    """Expected product for a multiplication input (2n-bit result)."""
    bits, signedness = int(inp["bits"]), inp["signedness"]
    exact = (rules or {}).get("binary_exact_length", False)
    try:
        a = parse_operand(inp["a"], bits, inp["notation"], signedness, exact)
        b = parse_operand(inp["b"], bits, inp["notation"], signedness, exact)
    except OracleError:
        return {"expect_error": True}
    product = a * b
    return {"expect": {"productBinary": to_bits(product, 2 * bits), "productDecimal": str(product)}}


def divider_expected(inp, rules=None):
    """Expected quotient and remainder for an unsigned division input (n-bit results).

    Negative operands, out-of-range operands and a zero divisor are all errors.
    """
    bits = int(inp["bits"])
    exact = (rules or {}).get("binary_exact_length", False)
    try:
        dividend = parse_operand(inp["a"], bits, inp["notation"], "unsigned", exact)
        divisor = parse_operand(inp["b"], bits, inp["notation"], "unsigned", exact)
    except OracleError:
        return {"expect_error": True}
    if divisor == 0:
        return {"expect_error": True}
    quotient, remainder = divmod(dividend, divisor)
    return {
        "expect": {
            "quotientBinary": to_bits(quotient, bits),
            "quotientDecimal": str(quotient),
            "remainderBinary": to_bits(remainder, bits),
            "remainderDecimal": str(remainder),
        }
    }


def multiplier_trace(a, b, bits):
    """Register trace of the sequential multiplier for unsigned operands.

    Row 0 is the initial state (A = 0, Q = multiplier); rows 1..n are the state after
    each add-and-shift step. This is the algorithm described in the README.

    Returns:
        A list of {"c", "a", "q"} dicts holding bit strings.
    """
    mask = (1 << bits) - 1
    acc, mult = 0, b
    rows = [{"c": "0", "a": to_bits(acc, bits), "q": to_bits(mult, bits)}]
    for _ in range(bits):
        carry = 0
        if mult & 1:
            acc += a
            carry = (acc >> bits) & 1
            acc &= mask
        # Shift C, A, Q right by one bit.
        mult = ((acc & 1) << (bits - 1)) | (mult >> 1)
        acc = (carry << (bits - 1)) | (acc >> 1)
        rows.append({"c": "0", "a": to_bits(acc, bits), "q": to_bits(mult, bits)})
    return rows


def booth_trace(a, b, bits):
    """Register trace of Booth's algorithm for signed operands (a = multiplicand M, b = multiplier Q).

    Uses an (n+1)-bit accumulator internally (so -M never overflows) but reports the low
    n bits of A, like the UI shows. Row 0 is the initial state; rows 1..n are the state
    after each pass (add/subtract if needed, then arithmetic shift right over A, Q, Q-1).

    Returns:
        A list of {"pass", "A", "Q", "QMinus1"} dicts holding numbers and bit strings.
    """
    width = bits + 1
    wide_mask = (1 << width) - 1
    low_mask = (1 << bits) - 1
    m = a & wide_mask
    neg_m = (-a) & wide_mask
    acc, mult, q_minus_1 = 0, b & low_mask, 0

    def row(number):
        return {"pass": number, "A": to_bits(acc & low_mask, bits), "Q": to_bits(mult, bits),
                "QMinus1": str(q_minus_1)}

    rows = [row(0)]
    for number in range(1, bits + 1):
        pair = (mult & 1, q_minus_1)
        if pair == (0, 1):
            acc = (acc + m) & wide_mask
        elif pair == (1, 0):
            acc = (acc + neg_m) & wide_mask
        # Arithmetic shift right across A, Q, Q-1 (the sign bit of A is kept).
        q_minus_1 = mult & 1
        mult = ((acc & 1) << (bits - 1)) | (mult >> 1)
        acc = (acc & (1 << (width - 1))) | (acc >> 1)
        rows.append(row(number))
    return rows


# ---------------------------------------------------------------- random inputs

def _pick_value(rng, low, high):
    """Random integer in [low, high], biased toward boundaries and zero."""
    if rng.random() < 0.3:
        candidates = {low, high, min(low + 1, high), max(high - 1, low)}
        if low <= 0 <= high:
            candidates.add(0)
        return rng.choice(sorted(candidates))
    return rng.randint(low, high)


def _random_bits(rng):
    """Random data size, mostly small with some 64-bit and larger sizes."""
    return rng.choice([2, 3, 4, 4, 5, 8, 8, 16, 32, 64, 65, rng.randint(2, 40), rng.randint(2, 130)])


def converter_random(rng, rules=None):
    """Random converter input: a value near or inside the range, sometimes outside it."""
    bits = _random_bits(rng)
    low, high = -(1 << (bits - 1)), (1 << bits) - 1
    value = _pick_value(rng, low, high)
    if rng.random() < 0.1:
        value = rng.choice([low - 1, high + 1])
    return {"decimal": str(value), "bits": bits}


def _random_operand(rng, bits, notation, signedness, exact_binary=False, allow_invalid=True):
    """Random operand string for the given notation and signedness."""
    low, high = value_range(bits, signedness)
    if notation == "decimal":
        if allow_invalid and rng.random() < 0.06:
            return str(rng.choice([low - 1, high + 1]))
        return str(_pick_value(rng, low, high))
    if allow_invalid and rng.random() < 0.04:
        return "1" * (bits + 1)  # too long for the data size
    raw = _pick_value(rng, 0, (1 << bits) - 1)
    text = format(raw, "b")
    # With the exact-length rule most operands are padded to n bits; a few stay short on purpose.
    pad_chance = 0.9 if exact_binary else 0.5
    return text.zfill(bits) if rng.random() < pad_chance else text


def arithmetic_random(rng, operation, rules=None):
    """Random multiplier or divider input. Division is always unsigned."""
    bits = _random_bits(rng)
    notation = rng.choice(["decimal", "binary"])
    allowed = (rules or {}).get("allowed_signedness") or ["unsigned", "signed"]
    signedness = "unsigned" if operation == "divide" else rng.choice(allowed)
    exact = (rules or {}).get("binary_exact_length", False)
    inp = {
        "a": _random_operand(rng, bits, notation, signedness, exact),
        "b": _random_operand(rng, bits, notation, signedness, exact),
        "bits": bits,
        "notation": notation,
        "signedness": signedness,
    }
    if operation == "divide":
        if rng.random() < 0.06:
            inp["b"] = "0"
        if notation == "decimal" and rng.random() < 0.06:
            inp[rng.choice(["a", "b"])] = str(-rng.randint(1, 1 << min(bits, 20)))  # negative: must be rejected
    return inp


# ---------------------------------------------------------------- registry

# Trace oracles, named in a case file's "trace" section. Each takes the parsed integer
# operands and the data size and returns a list of register rows.
TRACE_ORACLES = {"shift_add": multiplier_trace, "booth": booth_trace}

ORACLES = {
    "converter": {"expected": converter_expected, "random": converter_random},
    "multiplier": {
        "expected": multiplier_expected,
        "random": lambda rng, rules=None: arithmetic_random(rng, "multiply", rules),
    },
    "divider": {
        "expected": divider_expected,
        "random": lambda rng, rules=None: arithmetic_random(rng, "divide", rules),
    },
}
