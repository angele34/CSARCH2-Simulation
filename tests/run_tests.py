#!/usr/bin/env python3
"""Automated tester for everything in src/core.

Reads the JSON case files in tests/cases/, runs the matching TypeScript functions through
Node (via tsx), and compares the results with the expected values. Modules that are not
written yet are reported as PENDING instead of failing, and start being tested
automatically as soon as the file and export exist. Cases a function does not support
(for example signed inputs for an unsigned-only function) are reported as SKIPPED.

Examples:
  python tests/run_tests.py                      run every case file
  python tests/run_tests.py -m converter         only case files whose path contains "converter"
  python tests/run_tests.py -v                   also list passing cases
  python tests/run_tests.py --random 200         add 200 random cases per file, checked by the oracle
  python tests/run_tests.py --random 200 --seed 7 --trace
  python tests/run_tests.py --fail-on-pending    treat unimplemented modules as failures (CI)
  python tests/run_tests.py --json report.json   save a machine-readable report
"""

import argparse
import json
import random
import re
import shutil
import subprocess
import sys
from pathlib import Path

TESTS_DIR = Path(__file__).resolve().parent
ROOT = TESTS_DIR.parent
sys.path.insert(0, str(TESTS_DIR / "harness"))

from compare import mismatches  # noqa: E402
from oracle import ORACLES, TRACE_ORACLES, parse_operand, OracleError  # noqa: E402

RESULT_MARKER = "__RESULTS__"


class NotApplicable(Exception):
    """Raised when a case cannot be expressed for a function (reported as SKIPPED)."""


# ---------------------------------------------------------------- building calls

def to_integer(text, values):
    """Parses an operand string into an int, the way a UI would before calling a core function.

    Args:
        text: the operand as typed.
        values: the case's input values (uses "notation": "decimal" or "binary").

    Raises:
        NotApplicable: when the text is not a number (the function never sees such input).
    """
    text = str(text).strip()
    if values.get("notation", "decimal") == "binary":
        pattern = text.replace(" ", "")
        if not re.fullmatch(r"[01]+", pattern):
            raise NotApplicable("input text is parsed before this function is called")
        return int(pattern, 2)
    if not re.fullmatch(r"[+-]?\d+", text):
        raise NotApplicable("input text is parsed before this function is called")
    return int(text)


def resolve_template(template, values):
    """Fills a `call` template with a case's input values.

    "$name"         is replaced by values["name"] (keeping its type);
    "$name:bigint"  is replaced by the operand parsed to an integer and sent as a BigInt;
    lists and objects are filled recursively; everything else is kept as is.
    """
    if isinstance(template, str) and template.startswith("$"):
        name, _, kind = template[1:].partition(":")
        if kind == "bigint":
            return {"__bigint__": str(to_integer(values[name], values))}
        return values[name]
    if isinstance(template, list):
        return [resolve_template(item, values) for item in template]
    if isinstance(template, dict):
        return {key: resolve_template(item, values) for key, item in template.items()}
    return template


def apply_value_map(values, value_map):
    """Renames input values for a function that uses other words (e.g. "dec" for "decimal")."""
    return {key: value_map.get(key, {}).get(value, value) if not isinstance(value, (dict, list)) else value
            for key, value in values.items()}


def unsupported_reason(spec, values):
    """Returns why a case does not apply to this function, or None when it does.

    A case file can declare "supports": {"signedness": ["signed"]}; any case whose input
    has another value for that field is skipped.
    """
    for field, allowed in spec.get("supports", {}).items():
        if field in values and values[field] not in allowed:
            return f"function supports only {field} = {', '.join(allowed)}"
    return None


def rename_expected(expect, field_map):
    """Renames top-level expected fields to the names this function really returns."""
    return {field_map.get(key, key): value for key, value in expect.items()}


# ---------------------------------------------------------------- loading cases

def load_case_files(name_filter):
    """Reads every tests/cases/**/*.json file whose path contains `name_filter`."""
    files = []
    for path in sorted((TESTS_DIR / "cases").rglob("*.json")):
        relative = path.relative_to(TESTS_DIR / "cases").as_posix()
        if name_filter and name_filter not in relative:
            continue
        spec = json.loads(path.read_text(encoding="utf-8"))
        spec["file"] = relative
        files.append(spec)
    return files


def random_cases(spec, count, seed, with_trace):
    """Generates `count` oracle-checked cases for a file that names an "oracle".

    Args:
        spec: the case file (needs "oracle"; optional "trace" for register traces).
        count: how many cases to make.
        seed: random seed, so a failing run can be repeated.
        with_trace: also check the register trace (needs spec["trace"]).
    """
    oracle = ORACLES.get(spec.get("oracle"))
    if oracle is None:
        return []
    trace = spec.get("trace")
    rules = dict(spec.get("rules", {}))
    if "signedness" in spec.get("supports", {}):
        rules["allowed_signedness"] = spec["supports"]["signedness"]  # only generate what can run
    rng = random.Random(f"{seed}:{spec['file']}")
    cases = []
    for index in range(1, count + 1):
        inp = oracle["random"](rng, rules)
        case = {"id": f"rand-{index:04d}", "name": "random", "input": inp, **oracle["expected"](inp, rules)}
        if with_trace and trace and "expect" in case and inp["signedness"] in trace.get("signedness", ["unsigned", "signed"]):
            try:
                exact = rules.get("binary_exact_length", False)
                a = parse_operand(inp["a"], inp["bits"], inp["notation"], inp["signedness"], exact)
                b = parse_operand(inp["b"], inp["bits"], inp["notation"], inp["signedness"], exact)
                case["expect"][trace["field"]] = TRACE_ORACLES[trace["oracle"]](a, b, inp["bits"])
            except OracleError:
                pass  # invalid input: no trace to check
        cases.append(case)
    return cases


def build_entries(files, random_count, seed, with_trace):
    """Turns case files into entries: the call to make, or the reason a case is skipped."""
    entries = []
    for spec in files:
        defaults = spec.get("defaults", {})
        field_map = spec.get("fields", {})
        cases = list(spec["cases"])
        if random_count:
            cases += random_cases(spec, random_count, seed, with_trace)
        for case in cases:
            values = {**defaults, **case.get("input", {})}
            entry = {"key": f"{spec['file']}::{case['id']}", "spec": spec, "case": case, "args": [], "skip": None}
            entry["skip"] = unsupported_reason(spec, values)
            if entry["skip"] is None:
                try:
                    mapped = apply_value_map(values, spec.get("value_map", {}))
                    entry["args"] = resolve_template(spec["call"], mapped)
                except NotApplicable as reason:
                    entry["skip"] = str(reason)
            entry["expected"] = rename_expected(case.get("expect", {}), field_map)
            entries.append(entry)
    return entries


# ---------------------------------------------------------------- running

def run_node(entries, timeout):
    """Sends all runnable jobs to the Node runner in one process and returns {key: outcome}."""
    runnable = [e for e in entries if e["skip"] is None]
    if not runnable:
        return {}
    npx = shutil.which("npx")
    if npx is None:
        sys.exit("Node.js / npx was not found. Install Node 20+ and run `npm install` first.")
    payload = {
        "root": str(ROOT),
        "jobs": [
            {"id": e["key"], "module": e["spec"]["module"], "export": e["spec"]["export"], "args": e["args"]}
            for e in runnable
        ],
    }
    try:
        process = subprocess.run(
            [npx, "--no-install", "tsx", str(TESTS_DIR / "harness" / "runner.ts")],
            input=json.dumps(payload),
            capture_output=True,
            text=True,
            encoding="utf-8",
            cwd=ROOT,
            timeout=timeout,
        )
    except subprocess.TimeoutExpired:
        sys.exit(f"The runner did not finish within {timeout}s. A function may be stuck in an infinite loop.")
    lines = [line for line in process.stdout.splitlines() if line.startswith(RESULT_MARKER)]
    if process.returncode != 0 or not lines:
        print(process.stderr.strip() or process.stdout.strip(), file=sys.stderr)
        sys.exit("The Node runner failed. If tsx is missing, run: npm install -D tsx")
    return json.loads(lines[-1][len(RESULT_MARKER):])


# ---------------------------------------------------------------- judging

def judge(entry, outcome):
    """Decides PASS / FAIL / PENDING / SKIP for one case.

    Args:
        entry: the case with its spec, call arguments and expected values.
        outcome: what the runner reported for it (None for skipped cases).

    Returns:
        (status, problems) where problems is a list of strings (empty for PASS).
    """
    if entry["skip"]:
        return "SKIP", [entry["skip"]]

    case, status = entry["case"], outcome["status"]
    wants_error = case.get("expect_error")
    # The error text (when given) must appear in the message, case-insensitively.
    needle = wants_error if isinstance(wants_error, str) else ""

    if status == "not_implemented":
        return "PENDING", [outcome["reason"]]
    if status == "load_error":
        return "FAIL", [f"could not load the module: {outcome['message']}"]

    if status == "threw":
        if wants_error:
            if needle.lower() in outcome["message"].lower():
                return "PASS", []
            return "FAIL", [f"threw {outcome['message']!r}, expected an error containing {needle!r}"]
        return "FAIL", [f"threw an error: {outcome['message']}"]

    # The call returned. Results that carry `success: false` or a non-empty `error` text
    # count as reported errors.
    result = outcome["result"]
    message = None
    if isinstance(result, dict):
        if result.get("success") is False or (isinstance(result.get("error"), str) and result["error"]):
            message = str(result.get("error") or "reported success = false")
    if wants_error:
        if message is not None and needle.lower() in message.lower():
            return "PASS", []
        if message is not None:
            return "FAIL", [f"reported error {message!r}, expected one containing {needle!r}"]
        return "FAIL", ["expected an error but the call returned a result"]
    if message is not None:
        return "FAIL", [f"reported an error: {message}"]

    problems = mismatches(entry["expected"], result)
    return ("FAIL", problems) if problems else ("PASS", [])


# ---------------------------------------------------------------- reporting

def describe_call(entry):
    """Shows the call as `fn(arg, arg, ...)` for failure reports."""
    def show(arg):
        if isinstance(arg, dict) and set(arg) == {"__bigint__"}:
            return f"{arg['__bigint__']}n"
        return json.dumps(arg)
    return f"{entry['spec']['export']}({', '.join(show(a) for a in entry['args'])})"


def print_report(entries, judged, verbose):
    """Prints per-file summaries, failure details, pending modules and skipped cases."""
    by_file = {}
    for entry, (status, problems) in zip(entries, judged):
        by_file.setdefault(entry["spec"]["file"], []).append((entry, status, problems))

    print()
    for file, items in by_file.items():
        counts = {s: sum(1 for _, st, _ in items if st == s) for s in ("PASS", "FAIL", "PENDING", "SKIP")}
        spec = items[0][0]["spec"]
        print(f"{file}  ->  {spec['module']} :: {spec['export']}")
        print(f"    {counts['PASS']} passed, {counts['FAIL']} failed, {counts['PENDING']} pending, "
              f"{counts['SKIP']} skipped")
        for entry, status, problems in items:
            if status == "PASS" and verbose:
                print(f"    PASS  {entry['case']['id']}  {entry['case'].get('name', '')}")
            elif status == "FAIL":
                print(f"    FAIL  {entry['case']['id']}  {entry['case'].get('name', '')}")
                print(f"          call   : {describe_call(entry)}"[:200])
                for problem in problems[:6]:
                    print(f"          problem: {problem}")
                if len(problems) > 6:
                    print(f"          ... and {len(problems) - 6} more")
        pending = [i for i in items if i[1] == "PENDING"]
        if pending:
            print(f"    PENDING  not implemented yet ({pending[0][2][0]}): {len(pending)} cases waiting")
        skipped = [i for i in items if i[1] == "SKIP"]
        if skipped:
            reasons = sorted({i[2][0] for i in skipped})
            print(f"    SKIPPED  {len(skipped)} cases do not apply: {'; '.join(reasons)}")
            if verbose:
                print("             " + ", ".join(i[0]["case"]["id"] for i in skipped[:40]))
        print()


def main():
    """Parses arguments, runs the cases and sets the exit code."""
    parser = argparse.ArgumentParser(description="Automated tester for src/core")
    parser.add_argument("-m", "--module", default="", help="only run case files whose path contains this text")
    parser.add_argument("-v", "--verbose", action="store_true", help="list passing and skipped cases too")
    parser.add_argument("--random", type=int, default=0, metavar="N", help="add N random oracle-checked cases per file")
    parser.add_argument("--seed", default="1", help="seed for random cases (default 1)")
    parser.add_argument("--trace", action="store_true", help="with --random, also check register traces")
    parser.add_argument("--fail-on-pending", action="store_true", help="exit 1 when modules are not implemented")
    parser.add_argument("--json", metavar="FILE", help="write a JSON report to FILE")
    parser.add_argument("--timeout", type=int, default=300, help="seconds before giving up (default 300)")
    args = parser.parse_args()

    # Windows consoles may not use UTF-8; never crash while printing.
    sys.stdout.reconfigure(errors="replace")

    files = load_case_files(args.module)
    if not files:
        sys.exit("No case files matched.")
    entries = build_entries(files, args.random, args.seed, args.trace)
    outcomes = run_node(entries, args.timeout)
    judged = [judge(entry, outcomes.get(entry["key"])) for entry in entries]

    print_report(entries, judged, args.verbose)

    total = {s: sum(1 for st, _ in judged if st == s) for s in ("PASS", "FAIL", "PENDING", "SKIP")}
    print(f"TOTAL: {total['PASS']} passed, {total['FAIL']} failed, {total['PENDING']} pending, "
          f"{total['SKIP']} skipped ({len(entries)} cases)")
    if args.random:
        print(f"Random cases: {args.random} per file, seed {args.seed} (repeat a run with --seed {args.seed})")

    if args.json:
        report = [
            {"id": e["key"], "status": st, "problems": pr, "input": e["case"].get("input")}
            for e, (st, pr) in zip(entries, judged)
        ]
        Path(args.json).write_text(json.dumps(report, indent=2), encoding="utf-8")

    failed = total["FAIL"] > 0 or (args.fail_on_pending and total["PENDING"] > 0)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
