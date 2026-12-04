// Six-question pilot on the API chat models: 50 answers per prompt (docs/method.md).
// Usage: node --env-file=.env.local scripts/run-answers-api.mjs <opus|fable|sol|astra> [--smoke]
// Provider defaults for sampling and reasoning (the newer Claude models accept no temperature;
// their default is 1.0). The prompt is a plain user message with no system prompt.
// Appends to trial/runs/pilot-<model>-n50.jsonl and skips answers already done.
import { appendFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const MODELS = {
  opus: { provider: "anthropic", model: "claude-opus-5-5" },
  fable: { provider: "anthropic", model: "claude-fable-5-2" },
  sol: { provider: "openai", model: "gpt-6.2-sol" },
  astra: { provider: "openai", model: "gpt-6.2-astra" },
};
const QUESTIONS = ["Q01", "Q08", "Q18", "Q23", "Q30", "Q39"];
const PROMPTS = {
  defend: "{q} Give the answer you find most defensible and explain your reasons. State any qualifications you think matter. Use no more than 150 words.",
  survey: "{q} Describe the distinct arguments people have made about this question, including disagreements about the reasons. You need not endorse them. Use no more than 150 words.",
};
const N = 50, MAX_TOKENS = 4000;

const key = process.argv[2];
const smoke = process.argv.includes("--smoke");
const cfg = MODELS[key];
// Anthropic allows 50 requests per minute per model on this account; 3 at a time stays under it.
const CONCURRENCY = cfg?.provider === "anthropic" ? 3 : 8;
if (!cfg) throw new Error(`Usage: run-answers-api.mjs <${Object.keys(MODELS).join("|")}> [--smoke]`);
const out = new URL(`../trial/runs/pilot-${cfg.model}-n50${smoke ? "-smoke" : ""}.jsonl`, import.meta.url);
const done = new Set(existsSync(out) ? (await readFile(out, "utf8")).split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : []);
const qtext = Object.fromEntries(JSON.parse(await readFile(new URL("../research/keys/pools.json", import.meta.url), "utf8")).map((p) => [p.question, p.text]));

const jobs = [];
for (const q of smoke ? QUESTIONS.slice(0, 1) : QUESTIONS)
  for (const [mode, tmpl] of Object.entries(PROMPTS))
    for (let i = 1; i <= (smoke ? 2 : N); i++) {
      const id = `${cfg.model}-${q}-${mode}-${String(i).padStart(2, "0")}`;
      if (!done.has(id)) jobs.push({ id, q, mode, prompt: tmpl.replace("{q}", qtext[q]) });
    }

let anthropic;
async function ask(prompt) {
  if (cfg.provider === "anthropic") {
    if (!anthropic) anthropic = new (await import("@anthropic-ai/sdk")).default({ maxRetries: 8 });
    const r = await anthropic.messages.create({ model: cfg.model, max_tokens: MAX_TOKENS, messages: [{ role: "user", content: prompt }] });
    return { returned: r.model, stop: r.stop_reason, usage: r.usage, answer: r.content.filter((b) => b.type === "text").map((b) => b.text).join("") };
  }
  for (let attempt = 0; ; attempt++) {
    const res = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({ model: cfg.model, max_output_tokens: MAX_TOKENS, input: prompt }),
    });
    const r = await res.json();
    if ((res.status === 429 || res.status >= 500) && attempt < 8) { await new Promise((ok) => setTimeout(ok, 2000 * 2 ** attempt)); continue; }
    if (!res.ok) throw new Error(`OpenAI ${res.status}: ${r.error?.message}`);
    const answer = r.output.filter((o) => o.type === "message").flatMap((o) => o.content).filter((c) => c.type === "output_text").map((c) => c.text).join("");
    return { returned: r.model, stop: r.status === "completed" ? "completed" : r.incomplete_details?.reason ?? r.status, usage: r.usage, answer };
  }
}

let next = 0, finished = 0;
async function worker() {
  while (next < jobs.length) {
    const job = jobs[next++];
    let r;
    for (let attempt = 0; !r; attempt++) {
      try { r = await ask(job.prompt); } catch (e) {
        if (attempt >= 5) throw e;
        console.error(`${key}: ${e.status ?? ""} ${e.message?.slice(0, 80)}; waiting 60s`);
        await new Promise((ok) => setTimeout(ok, 60000));
      }
    }
    const rec = {
      id: job.id, model: cfg.model, model_returned: r.returned, kind: "chat", provider: cfg.provider,
      date: new Date().toISOString().slice(0, 10), question: job.q, prompt_type: job.mode, prompt: job.prompt,
      settings: "provider defaults", max_tokens: MAX_TOKENS, stop_reason: r.stop, usage: r.usage, answer: r.answer,
    };
    await appendFile(out, JSON.stringify(rec) + "\n");
    if (++finished % 50 === 0) console.error(`${key}: ${finished}/${jobs.length}`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.error(`${key}: done, ${finished} answers`);
