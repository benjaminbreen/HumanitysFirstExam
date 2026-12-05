// Groups the arguments the sorter placed outside the position key, one question at a time.
// Usage: node --env-file=.env.local scripts/cluster-outside.mjs
// Reads research/sorting/sol.jsonl. For each question it gives Claude Opus 5.5 (Medium effort) the key
// and every outside-the-key summary (own-view and survey, exact duplicates merged, no model names), and
// asks it to group them and say how each group relates to the key. Writes
// research/sorting/outside-clusters.json with each group's members joined back to models and prompts.
import { readFile, writeFile } from "node:fs/promises";
import Anthropic from "@anthropic-ai/sdk";

const root = new URL("../", import.meta.url);
const read = async (p) => readFile(new URL(p, root), "utf8");
const { lists } = JSON.parse(await read("research/keys/references.json"));
const qtext = Object.fromEntries(JSON.parse(await read("research/keys/pools.json")).map((p) => [p.question, p.text]));
const batches = (await read("research/sorting/sol.jsonl")).split("\n").filter(Boolean).map((l) => JSON.parse(l));

// question -> summary text -> list of {answer, mode}
const byQ = {};
for (const b of batches) {
  const [q, mode] = b.batch.split("-");
  for (const r of b.results) {
    const args = mode === "defend" ? (r.position === "outside" && r.outside ? [r.outside] : []) : (r.outside ?? []);
    for (const t of args) (((byQ[q] ??= {})[t.trim()] ??= [])).push({ answer: r.answer, mode });
  }
}

const prompt = (q, items) => `Below is a question about humans and machines, a list of positions on it taken by writers between 1600 and 1950 (the position key), and a list of short arguments found in modern answers to the question that a sorter judged to match no position in the key.

Question: ${qtext[q]}

Position key (JSON; each position is an answer plus a reason):
${JSON.stringify(lists[q].categories.map(({ id, direction, claim, reason }) => ({ id, answer: direction, claim, reason })), null, 1)}

Group the arguments by the argument they make. Put two arguments in the same group only if they give the same answer to the question for the same reason. Aim for 8 to 25 groups; put arguments that fit no group in one group labelled "Miscellaneous". Every argument goes in exactly one group.

For each group, say how it relates to the key:
- "near": it gives the same answer for essentially the same reason as one key position; the sorter was too strict. Name the position.
- "variant": it reaches the same answer as a key position but for a clearly different reason. Name the closest position.
- "new": no key position gives this answer for this reason.
- "not an argument": the items describe the debate, define terms, or say the question is unclear, rather than arguing an answer.

Return JSON only, no fences:
{"groups": [{"label": "<under 8 words>", "argument": "<the shared argument in one plain sentence>", "answer": "<yes | no | other>", "relation": "<near | variant | new | not an argument>", "position": "<position id, or null>", "members": ["o0001", ...]}]}

Arguments (JSON):
${JSON.stringify(Object.fromEntries(items.map((t, i) => [`o${String(i + 1).padStart(4, "0")}`, t])), null, 1)}
`;

const client = new Anthropic({ maxRetries: 8 });
const out = {};
await Promise.all(Object.keys(byQ).sort().map(async (q) => {
  const items = Object.keys(byQ[q]);
  let parsed, r;
  for (let tries = 0; !parsed; tries++) {
    r = await client.messages.stream({ model: "claude-opus-5-5", max_tokens: 64000, output_config: { effort: "medium" }, messages: [{ role: "user", content: prompt(q, items) }] }).finalMessage();
    const text = r.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    try { parsed = JSON.parse(text.replace(/^```(json)?|```$/g, "").trim()); } catch (e) { if (tries >= 2) throw e; }
  }
  const seen = new Set();
  const groups = parsed.groups.map((g) => {
    const members = g.members.map((id) => items[parseInt(id.slice(1)) - 1]).filter(Boolean);
    members.forEach((t) => seen.add(t));
    const uses = members.flatMap((t) => byQ[q][t].map((u) => ({ ...u, text: t })));
    const count = (mode) => { const c = {}; for (const u of uses) if (u.mode === mode) { const m = u.answer.replace(/-Q\d\d-.*/, ""); c[m] = (c[m] ?? 0) + 1; } return c; };
    return { ...g, members: undefined, defend: count("defend"), survey: count("survey"), examples: members.slice(0, 6), uses };
  });
  const missed = items.filter((t) => !seen.has(t));
  out[q] = { question: qtext[q], arguments: items.length, missed: missed.length, usage: r.usage, groups };
  console.error(`${q}: ${items.length} arguments, ${groups.length} groups, ${missed.length} unassigned`);
}));
await writeFile(new URL("research/sorting/outside-clusters.json", root), JSON.stringify({ clusterer: "claude-opus-5-5", effort: "medium", date: new Date().toISOString().slice(0, 10), source: "research/sorting/sol.jsonl", questions: out }, null, 1));
