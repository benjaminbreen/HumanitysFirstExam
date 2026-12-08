# Design

The site's look as built. Choices Ben made are marked (Ben, date). The rest
is Claude's implementation of those choices and can change.

## Direction

- Minimal, clean, usable; good information density without clutter. No
  promotional copy or eyebrow labels. (Ben, 28 Sep 2026)
- Reference: the *tuppi* site. White ground, crisp black ink, a grotesque
  for the interface, mono for data. (Ben, 28 Sep 2026)
- No rounded outlined boxes where plain rules will do; compact controls.
  (Ben, 28 Sep 2026)

## Type

Four families, one job each, plus one alternate:

- **Silkscreen** (pixel face): wordmark, page titles, section heads, theme
  names. Always at multiples of 8px so it stays sharp. (Ben, 28 Sep 2026)
- **UnifrakturMaguntia** (blackletter): clicking a page title or section head
  swaps every Silkscreen element for it, and back; the choice is remembered
  per browser. (Ben, 28 Sep 2026)
- **Instrument Sans**: interface, running text, questions.
- **Newsreader**: period text at reading size (work titles, author lists,
  passages).
- **IBM Plex Mono**: data, IDs, column heads in tracked capitals, model
  answers.

The wordmark scrambles into random glyphs on hover and settles back. (Ben,
28 Sep 2026)

## Colour

Tokens are in `src/app/globals.css`; every token has a dark-mode value. A
colour never appears without a text label.

- Dark mode follows the system setting until the ◐ button in the header is
  clicked; the choice is then remembered per browser. The dark palette is a
  cool near-black (`#121316`) with off-white ink and dim rules, after
  *Things to Come*. (Ben, 13 Oct 2026)
- Oxblood `#8A2D22`: theme names. Cobalt `#2450C8`: links and external IDs.
  Green `#217A4B`: verified. Amber `#B07C1F`: provisional or pilot.
- Direction shapes (▲ ● ◆), each with its label.
- Leaderboard charts: each maker has a colour and a mark shape, shown in a
  legend (OpenAI blue circle, Anthropic orange square, Google green diamond,
  Alibaba brown triangle, Talkie magenta circle). Base models have hollow marks.
- Model answers have one colour rule: the side the answer took (green yes,
  violet no, grey other, amber outside the sources, pale grey unusable).
  The side headers in "Answers in the sources" use the same colours: a small
  square before the label and a coloured rule under it. (Ben, 7 Dec 2026)
  Amber is the passage grid's "no model gives it" colour. (Ben, 5 Dec 2026) The
  grid's blue (a frontier model or Qwen gave it) and magenta (only Talkie)
  name groups of models and are not reused. (Ben kept these four bright
  colours over a seven-group split, 6 Dec 2026.) No
  colour toggles; valence appears as text in the hover card and on the
  response page. (Ben asked for one simple rule, 28 Sep 2026.)

## Layout

- The theme index defaults to a list whose rows expand in place; cards are the
  alternative. (Ben, 28 Sep 2026)
- Each model answer is a hoverable square showing its coding and opening
  sentences; clicking opens a page for that answer with a map of all answers
  below. (Ben, 28 Sep 2026)
- The home page shows the dataset's state as a grid with one square per
  answer: verified, quotation unchecked, no quotation, held back. It
  replaces the counts that were in the intro. (Ben, 13 Oct 2026)
