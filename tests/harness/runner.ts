/**
 * Node side of the automated tester. Run it through tsx (never by hand):
 *   npx tsx tests/harness/runner.ts   <  jobs.json
 *
 * Input  (stdin) : { "root": "<repo root>", "jobs": [{ id, module, export, args }, ...] }
 * Output (stdout): one line "__RESULTS__{...json...}" with a result per job id.
 *
 * Each job imports a module from src/core, calls one exported function with the given
 * arguments, and reports what happened. Modules or exports that do not exist yet are
 * reported as "not_implemented", so unfinished work shows up as pending, not as a crash.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

interface Job {
  id: string;
  module: string; // repo-relative path, e.g. "src/core/multiplier/multiplier.ts"
  export: string; // name of the exported function to call
  args: unknown[]; // positional arguments for that function
}

type Outcome =
  | { status: "ok"; result: unknown }
  | { status: "threw"; message: string }
  | { status: "not_implemented"; reason: string }
  | { status: "load_error"; message: string };

// Anything the code under test prints must not corrupt our JSON, so send it to stderr.
console.log = (...parts: unknown[]) => console.error(...parts);

/** Reads all of stdin as text. */
async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

/** JSON.stringify replacer: BigInt values become strings so they survive serialization. */
function bigintSafe(_key: string, value: unknown): unknown {
  return typeof value === "bigint" ? value.toString() : value;
}

/**
 * Rebuilds arguments sent as JSON: {"__bigint__": "123"} becomes the BigInt 123n,
 * because JSON itself cannot carry BigInt values. Works through lists and objects.
 */
function reviveArgs(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reviveArgs);
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record["__bigint__"] === "string") return BigInt(record["__bigint__"]);
    return Object.fromEntries(Object.entries(record).map(([key, item]) => [key, reviveArgs(item)]));
  }
  return value;
}

/** Turns an unknown thrown value into a readable message. */
function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** A module that loaded, or the reason it could not be used. */
type Loaded = { kind: "module"; exports: Record<string, unknown> } | { kind: "unusable"; outcome: Outcome };

const loadedModules = new Map<string, Loaded>();

/**
 * Imports a module once and caches the outcome.
 * @param root absolute repo root
 * @param modulePath repo-relative module path
 * @returns the module's exports, or the Outcome explaining why it could not be used
 */
async function loadModule(root: string, modulePath: string): Promise<Loaded> {
  const cached = loadedModules.get(modulePath);
  if (cached) return cached;

  const absolute = resolve(root, modulePath);
  let loaded: Loaded;
  if (!existsSync(absolute)) {
    loaded = { kind: "unusable", outcome: { status: "not_implemented", reason: "file not found" } };
  } else {
    try {
      const exports = (await import(pathToFileURL(absolute).href)) as Record<string, unknown>;
      loaded = { kind: "module", exports };
    } catch (error) {
      loaded = { kind: "unusable", outcome: { status: "load_error", message: describeError(error) } };
    }
  }
  loadedModules.set(modulePath, loaded);
  return loaded;
}

/** Runs one job and returns what happened. */
async function runJob(root: string, job: Job): Promise<Outcome> {
  const loaded = await loadModule(root, job.module);
  if (loaded.kind === "unusable") return loaded.outcome;

  const fn = loaded.exports[job.export];
  if (typeof fn !== "function") {
    return { status: "not_implemented", reason: `export "${job.export}" not found` };
  }

  try {
    const result = await (fn as (...args: unknown[]) => unknown)(...(reviveArgs(job.args) as unknown[]));
    // Round-trip through JSON so the result is plain data (BigInt-safe, no functions).
    return { status: "ok", result: JSON.parse(JSON.stringify(result ?? null, bigintSafe)) };
  } catch (error) {
    return { status: "threw", message: describeError(error) };
  }
}

async function main(): Promise<void> {
  const input = JSON.parse(await readStdin()) as { root: string; jobs: Job[] };
  const results: Record<string, Outcome> = {};
  for (const job of input.jobs) {
    results[job.id] = await runJob(input.root, job);
  }
  process.stdout.write(`__RESULTS__${JSON.stringify(results)}\n`);
}

main().catch((error) => {
  console.error(describeError(error));
  process.exit(2);
});
