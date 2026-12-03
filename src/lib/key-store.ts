import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rmdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { redis, storage } from "@/lib/coding";
import { advance, complete, emptySorting, instructions, parseRun, pools, validateSorting, type Coder, type Study } from "./key-model";
import { fileReferences, fileRuns } from "./key-runs";

// One compare-and-set document makes the study's gates and approvals atomic.
// Ben authorized revised passage pools before sorting on 28 October 2026.
// Keep the previous study and legacy drafts untouched: their passage IDs differ.
const STUDY_ID = "passages-20261028";
const DIR = process.env.KEYS_DATA_DIR ?? path.join(process.cwd(), "research", "keys", "entries");
const FILE = path.join(DIR, `study-v2-${STUDY_ID}.json`);
const KEY = `keys:study:v2:${STUDY_ID}`;
const HISTORY = path.join(DIR, "history", STUDY_ID);
// The fingerprint covers what the sorters received: instructions and passages.
// Agent models and effort are checked on import instead, so adding agents
// (Ben, 3 Dec 2026) does not orphan the stored study. Records saved under the
// earlier fingerprint, which also hashed the two-agent configuration, load
// unchanged and take the new fingerprint on their next save.
export const inputVersion = createHash("sha256").update(JSON.stringify({ study: STUDY_ID, instructions, pools })).digest("hex");
const LEGACY_INPUT_VERSION = "54467f360f46bbd0226ab31a6e9643f43548c2956a4ae5dcda092a6c9849f6bb";
const missing = (e: unknown) => (e as NodeJS.ErrnoException).code === "ENOENT";
async function fileText(file: string) {
  try { return await readFile(file, "utf8"); } catch (e) { if (missing(e)) return ""; throw e; }
}
async function rawStudy(): Promise<string> {
  if (storage === "none") return "";
  return storage === "redis" ? (await redis(["GET", KEY])) ?? "" : fileText(FILE);
}
async function initialStudy(): Promise<Study> {
  const sortings: Study["sortings"] = { ben: {}, nathan: {} };
  for (const coder of ["ben", "nathan"] as Coder[]) {
    for (const p of pools) {
      sortings[coder][p.question] = emptySorting();
    }
  }
  return { schema: 2, revision: 0, inputVersion, sortings, runs: {}, rule: null, independentLockedAt: null, humanOpenedAt: null, agentsRevealedAt: null, references: {}, finals: {}, reviews: {}, decisions: {} };
}
async function decode(raw: string): Promise<Study> {
  if (!raw) return initialStudy();
  const s = JSON.parse(raw) as Study;
  if (s.schema === 2 && s.inputVersion === LEGACY_INPUT_VERSION && !Object.keys(s.runs ?? {}).length) s.inputVersion = inputVersion;
  if (s.schema !== 2 || s.inputVersion !== inputVersion) throw new Error("The stored study uses different inputs or agent settings. Preserve it and start a new study before changing passages, instructions or agent configurations.");
  // Joint lists committed to research/keys/references.json replace unlocked references.
  for (const [q, value] of Object.entries(fileReferences)) {
    if (!pools.some((p) => p.question === q) || s.references[q]?.frozenAt) continue;
    const at = "2026-12-03T00:00:00.000Z";
    const list = { ...validateSorting(q, value), done: true, savedAt: at, version: 1 };
    if (!complete(q, list)) { console.error(`Skipped committed ${q} joint list: incomplete`); continue; }
    s.references[q] = { ...list, started: true, frozenAt: at, agreed: { ben: { version: 1, at }, nathan: { version: 1, at } } };
  }
  // Agent runs committed to research/keys/runs/ join the study until agent results are revealed.
  for (const value of fileRuns) {
    const agent = (value as { agent?: string }).agent as keyof Study["runs"];
    if (s.runs[agent] || s.agentsRevealedAt) continue;
    try { const run = parseRun(value, inputVersion); s.runs[run.agent] = { ...run, receivedAt: run.createdAt }; }
    catch (e) { console.error(`Skipped committed ${agent} run: ${(e as Error).message}`); }
  }
  return s;
}
export async function readStudy() { return decode(await rawStudy()); }

export const CAS_SCRIPT = `
local previous = redis.call('GET', KEYS[1]) or ''
if previous ~= ARGV[1] then return 0 end
if previous ~= '' then redis.call('LPUSH', KEYS[2], previous) end
redis.call('SET', KEYS[1], ARGV[2])
return 1
`;
async function compareAndSet(expected: string, next: Study) {
  if (storage === "none") throw new Error("Saving is not configured");
  const serialized = JSON.stringify(next);
  if (storage === "redis") return (await redis(["EVAL", CAS_SCRIPT, "2", KEY, `${KEY}:history`, expected, serialized])) === 1;
  await mkdir(DIR, { recursive: true });
  const lock = path.join(DIR, `.study-v2-${STUDY_ID}.lock`);
  let acquired = false;
  for (let i = 0; i < 80; i++) {
    try { await mkdir(lock); acquired = true; break; }
    catch (e) { if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e; await new Promise((resolve) => setTimeout(resolve, 25)); }
  }
  if (!acquired) throw new Error(`Another save is in progress. Retry shortly; if the local server stopped during a save, remove its stale .study-v2-${STUDY_ID}.lock directory.`);
  const temp = path.join(DIR, `.study-${randomUUID()}.tmp`);
  try {
    if ((await fileText(FILE)) !== expected) return false;
    if (expected) {
      await mkdir(HISTORY, { recursive: true });
      await writeFile(path.join(HISTORY, `${next.revision - 1}.json`), expected + "\n");
    }
    await writeFile(temp, serialized);
    await rename(temp, FILE);
    return true;
  } finally {
    await unlink(temp).catch((e) => { if (!missing(e)) throw e; });
    await rmdir(lock);
  }
}
export async function updateStudy<T>(change: (s: Study, now: string) => T): Promise<T> {
  for (let attempt = 0; attempt < 12; attempt++) {
    const raw = await rawStudy();
    const state = await decode(raw);
    const now = new Date().toISOString();
    const result = change(state, now);
    advance(state, now);
    state.revision++;
    if (await compareAndSet(raw, state)) return result;
  }
  throw new Error("The study changed while saving. Reload and try again.");
}
