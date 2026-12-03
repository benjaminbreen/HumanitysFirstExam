// Run one independent agent sorting through the provider's API and save the
// prompt, the unedited response and an import envelope. Prints no categories.
// Usage: node --env-file=.env.local scripts/run-key-agent.mjs <agent>
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const read = async (f) => JSON.parse(await readFile(new URL(`../research/keys/${f}`, import.meta.url), "utf8"));
const instructions = await read("instructions.json");
const pools = await read("pools.json");
const agentConfig = await read("agents.json");
// Must match inputVersion in src/lib/key-store.ts.
const inputVersion = createHash("sha256").update(JSON.stringify({ study: "passages-20261028", instructions, pools })).digest("hex");

const agent = process.argv[2];
const config = agentConfig[agent];
if (!config) throw new Error(`Usage: run-key-agent.mjs <${Object.keys(agentConfig).join("|")}>`);

const outputFormat = "Return one JSON object with exactly Q01, Q08, Q18, Q23, Q30 and Q39. Each value has categories (id, claim, reason, direction, passages), off, and unclear. Use short category IDs such as c1 and c2 (letters, digits, hyphens or underscores, at most 20 characters). Claims may have at most 600 characters and reasons at most 1200. Use direction values yes/no/other, including for Q18 Develops/Diminishes/Other, and the supplied passage IDs. No markdown fences.";
const sortingInput = pools.map((p) => ({ question: p.question, text: p.text, passages: p.passages }));
const prompt = `${instructions.text}\n\n${outputFormat}\n\nQuestions and passages (JSON):\n${JSON.stringify(sortingInput, null, 1)}\n`;

const dir = path.join(fileURLToPath(new URL("../research/keys/entries/runs/", import.meta.url)), agent, inputVersion.slice(0, 12));
await mkdir(dir, { recursive: true });
const createdAt = new Date().toISOString();
await writeFile(path.join(dir, "prompt.txt"), prompt, { flag: "wx" }); // refuse to overwrite an earlier run

let text, raw, settings;
if (config.provider === "anthropic") {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic();
  settings = { effort: config.effort, thinking: "adaptive (default)", max_tokens: 64000, fallbacks: "none" };
  const stream = client.messages.stream({
    model: config.model, max_tokens: 64000,
    output_config: { effort: config.effort },
    messages: [{ role: "user", content: prompt }],
  });
  raw = await stream.finalMessage();
  await writeFile(path.join(dir, "response.json"), JSON.stringify(raw, null, 2) + "\n", { flag: "wx" });
  if (raw.stop_reason !== "end_turn") throw new Error(`Run stopped: ${raw.stop_reason}. Response saved in ${dir}.`);
  text = raw.content.filter((b) => b.type === "text").map((b) => b.text).join("");
} else if (config.provider === "openai") {
  settings = { effort: config.effort };
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: config.model, reasoning: { effort: config.effort }, input: prompt }),
  });
  raw = await res.json();
  await writeFile(path.join(dir, "response.json"), JSON.stringify(raw, null, 2) + "\n", { flag: "wx" });
  if (!res.ok) throw new Error(`OpenAI error ${res.status}: ${raw.error?.message ?? "unknown"}`);
  if (raw.status !== "completed") throw new Error(`Run status: ${raw.status}`);
  text = raw.output.filter((o) => o.type === "message").flatMap((o) => o.content).filter((c) => c.type === "output_text").map((c) => c.text).join("");
} else throw new Error(`Unknown provider ${config.provider}`);

await writeFile(path.join(dir, "original.json"), text, { flag: "wx" });
const envelope = {
  agent, model: raw.model ?? config.model, settings, createdAt, inputVersion, instructionsVersion: instructions.version, independent: true,
  exposureNote: "Fresh API request with no conversation history. The prompt contained only the shared instructions, the output format and the six passage pools. No other sorter's results were supplied.",
  originalOutput: text,
};
await writeFile(path.join(dir, "envelope.json"), JSON.stringify(envelope, null, 2) + "\n", { flag: "wx" });

// Structural check only; nothing about the categories is printed.
let ok = true;
try {
  const out = JSON.parse(text);
  for (const p of pools) {
    const s = out[p.question];
    const placed = [...s.categories.flatMap((c) => c.passages), ...s.off, ...s.unclear];
    if (s.categories.length > 15 || placed.length !== p.passages.length || new Set(placed).size !== placed.length || s.categories.some((c) => !c.claim.trim() || !c.reason.trim() || !c.passages.length)) ok = false;
  }
} catch { ok = false; }
const u = raw.usage ?? {};
console.log(`${agent}: saved to ${dir}\nmodel ${envelope.model}; structure ${ok ? "valid" : "INVALID (kept as a record)"}; tokens in ${u.input_tokens ?? "?"}, out ${u.output_tokens ?? "?"}`);
