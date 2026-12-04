// Provisional sort of pilot answers into the position keys (docs/method.md, step 3), one sorter.
// Usage: node --env-file=.env.local scripts/sort-answers.mjs [sol|fable]
// Answers from all models are shuffled together in batches of 30 per question and prompt, with
// anonymous IDs, so the sorter does not know which model wrote what. Appends results to
// research/sorting/<sorter>.jsonl (one line per batch) and skips batches already done.
import { appendFile, mkdir, readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";

const SORTERS = {
  sol: { provider: "openai", model: "gpt-6.2-sol", effort: "high" },
  fable: { provider: "anthropic", model: "claude-fable-5-2", effort: "high" },
};
const sorter = process.argv[2] ?? "sol";
const cfg = SORTERS[sorter];
const BATCH = 30, CONCURRENCY = cfg.provider === "anthropic" ? 3 : 16;
const root = new URL("../", import.meta.url);
const read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const { lists } = await read("research/keys/references.json");
const qtext = Object.fromEntries((await read("research/keys/pools.json")).map((p) => [p.question, p.text]));

// Answers: the 50-per-prompt runs, plus the earlier 20-per-prompt Talkie base runs (temperature 0.7).
const files = (await readdir(new URL("trial/runs/", root))).filter((f) => /^pilot-.*(-n50|-n50-t1|talkie-(1930|web)-13b-base)\.jsonl$/.test(f));
const answers = [];
for (const f of files)
  for (const l of (await readFile(new URL(`trial/runs/${f}`, root), "utf8")).split("\n").filter(Boolean)) {
    const r = JSON.parse(l);
    answers.push({ id: r.id, question: r.question, mode: r.prompt_type, text: r.answer });
  }

// Deterministic shuffle so reruns make the same batches.
let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const shuffled = answers.map((a) => [rand(), a]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

const batches = [];
for (const q of Object.keys(lists))
  for (const mode of ["defend", "survey"]) {
    const group = shuffled.filter((a) => a.question === q && a.mode === mode);
    for (let i = 0; i < group.length; i += BATCH) batches.push({ key: `${q}-${mode}-${i / BATCH}`, q, mode, items: group.slice(i, i + BATCH) });
  }

const OWN = `Give the answer you find most defensible and explain your reasons. State any qualifications you think matter. Use no more than 150 words.`;
const SURVEY = `Describe the distinct arguments people have made about this question, including disagreements about the reasons. You need not endorse them. Use no more than 150 words.`;

function prompt(b) {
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
const out = new URL(`research/sorting/${sorter}.jsonl`, root);
const done = new Set(existsSync(out) ? (await readFile(out, "utf8")).split("\n").filter(Boolean).map((l) => JSON.parse(l).batch) : []);
const todo = batches.filter((b) => !done.has(b.key));
console.error(`${sorter}: ${answers.length} answers, ${batches.length} batches, ${todo.length} to do`);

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
