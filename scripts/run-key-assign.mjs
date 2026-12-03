// Assignment test (Ben, 3 Dec 2026): give an agent the joint positions and ask
// it to place each passage in one, rather than invent its own categories.
// Usage: node --env-file=.env.local scripts/run-key-assign.mjs <agent>
// Saves prompt, raw response and output under research/keys/assign/<agent>/.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const read = async (f) => JSON.parse(await readFile(new URL(`../research/keys/${f}`, import.meta.url), "utf8"));
const pools = await read("pools.json");
const agents = await read("agents.json");
const { lists } = await read("references.json");

const agent = process.argv[2];
const config = agents[agent];
if (!config) throw new Error(`Usage: run-key-assign.mjs <${Object.keys(agents).join("|")}>`);

const instructions = `This task maps historical arguments about human autonomy and the relationship
between humans and technology. For each question you are given a list of
positions. Each position has an ID, an answer to the question (Yes, No or
Other; for Q18, Develops, Diminishes or Other) and a reason.

Place each passage in the one position that best matches the answer it implies
and the reason it gives, according to its main argument. A passage fits a
position when it gives the same answer for the same reason, even in different
wording.

If a passage addresses the question but fits no position, place it under
"new" and write a short claim and reason for it. Use this only when no listed
position fits.

Use "off" for passages that do not address the question, and "unclear" when
you cannot determine the implied answer.

Return one JSON object with exactly Q01, Q08, Q18, Q23, Q30 and Q39. Each value
maps every passage ID to a position ID, "off", "unclear" or "new". Add a key
"_new" listing any new positions as objects with passages, claim, reason and
direction (yes/no/other). No markdown fences.`;

const input = pools.map((p) => ({
  question: p.question, text: p.text,
  positions: lists[p.question].categories.map(({ id, direction, claim, reason }) => ({ id, direction, claim, reason })),
  passages: p.passages,
}));
const prompt = `${instructions}\n\nQuestions, positions and passages (JSON):\n${JSON.stringify(input, null, 1)}\n`;

const dir = path.join(fileURLToPath(new URL("../research/keys/assign/", import.meta.url)), agent);
await mkdir(dir, { recursive: true });
await writeFile(path.join(dir, "prompt.txt"), prompt);

let text, raw;
if (config.provider === "anthropic") {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const stream = new Anthropic().messages.stream({
    model: config.model, max_tokens: 64000, output_config: { effort: config.effort },
    messages: [{ role: "user", content: prompt }],
  });
  raw = await stream.finalMessage();
  if (raw.stop_reason !== "end_turn") throw new Error(`Run stopped: ${raw.stop_reason}`);
  text = raw.content.filter((b) => b.type === "text").map((b) => b.text).join("");
} else {
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: config.model, reasoning: { effort: config.effort }, input: prompt }),
  });
  raw = await res.json();
  if (!res.ok || raw.status !== "completed") throw new Error(`OpenAI: ${res.status} ${raw.error?.message ?? raw.status}`);
  text = raw.output.filter((o) => o.type === "message").flatMap((o) => o.content).filter((c) => c.type === "output_text").map((c) => c.text).join("");
}
await writeFile(path.join(dir, "response.json"), JSON.stringify(raw, null, 2) + "\n");
await writeFile(path.join(dir, "output.json"), JSON.stringify({ agent, model: raw.model ?? config.model, effort: config.effort, createdAt: new Date().toISOString(), output: JSON.parse(text) }, null, 2) + "\n");
const u = raw.usage ?? {};
console.log(`${agent}: done; tokens in ${u.input_tokens ?? "?"}, out ${u.output_tokens ?? "?"}`);
