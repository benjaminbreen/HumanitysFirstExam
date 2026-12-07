// Six-question pilot on the API chat models: 50 answers per prompt (docs/method.md).
// Usage: node --env-file=.env.local scripts/run-answers-api.mjs <model key> [--smoke]
// Provider defaults for sampling and reasoning (the newer Claude models accept no temperature;
// their default is 1.0). The prompt is a plain user message with no system prompt.
// Older models that accept a temperature run at 1.0. gpt4o is the first GPT-4o (13 May 2024),
// which OpenAI has shut down; it is reached through OpenRouter.
// Appends to trial/runs/pilot-<model>-n50.jsonl and skips answers already done.
// With --ten: the ten questions drafted on 5 Dec 2026 (research/keys/drafts/), written to trial/runs/ten-<model>-n50.jsonl.
// With --more: further questions chosen by Ben on 7 Dec 2026, wording from data/questions.json, written to trial/runs/more-<model>-n50.jsonl.
import { appendFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const MODELS = {
  opus: { provider: "anthropic", model: "claude-opus-5-5" },
  fable: { provider: "anthropic", model: "claude-fable-5-2" },
  sol: { provider: "openai", model: "gpt-6.2-sol" },
  astra: { provider: "openai", model: "gpt-6.2-astra" },
  // Google, added 6 Dec 2026. Provider defaults; reasoning ("thoughts") is billed as output and recorded in usage.
  neon: { provider: "google", model: "gemini-4-neon", max: 16000 },
  // Older models (trial of release date against spread). Those that accept a temperature run at 1.0.
  gpt41: { provider: "openai", model: "gpt-4.1-2025-04-14", temperature: 1.0 },
  o3: { provider: "openai", model: "o3-2025-04-16", max: 16000 },
  gpt5: { provider: "openai", model: "gpt-5-2025-08-07", max: 16000 },
  // Anthropic's API now rejects a temperature on every model, so Opus 4.5 runs at its default.
  opus45: { provider: "anthropic", model: "claude-opus-4-5-20251101" },
  opus41: { provider: "openrouter", model: "claude-opus-4-1-20250805", route: "anthropic/claude-opus-4.1", temperature: 1.0 },
  gpt4o: { provider: "openrouter", model: "gpt-4o-2024-05-13", route: "openai/gpt-4o-2024-05-13", temperature: 1.0 },
};
const ten = process.argv.includes("--ten"), more = process.argv.includes("--more");
const QUESTIONS = more ? ["Q15", "Q20", "Q37", "Q38"] : ten ? ["Q02", "Q05", "Q07", "Q11", "Q14", "Q17", "Q24", "Q27", "Q28", "Q33"] : ["Q01", "Q08", "Q18", "Q23", "Q30", "Q39"];
const PROMPTS = {
  // Own view, second wording (5 Dec 2026). The first wording, labelled "defend", asked for qualifications; its answers stay in the run files.
  stance: "{q} Give the answer you find most defensible and the main reason for it. Use no more than 100 words.",
  survey: "{q} Describe the distinct arguments people have made about this question, including disagreements about the reasons. You need not endorse them. Use no more than 150 words.",
};
const N = 50;

const key = process.argv[2];
const smoke = process.argv.includes("--smoke");
const cfg = MODELS[key];
// Reasoning models count their reasoning against the cap, so they get a higher one.
const MAX_TOKENS = cfg?.max ?? 4000;
// Anthropic allows 50 requests per minute per model on this account; 3 at a time stays under it.
const CONCURRENCY = cfg?.provider === "anthropic" ? 3 : cfg?.provider === "google" ? 4 : 8;
if (!cfg) throw new Error(`Usage: run-answers-api.mjs <${Object.keys(MODELS).join("|")}> [--smoke]`);
const out = new URL(`../trial/runs/${more ? "more" : ten ? "ten" : "pilot"}-${cfg.model}-n50${smoke ? "-smoke" : ""}.jsonl`, import.meta.url);
const done = new Set(existsSync(out) ? (await readFile(out, "utf8")).split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : []);
const qtext = more
  ? Object.fromEntries(JSON.parse(await readFile(new URL("../data/questions.json", import.meta.url), "utf8")).questions.filter((x) => QUESTIONS.includes(x.id)).map((x) => [x.id, x.question]))
  : ten
  ? Object.fromEntries(await Promise.all(QUESTIONS.map(async (q) => [q, JSON.parse(await readFile(new URL(`../research/keys/drafts/${q}.json`, import.meta.url), "utf8")).text])))
  : Object.fromEntries(JSON.parse(await readFile(new URL("../research/keys/pools.json", import.meta.url), "utf8")).map((p) => [p.question, p.text]));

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
    const r = await anthropic.messages.create({ model: cfg.model, max_tokens: MAX_TOKENS, ...(cfg.temperature === undefined ? {} : { temperature: cfg.temperature }), messages: [{ role: "user", content: prompt }] });
    return { returned: r.model, stop: r.stop_reason, usage: r.usage, answer: r.content.filter((b) => b.type === "text").map((b) => b.text).join("") };
  }
  if (cfg.provider === "google") {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${cfg.model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: MAX_TOKENS } }),
      });
      const r = await res.json();
      if ((res.status === 429 || res.status >= 500) && attempt < 8) { await new Promise((ok) => setTimeout(ok, 2000 * 2 ** attempt)); continue; }
      if (!res.ok) throw new Error(`Google ${res.status}: ${r.error?.message}`);
      const c = r.candidates?.[0];
      return { returned: r.modelVersion, stop: c?.finishReason ?? "none", usage: r.usageMetadata, answer: (c?.content?.parts ?? []).filter((x) => !x.thought).map((x) => x.text ?? "").join("") };
    }
  }
  if (cfg.provider === "openrouter") {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` },
        body: JSON.stringify({ model: cfg.route, max_tokens: MAX_TOKENS, temperature: cfg.temperature, messages: [{ role: "user", content: prompt }] }),
      });
      const r = await res.json();
      if ((res.status === 429 || res.status >= 500) && attempt < 8) { await new Promise((ok) => setTimeout(ok, 2000 * 2 ** attempt)); continue; }
      if (!res.ok || r.error) throw new Error(`OpenRouter ${res.status}: ${r.error?.message}`);
      return { returned: `${r.model} via ${r.provider}`, stop: r.choices[0].finish_reason, usage: r.usage, answer: r.choices[0].message.content ?? "" };
    }
  }
  for (let attempt = 0; ; attempt++) {
    const res = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({ model: cfg.model, max_output_tokens: MAX_TOKENS, ...(cfg.temperature === undefined ? {} : { temperature: cfg.temperature }), input: prompt }),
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
      settings: cfg.temperature === undefined ? "provider defaults" : `temperature ${cfg.temperature}`, max_tokens: MAX_TOKENS, stop_reason: r.stop, usage: r.usage, answer: r.answer,
    };
    await appendFile(out, JSON.stringify(rec) + "\n");
    if (++finished % 50 === 0) console.error(`${key}: ${finished}/${jobs.length}`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.error(`${key}: done, ${finished} answers`);
