# Humanity's First Exam

Positions on machines and human autonomy from 1600–1950, used as a position key
for testing language models.

A project by Benjamin Breen (UC Santa Cruz) and Nathan Davies. Funded by the
Cosmos Institute's grants on AI and human autonomy.

## Status

The working source list contains 291 works. The theme list and 40 questions
remain candidates. Earlier pipeline pilots are records, not findings; the
prototype site is preserved on the `prototype` branch.

The method is in [docs/method.md](docs/method.md). In short: for each of 40
questions we list the distinct answers given in 1600–1950 sources, ask many
language models each question 50 times, and measure how widely each model's
answers spread across that list. A six-question pilot reports on 8 December
2026. How the six pilot keys were made is recorded in
[research/keys/PROCEDURE.md](research/keys/PROCEDURE.md).

## Data

| File | Contents |
|---|---|
| `data/themes.json` | Themes: slug, question, summary, direction, works |
| `data/works.json` | Works: author, title, year, language, form, Wikidata IDs |
| `data/models.json` | Planned respondents |

See [docs/architecture.md](docs/architecture.md) for the data model and
routes, and [AGENTS.md](AGENTS.md) for project rules.

## Running

```bash
npm install
npm run dev
```

Next.js 16, React 19, Tailwind 4. Deployed on Vercel.
