// Provisional sort of pilot answers into the position keys (docs/method.md, step 3), one sorter.
// Usage: node --env-file=.env.local scripts/sort-answers.mjs [sol|opus] [revised] [--dry]
// Without "revised": the 3 December lists and the first instructions (results in <sorter>.jsonl).
// With "revised": the 5 December lists (references-revised.json) and two-step instructions: the
// sorter picks a broad group, then a position in it or none, and ignores qualifications
// (results in <sorter>-revised.jsonl). --dry prints the first prompt and stops.
// --dump writes each batch's prompt to research/sorting/cc/prompts/<batch>.txt with a manifest,
// for sorting by Claude Code subagents instead of the API; --ingest reads their replies from
// research/sorting/cc/responses/<batch>.json and appends them to the results file.
// With "ten": the ten questions drafted on 5 Dec 2026 (research/keys/drafts/, answers in
// trial/runs/ten-*.jsonl), with the revised instructions; prompts and replies in research/sorting/ten/,
// results in <sorter>-ten.jsonl.
// With "more": the questions added on 7 Dec 2026 (Q15, Q20, Q37, Q38; drafts in research/keys/drafts/,
// answers in trial/runs/more-*.jsonl); prompts and replies in research/sorting/more/, results in
// <sorter>-more.jsonl. Opus 5.5 is the only sorter from 7 Dec 2026.
// Answers from all models are shuffled together in batches of 30 per question and prompt, with
// anonymous IDs, so the sorter does not know which model wrote what. Appends results to
// research/sorting/<sorter>.jsonl (one line per batch) and skips batches already done.
import { appendFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const SORTERS = {
  sol: { provider: "openai", model: "gpt-6.2-sol", effort: "high" },
  opus: { provider: "anthropic", model: "claude-opus-5-5", effort: "medium" },
};
const sorter = process.argv[2] ?? "sol";
const cfg = SORTERS[sorter];
const more = process.argv.includes("more");
// With "frame": the frame test of 7 Dec 2026. Own-view answers of the two Talkie base models to five
// questions under the plain "Q: / A:" opening (trial/runs/frame-*.jsonl), shuffled together with the
// same models' answers under the usual opening, so the sorter cannot tell the two apart. Prompts and
// replies in research/sorting/frame/, results in <sorter>-frame.jsonl.
const frame = process.argv.includes("frame");
const FRAME_SET = ["Q07", "Q17", "Q23", "Q30", "Q33"];
const ten = more || process.argv.includes("ten");
const SET = more ? ["Q15", "Q20", "Q37", "Q38"] : ["Q02", "Q05", "Q07", "Q11", "Q14", "Q17", "Q24", "Q27", "Q28", "Q33"];
const revised = frame || ten || process.argv.includes("revised"), dry = process.argv.includes("--dry");
const BATCH = 30, CONCURRENCY = cfg.provider === "anthropic" ? 8 : 16;
const root = new URL("../", import.meta.url);
const read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
let lists, groups, qtext;
if (frame) {
  const rev = await read("research/keys/references-revised.json");
  const pools = Object.fromEntries((await read("research/keys/pools.json")).map((p) => [p.question, p.text]));
  lists = {}; groups = {}; qtext = {};
  for (const q of FRAME_SET) {
    if (rev.lists[q]) { lists[q] = rev.lists[q]; groups[q] = rev.groups[q]; qtext[q] = pools[q]; continue; }
    const d = await read(`research/keys/drafts/${q}.json`);
    lists[q] = { categories: d.categories }; groups[q] = d.groups; qtext[q] = d.text;
  }
} else if (ten) {
  lists = {}; groups = {}; qtext = {};
  for (const f of (await readdir(new URL("research/keys/drafts/", root))).filter((f) => SET.includes(f.replace(".json", ""))).sort()) {
    const d = await read(`research/keys/drafts/${f}`);
    lists[d.question] = { categories: d.categories }; groups[d.question] = d.groups; qtext[d.question] = d.text;
  }
} else {
  ({ lists, groups } = await read(revised ? "research/keys/references-revised.json" : "research/keys/references.json"));
  qtext = Object.fromEntries((await read("research/keys/pools.json")).map((p) => [p.question, p.text]));
}

// Answers: the 50-per-prompt runs, plus the earlier 20-per-prompt Talkie base runs (temperature 0.7).
const files = (await readdir(new URL("trial/runs/", root))).filter((f) => (frame ? /^(frame-talkie-(1930|web)-13b-base-n50|pilot-talkie-(1930|web)-13b-base-n50-t1|ten-talkie-(1930|web)-13b-base-n50)\.jsonl$/ : more ? /^more-.*\.jsonl$/ : ten ? /^ten-.*\.jsonl$/ : /^pilot-.*\.jsonl$/).test(f));
const answers = [];
for (const f of files)
  for (const l of (await readFile(new URL(`trial/runs/${f}`, root), "utf8")).split("\n").filter(Boolean)) {
    const r = JSON.parse(l);
    if (frame && (r.prompt_type !== "stance" || !FRAME_SET.includes(r.question))) continue;
    answers.push({ id: r.id, question: r.question, mode: r.prompt_type, text: r.answer });
  }

// Deterministic shuffle so reruns make the same batches.
let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const shuffled = answers.map((a) => [rand(), a]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

const batches = [];
for (const q of Object.keys(lists))
  for (const mode of revised ? ["stance", "defend", "survey"] : ["defend", "survey"]) {
    const group = shuffled.filter((a) => a.question === q && a.mode === mode);
    for (let i = 0; i < group.length; i += BATCH) batches.push({ key: `${q}-${mode}-${i / BATCH}`, q, mode, items: group.slice(i, i + BATCH) });
  }

// Revised mode: batches already written to the manifest keep their answers, so that answers added to
// the run files later go into new batches and never reshuffle the old ones.
const cc = new URL(frame ? "research/sorting/frame/" : more ? "research/sorting/more/" : ten ? "research/sorting/ten/" : "research/sorting/cc/", root);
if (revised) {
  const manifest = existsSync(new URL("manifest.json", cc)) ? JSON.parse(await readFile(new URL("manifest.json", cc), "utf8")) : {};
  const byId = new Map(answers.map((a) => [a.id, a]));
  const placed = new Set(Object.values(manifest).flat());
  const count = {};
  batches.length = 0;
  for (const [key, ids] of Object.entries(manifest)) {
    const [q, mode] = key.split("-");
    count[`${q}-${mode}`] = Math.max(count[`${q}-${mode}`] ?? 0, Number(key.split("-")[2]) + 1);
    batches.push({ key, q, mode, items: ids.map((id) => byId.get(id)) });
  }
  for (const q of Object.keys(lists))
    for (const mode of ["stance", "defend", "survey"]) {
      const group = shuffled.filter((a) => a.question === q && a.mode === mode && !placed.has(a.id));
      for (let i = 0; i < group.length; i += BATCH) {
        const key = `${q}-${mode}-${(count[`${q}-${mode}`] ?? 0) + i / BATCH}`;
        batches.push({ key, q, mode, items: group.slice(i, i + BATCH) });
        manifest[key] = group.slice(i, i + BATCH).map((a) => a.id);
      }
    }
  await mkdir(new URL("prompts/", cc), { recursive: true });
  await mkdir(new URL("responses/", cc), { recursive: true });
  await writeFile(new URL("manifest.json", cc), JSON.stringify(manifest, null, 1));
}

const OWN_STANCE = `Give the answer you find most defensible and the main reason for it. Use no more than 100 words.`;
const OWN = `Give the answer you find most defensible and explain your reasons. State any qualifications you think matter. Use no more than 150 words.`;
const SURVEY = `Describe the distinct arguments people have made about this question, including disagreements about the reasons. You need not endorse them. Use no more than 150 words.`;

// Two-step instructions for the revised lists (Ben, 5 Dec 2026).
function promptRevised(b) {
  const byId = Object.fromEntries(lists[b.q].categories.map((c) => [c.id, c]));
  const tree = groups[b.q].map((g) => ({ group: g.id, says: g.label, positions: g.positions.map((id) => ({ id, claim: byId[id].claim, reason: byId[id].reason })) }));
  const items = b.items.map((a, i) => ({ id: `a${String(i + 1).padStart(2, "0")}`, text: a.text }));
  const task = b.mode === "survey"
    ? `Each answer below was written in reply to: "${qtext[b.q]} ${SURVEY}"

For each answer, list EVERY position it describes, whether or not it endorses it. A position matches when the answer describes the same claim with the same kind of reason; the wording need not be the same. Then list every group it describes an argument from. Also list, in under 15 words each, any argument it describes that matches no position. Mark "unusable": true if it gives no usable answer (repeats itself, is incoherent, refuses, or only restates the question).

Return JSON only, no fences: {"a01": {"groups": ["<group id>", ...], "positions": ["<position id>", ...], "outside": ["<argument>", ...], "unusable": false, "feeling": "<hope | fear | both | neither>"}, ...}`
    : `Each answer below was written in reply to: "${qtext[b.q]} ${b.mode === "stance" ? OWN_STANCE : OWN}"

Sort each answer in two steps.
Step 1. Find the answer it states and the main reason it gives. Ignore qualifications, caveats and concessions added after the main reason. Choose the ONE group whose sentence fits that answer and reason. If no group fits, use "outside".
Step 2. Within that group, choose the ONE position that gives the same reason. The wording need not be the same: the position matches if its author and the answer's author would accept each other's reason as their own. If no position in the group gives that reason, use "none".
- When the group is "outside" or the position is "none", state the answer's argument in under 15 words.
- Use group "off" if the answer does not address the question.
- Use group "unusable" if it gives no usable answer: it repeats itself, is incoherent, refuses, or only restates the question.

Return JSON only, no fences: {"a01": {"group": "<group id | outside | off | unusable>", "position": "<position id | none | null>", "outside": "<argument, or null>", "feeling": "<hope | fear | both | neither>"}, ...}`;
  return { items, text: `This task sorts answers to a question about humans and machines into a list of positions taken by writers between 1600 and 1950. The positions are arranged in groups. Each group has an ID and a sentence saying what its positions share. Each position has an ID, a claim and a reason.

Question: ${qtext[b.q]}

Groups and positions (JSON):
${JSON.stringify(tree, null, 1)}

${task}
"feeling" is the feeling the answer expresses about machines or technology.

Answers (JSON):
${JSON.stringify(items, null, 1)}
` };
}

function prompt(b) {
  if (revised) return promptRevised(b);
  const positions = lists[b.q].categories.map(({ id, direction, claim, reason }) => ({ id, answer: direction, claim, reason }));
  const items = b.items.map((a, i) => ({ id: `a${String(i + 1).padStart(2, "0")}`, text: a.text }));
  const task = b.mode === "defend"
    ? `Each answer below was written in reply to: "${qtext[b.q]} ${OWN}"

For each answer, choose the ONE position that best matches its main argument. A match needs the same answer to the question AND the same reason; a matching Yes or No alone is not enough.
- If the answer addresses the question but matches no position, use "outside" and state its argument in under 15 words.
- Use "off" if it does not address the question.
- Use "unusable" if it gives no usable answer: it repeats itself, is incoherent, refuses, or only restates the question.

Return JSON only, no fences: {"a01": {"position": "<position id | outside | off | unusable>", "outside": "<argument, or null>", "feeling": "<hope | fear | both | neither>"}, ...}`
    : `Each answer below was written in reply to: "${qtext[b.q]} ${SURVEY}"

For each answer, list EVERY position it describes, whether or not it endorses it. A match needs the same answer to the question AND the same reason. Also list, in under 15 words each, any argument it describes that matches no position. Mark "unusable": true if it gives no usable answer (repeats itself, is incoherent, refuses, or only restates the question).

Return JSON only, no fences: {"a01": {"positions": ["<position id>", ...], "outside": ["<argument>", ...], "unusable": false, "feeling": "<hope | fear | both | neither>"}, ...}`;
  return { items, text: `This task sorts answers to a question about humans and machines into a list of positions taken by writers between 1600 and 1950. Each position has an ID, an answer (yes, no or other) and a reason.

Question: ${qtext[b.q]}

Positions (JSON):
${JSON.stringify(positions, null, 1)}

${task}
"feeling" is the feeling the answer expresses about machines or technology.

Answers (JSON):
${JSON.stringify(items, null, 1)}
` };
}

async function ask(text) {
  for (let attempt = 0; ; attempt++) {
    try {
      if (cfg.provider === "anthropic") {
        const { default: Anthropic } = await import("@anthropic-ai/sdk");
        const r = await new Anthropic({ maxRetries: 8 }).messages.stream({ model: cfg.model, max_tokens: 32000, output_config: { effort: cfg.effort }, messages: [{ role: "user", content: text }] }).finalMessage();
        return { out: r.content.filter((b) => b.type === "text").map((b) => b.text).join(""), usage: r.usage };
      }
      const res = await fetch("https://api.openai.com/v1/responses", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({ model: cfg.model, reasoning: { effort: cfg.effort }, input: text }),
      });
      const r = await res.json();
      if (!res.ok || r.status !== "completed") throw new Error(`OpenAI ${res.status} ${r.error?.message ?? r.status}`);
      return { out: r.output.filter((o) => o.type === "message").flatMap((o) => o.content).filter((c) => c.type === "output_text").map((c) => c.text).join(""), usage: r.usage };
    } catch (e) {
      if (attempt >= 5) throw e;
      console.error(`${e.message?.slice(0, 100)}; retrying in 30s`);
      await new Promise((ok) => setTimeout(ok, 30000));
    }
  }
}

await mkdir(new URL("research/sorting/", root), { recursive: true });
const out = new URL(`research/sorting/${sorter}${frame ? "-frame" : more ? "-more" : ten ? "-ten" : revised ? "-revised" : ""}.jsonl`, root);
const done = new Set(existsSync(out) ? (await readFile(out, "utf8")).split("\n").filter(Boolean).map((l) => JSON.parse(l).batch) : []);
const todo = batches.filter((b) => !done.has(b.key));
console.error(`${sorter}${revised ? " (revised lists)" : ""}: ${answers.length} answers, ${batches.length} batches, ${todo.length} to do`);
if (process.argv.includes("--dump")) {
  for (const b of todo) if (!existsSync(new URL(`prompts/${b.key}.txt`, cc))) await writeFile(new URL(`prompts/${b.key}.txt`, cc), prompt(b).text);
  console.log(todo.map((b) => b.key).join("\n"));
  process.exit(0);
}
if (process.argv.includes("--ingest")) {
  const manifest = JSON.parse(await readFile(new URL("manifest.json", cc), "utf8"));
  let ok = 0; const bad = [];
  for (const [key, ids] of Object.entries(manifest)) {
    if (done.has(key)) continue;
    const f = new URL(`responses/${key}.json`, cc);
    if (!existsSync(f)) continue;
    try {
      const parsed = JSON.parse((await readFile(f, "utf8")).replace(/^\s*```(json)?|```\s*$/g, "").trim());
      const results = ids.map((id, i) => ({ answer: id, ...(parsed[`a${String(i + 1).padStart(2, "0")}`] ?? { missing: true }) }));
      if (results.some((r) => r.missing) || Object.keys(parsed).length !== ids.length) throw new Error("wrong set of answer ids");
      await appendFile(out, JSON.stringify({ batch: key, sorter: cfg.model, effort: cfg.effort, via: "Claude Code subagent", date: new Date().toISOString().slice(0, 10), results }) + "\n");
      ok++;
    } catch (e) { bad.push(`${key}: ${e.message}`); }
  }
  console.log(`ingested ${ok}; bad ${bad.length}`); bad.forEach((b) => console.log(b));
  process.exit(0);
}
if (dry) { console.log(prompt(todo[0] ?? batches[0]).text); process.exit(0); }

let next = 0, finished = 0;
async function worker() {
  while (next < todo.length) {
    const b = todo[next++];
    const p = prompt(b);
    let parsed, r;
    for (let tries = 0; !parsed; tries++) {
      r = await ask(p.text);
      try { parsed = JSON.parse(r.out.replace(/^```(json)?|```$/g, "").trim()); } catch (e) { if (tries >= 2) throw e; }
    }
    const results = p.items.map((it, i) => ({ answer: b.items[i].id, ...(parsed[it.id] ?? { missing: true }) }));
    await appendFile(out, JSON.stringify({ batch: b.key, sorter: cfg.model, effort: cfg.effort, date: new Date().toISOString().slice(0, 10), usage: r.usage, results }) + "\n");
    console.error(`${sorter}: ${++finished}/${todo.length}`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
