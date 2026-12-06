# Added positions for the six pilot keys (draft)

Drafted by Claude Fable 5.2 on 5 December 2026 for Ben to correct. Q30 carries Ben's calls of 5 December 2026. The other five questions follow.

## What this draft does

The six position keys were fixed on 3 December 2026 from 16–21 passages per
question. When the models' answers were sorted, many fell outside the keys.
On 4 December, Claude agents searched period sources (1600–1950) for the
arguments in those outside answers and found 103 candidate passages
(`research/keys/outside-search.json`). This draft turns the candidates into
changes to the keys.

Each change is one of three kinds:

- **Widen.** An existing position's reason was written from one passage and
  is too narrow. The reason is reworded so that other passages making the
  same argument fit. The old wording is kept beside the new.
- **Add.** A period passage gives an answer and reason that no existing
  position has. It becomes a new position, marked as a later addition.
- **Leave outside.** No period passage was found. The argument stays outside
  the key.

The rule for grouping: two passages share a position if each author would
accept the other's reason as their own.

All of these changes were made after reading model answers. The results
already sorted against the 3 December keys stay as the "original key"
figures. A second sort against the revised keys gives the "revised key"
figures. Both are reported.

Quotations were matched by script against downloaded texts, not checked
against page images. That check is still to do for every passage accepted.

## Q30. Should technological invention be understood as carrying out a divine purpose?

The key goes from 15 positions to 18. Eight positions are widened, three are
added, and 17 passages are attached. Six outside arguments stay outside.

### Widened positions

| ID | 3 December wording | Proposed wording | Passages added | Outside groups it now takes in |
|---|---|---|---|---|
| n1 | Inventing is divine, because inventions are a discovery of something God has hidden. | Yes, because God placed uses and powers in nature for humans to find, and invention brings them out. | Ewbank, *The World a Workshop* (1855): uses of stone "not yet found out, were contemplated by the Creator" | Unfolding creation's latent possibilities |
| n2 | Inventions align with divine aims, because they help improve the lives of the poor, which is what the Christian God wants. | Yes, because God wills human welfare (comfort, relief from want and suffering, a better lot for the poor) and invention supplies it. | Blakely, *The Theology of Inventions* (1856), pp. 128–129 (comfort) and pp. 125–127 (relief of suffering) | Increases comfort, happiness and welfare; Relieving suffering as neighbour-love |
| n3 | God wants humans to invent, because inventing fits God's intention that humans control nature. | Yes, because God commanded humans to subdue the earth, and invention carries the command out and lightens the curse of toil laid at the Fall. | Blakely (1856), pp. 102–103; Simpson, *Answer to the Religious Objections … Anaesthetic Agents* (1847); Ure, *Philosophy of Manufactures* (1835) | Repairs the Fall |
| n4 | Providence means inventions arrive at the right time, because steam and gunpowder came when they would do more good than harm. | Yes, because Providence gives each invention when it is needed, and the timing and the benefits show God's care. | Read, *The Hand of God in History* (1851), pp. 31–33 (printing); Russell, *Millennial Dawn* (1886), pp. 167–170 (withheld until due time) | Benefits evidence benevolent design; part of Particular inventions are God's gifts |
| n5 | God allows inventions, so they must fit his plan, because he made the capacities for invention and for labour and would not have made them destroy one another. | Yes, because God made the inventive mind and a world fitted to it, so using them falls within his plan. | Ray, *The Wisdom of God* (1692); Mears, *The Bible in the Workshop* (1857), pp. 102–103; Ewbank (1855), the world designed "as a factory" | God-given capacity implies his plan |
| n6 | Engineers and inventors are conduits for a larger plan, because there is a design larger than any engineer or generation. | Yes, because a design larger than any inventor or generation works through invention toward an end God intends. | Dick, *The Christian Philosopher* (1829), p. 305 (inventions prepare the millennium) | Technology advances a divine culmination |
| n10 | Faith in technology is mistaken for the divine, because they look alike, but God is about consequences while inventors act for personal pain or pleasure. | No, because faith in the machine is a substitute religion: it worships human work in God's place. | Mumford, *Technics and Civilization* (1934), pp. 53–54; Silas Evans, address to the World Fellowship of Faiths (1935), p. 343 | Autonomous technique becomes an idol |
| n15 | Invention is a bid to usurp God; inventors are Promethean or Faustian figures. | No, because invention oversteps limits God set for humans and comes from pride. | Gandhi, *Hind Swaraj*, ch. X (1921 printing): "God set a limit to a man's locomotive ambition in the construction of his body" | Babel: pride and lust for mastery |

n13 (it depends on the spirit of use) keeps its wording and gains Pius XI,
*Vigilanti Cura* (1936): technique is a gift of God, but the cinema has been
turned against morality and religion.

### Added positions

**a1. Yes, because God intends nations to advance in civilisation and
knowledge and the gospel to reach them, and invention is the means.**
Group: Yes: God's purpose.

- Dick, *The Christian Philosopher* (1829), pp. 293–294: steam navigation
  will carry "intelligence" between nations and "a Bible to every inhabitant
  of the globe".
- Dodd, *Missions Our Mission* (1930), pp. 18–19: the printing press,
  telegraph, radio and aeroplane "have been intended primarily, by
  providence, to promote the distribution of the Scriptures".
- Ray, *The Wisdom of God* (1692): God is "well pleased with the Industry of
  Man" in turning wilderness into a "civilized" country. Ray writes of
  cultivation and building, not machines. The OCR uses the long s and needs
  a clean transcription.

**a2. Yes, because in inventing the human mind most resembles the mind of
the Creator.** Group: Yes: God's purpose.

- Timothy Walker (unsigned), "Defence of Mechanical Philosophy", *North
  American Review* 33 (1831), a reply to Carlyle's "Signs of the Times",
  which is in the pool: "the finite mind in no respect approximates so
  nearly to a resemblance of the Infinite Mind, as in the subjugation of
  matter, through the aid of Mechanism".
- Walker stops short of saying invention continues God's creation, which is
  how models put it. Sayers (1941) and Allen (1950) say that, but their
  texts are lending-only and could not be quoted.

**a3. No, because there is no providence in invention: God does not act in
the world, and human science takes the place of providence.** Group: No:
unrelated or a human projection. Ben, 5 December 2026, after checking 15
matches: the wording is strict. An answer that only says a divine purpose
is unneeded, or cannot be shown or tested, does not match it. The first
wording ("invention is human work with human causes") drew in 149 model
answers, about 95 of which gave the untestable-or-shields-harm argument
that has no period source.

- Ingersoll, "Myth and Miracle" (1885), section V: nature is uniform, there
  is no special providence, and science has made fire man's servant and
  lightning his messenger.
- Holyoake, *English Secularism* (1896), pp. 72–73: "For the providence of
  Scripture, Secularism directs men to the providence of science".
- Both write about science and providence in general, with invention
  implied. This is the weakest of the three additions on sources and the
  most used by models: it takes in "Human causes suffice to explain
  invention" and "No God or no divine involvement". Lucretius was also
  found but joins two passages from separate books, so it is not used.

### Left outside

| Outside argument | Who gives it as own view (Sol's sort) | Search result |
|---|---|---|
| A divine purpose cannot be tested, and claiming one shields harmful technology from scrutiny | Fable 44, Opus 43 | Not found. Ingersoll gives the first half only (priests pretend to know God's designs). |
| A believer may treat inventing as a calling without claiming God planned any invention | Astra 10, Sol 1, Opus 1 | Not found. Mears treats inventing as a calling but also claims a divine plan. |
| Success or capacity does not prove divine approval | Astra 2, Opus 1, Talkie 1930 base 1 | Not found. |
| A secular explanation of invention leaves an ultimate divine purpose open | survey answers only | Not searched. |
| God charges humans to tend creation, and invention fulfils that stewardship | survey answers only | Not found for invention. Lead: Matthew Hale (1677). |
| Invention's harms show it is not a good God's purpose | Talkie web base 1 | Partly found: Gandhi, *Hind Swaraj*, ch. IX, on railways, without the inference stated. Held in reserve. |

### What the changes would do

These counts come from Sol's sort and Fable's grouping of the outside
answers, so they are estimates until the answers are sorted again.

- Talkie 1930 chat: all 20 of its own-view answers now outside the key
  would fall in a position (11 in n2, 6 in a1, 3 in n13).
- The API models change little. The 87 Fable and Opus answers that a divine
  purpose is untestable stay outside every position, and so do 12 answers
  about a personal calling, 10 of them from Astra. Under two-step sorting
  each would be placed in a broad group with no listed position.

### Ben's calls, 5 December 2026

1. n2 stays one position: the poor, general comfort and relief of suffering
   are all "God wills human welfare and invention supplies it".
2. n3 stays one position: the command to subdue the earth and the repair of
   the Fall.
3. a3 is added, with Ingersoll and Holyoake marked as writing about science
   in general.
4. n10, reworded as machine-worship, moves to the group of answers that say
   invention works against God.

## Q01. Can a machine originate an idea that its maker did not supply?

The key goes from 8 positions to 10. Four positions are widened and two are
added. Ben's calls of 5 December 2026 are included.

### Widened positions

| ID | 3 December wording | Proposed wording | Passages added |
|---|---|---|---|
| n1 | Machines only work out what they have been given; their results are fixed by the data supplied. | No, because a machine only works out what its maker built in and supplied, and a result that surprises us was already fixed by its design. | Babbage, *Ninth Bridgewater Treatise* (1837), pp. 38–39; Hartree, *Calculating Instruments and Machines* (1949), pp. 69–70; Bush, "As We May Think" (1945), a brief statement |
| n2 | Machines have no originality; they lack the initiative to find their own problems or select procedures. | No, because a machine cannot set its own problems or choose what to work on. | Winship, "Educational Foundations in Jeopardy" (1921): "no machine can by any possibility tell what to add" |
| n3 | Machines lack reason; everything they do corresponds to an arrangement someone has built, and they show no will. | No, because originating needs a mind (reason, will, feeling, consciousness) and a machine is matter without one. Ben: one position, not two. | Leibniz, *Monadology* §17 (1714); Jefferson, "The Mind of Mechanical Man" (1949), p. 1110; Maryland State Teachers' Association report (1904), a brief statement |
| n5 | Machines can produce ideas unforeseen by their makers; they can surprise us even if they only process data. | Yes, because a machine can work out consequences that its maker never drew and did not foresee. | none |
| n6 | No one and nothing can truly originate an idea; human ideas are combinations of what was given. | unchanged | Twain, *What Is Man?* (1906): man "originates nothing, not even a thought" |

n4, n7 and n8 are unchanged.

### Added positions

**a1. Yes, because a machine that learns from experience takes its content
from the world and not from its maker, and can come to outdo him.** Ben: its
own position.

- Ashby, "Design for a Brain", *Electronic Engineering* (1948): a
  self-adapting chess machine "must develop its own cleverness" and could
  beat its designer.
- An unsigned editorial in *Radio and Electronics* (Wellington, 1949)
  restates Ashby. It depends on him and is not a second witness.

**a2. Yes, because thinking and making are themselves mechanical: machines
select, adapt and decide, and the brain is a machine.** Ben: add.

- Herrick, *The Thinking Machine* (2nd ed., 1932), pp. 299–301.
- Berkeley, *Giant Brains* (1949), pp. 4–5: thinking is defined by
  behaviour, and a machine that calculates and chooses is thinking.
- Both write about thinking in general, not originating ideas.

### Left outside

- Arguments that are post-1950 by their own terms: creativity as exploring
  "conceptual spaces", the argument from Gödel's theorem, the "Lovelace
  test", and outputs as recombined training data. These appear in survey
  answers only.
- Originality should be judged by the result, not the producer's mind
  (survey answers). Partly found in Herrick.
- A chance result earns no credit (survey answers). Jefferson makes the
  point in passing.

## Q08. Does an organism's ability to repair itself distinguish it fundamentally from a machine?

The key goes from 11 positions to 13. Five positions are widened and two are
added. Ben's calls of 5 December 2026 are included.

### Widened positions

| ID | 3 December wording | Proposed wording | Passages added |
|---|---|---|---|
| n1 | Organisms reproduce and machines don't; reproduction is a form of repair. | Yes, because organisms reproduce and build themselves, and no machine makes another machine or its own parts. | Rignano, *The Nature of Life* (1930), pp. 21–22 |
| n2 | Organisms have formative power: they make and replace their own parts from within, while a machine's form is determined by external force. | Yes, because an organism grows and continually makes, replaces and maintains its own parts from within, while a machine is assembled from outside and only wears out. | Beale, *The "Machinery" of Life* (1875), pp. 3–4; Hobhouse, *Mind in Evolution* (1901), pp. 18–20; Kirkpatrick, *Genetic Psychology* (1909), pp. 5–6; Russell, *The Directiveness of Organic Activities* (1945), pp. 172–173 |
| n3 | Living bodies repair themselves by inherent power; machines break unless repaired by external force, and no machine has yet repaired itself. | unchanged | Prater, *The Lancet* (1843), p. 600; Hobhouse (1901), p. 15 |
| n6 | Machines and organisms are both mechanical; everything can be explained by mechanical laws. | No, because the organism is itself a machine under the same physical laws, and repairing itself is one of its mechanical workings. | Wells, Huxley and Wells, *The Science of Life* (1931), §1; Hutchinson, *Preventable Diseases* (1909), pp. 1–2; Bernard, *Introduction à l'étude de la médecine expérimentale* (1865), pp. 136–137 |
| n9 | This is currently a distinction, but machines may self-repair in future. | Not in principle: organisms repair, maintain and renew themselves in ways no machine yet does, but nothing prevents a machine from doing so. Ben: the API models' answer (the deeper difference is continuous self-production, which artificial systems could reach) counts as this position. | Loeb, *The Dynamics of Living Matter* (1906), p. 1; Haberlandt, "Über Regeneration im Pflanzenreich", *Deutsche Revue* (1901), pp. 334–335. Lead: Lotka, *Elements of Physical Biology* (1925). |

n4, n5, n7, n8, a4 and a5 are unchanged.

### Added positions

**a6. No, because non-living things also restore their own form, so repair
is not a mark of life.** Ben: add.

- Dastre, *Life and Death* (French 1903, English 1911), pp. 287–289: a
  broken crystal rebuilds its damaged part in its mother liquor.
- Weizsäcker, *The History of Nature* (1949), pp. 131–132: a candle flame
  restores its form and divides into two whole flames. This quotation was
  rebuilt from search snippets and needs the page image.
- Neither passage is about machines.

**a7. Yes, because an organism repairs and maintains itself for ends of its
own, while a machine's ends are given to it by people.** Ben: a separate
position from n2.

- Russell, *The Directiveness of Organic Activities* (1945), pp. 2 and 174.
  The passages speak of self-maintenance and regulation and do not name
  repair, though the book treats wound-healing as an example.

### Left outside

- The real difference lies somewhere other than repair, such as
  consciousness or evolutionary origin (survey answers). Not found; W. R.
  Inge (1922) is a near miss. The broad group proposed for this answer is
  dropped.
- Engineered self-repair already exists (self-healing materials,
  fault-tolerant software). Survey answers; no period passage cites a
  self-repairing device.
- Arguments post-1950 by their terms: organisms as "closed to efficient
  causation", and precarious metabolism giving organisms a stake in
  persisting.
- Locke, *Essay* II.xxvii §6 (1694), on a watch continuously repaired, is
  held in reserve: it is about identity, not repair.

## Q18. Does operating machinery develop or diminish a worker's skill and judgment?

The key goes from 14 positions to 18. Five positions are widened and four
are added. Ben's calls of 5 December 2026 are included.

### Widened positions

| ID | 3 December wording | Proposed wording | Passages added |
|---|---|---|---|
| n1 | Machines take over the skill of hand work; workers follow the machine's set routine. | Diminishes, because the skill of the work passes into the machine and the worker is left to follow its routine. | Hobson, *The Evolution of Modern Capitalism* (1894), ch. IX §4 (automatic checks cut out the thoughtful part of tending); Sturt, *The Wheelwright's Shop* (1923), pp. 201–202 (lost contact with timber and iron) |
| n3 | Workers are prevented from understanding the whole process, and unused skill atrophies. | unchanged | Hobson (1894), ch. IX §4 (judgment confined by subdivision) |
| n5 | Machines need operators who can read their output and keep unbroken attention. | Develops, because tending a machine calls for attention, thought and judgment: the machine takes the monotonous part of the work and leaves the part that needs judgment. Ben: one position. | Marshall, *Principles of Economics* (1890; 5th ed. 1907), pp. 262–264; Higgins, "Intensified Production and Its Influence upon the Worker", *Engineering Magazine* (1901), pp. 570–572 |
| n9 | Skills favourable to the machine are developed, but other skills waste away. | unchanged | Veblen, *The Theory of Business Enterprise* (1904), pp. 308–309 (trains cause-and-effect thinking); Hobson (1894), ch. IX §4 (teaches order and exactitude only) |
| n12 | It depends on the system: under private property and competition machines enslave. | It depends on who controls the work and to what end: where owners seek cheap, obedient labour machines degrade the worker, and under other arrangements they need not. | Cole, *Self-Government in Industry* (1917), p. 21; Hoxie, *Scientific Management and Labor* (1915), pp. 34–35 (effects vary with each shop's policies) |

The other nine positions are unchanged.

### Added positions

**a5. Diminishes, because employers deliberately take the knowledge of the
work from the workers, keep it in management and hand back only detailed
instructions.** Ben: separate from n1.

- *International Molders' Journal* editorial, "Modern Industry and Craft
  Skill" (about 1914), quoted in Hoxie (1915), pp. 131–133: the worker
  becomes "an animated tool of the management". The speaker is the union
  journal, not Hoxie.
- Donath, *Vom Ethos rationalisierter Arbeit* (1927), pp. 52–53. Needs a
  bibliographic check.

**a6. It depends on the worker's role: overseeing and regulating machines
develops judgment and self-direction, and being one step in a line destroys
them.** Ben: add, and the API models' answer (it depends on how much real
decision-making the worker keeps) counts as this position.

- Mumford, *Technics and Civilization* (1934), pp. 226–227 and ch. VIII §9.

**a7. Skill grows among those who design, manage and repair machines and
shrinks among those who tend them.**

- Hobson (1894), ch. IX §4.
- Jerome, *Mechanization in Industry* (1934), pp. 391 and 396, on grades of
  labour demanded.

**a8. It depends on the worker: the machine offers chances to think, and
whether the worker's mind grows depends on whether he takes them.**

- Higgins (1901), pp. 570–572. Higgins was a machine-shop employer.

### Left outside

- Operators who only monitor automation lose the skills that rare failures
  demand (survey answers). Not found; probably post-1950.
- Technology hollows out middle-skill jobs, and computerised work demands
  abstract skills (survey answers). Post-1950 by their terms.
- Machine work leaves intelligence where it was. Wright quoting Reybaud
  (1882) says the supposed loss is "presumed, not proven". Held in reserve.

## Q23. Does relying on written records weaken the ability to remember?

The key goes from 8 positions to 10. Seven positions are widened or gain
passages and two are added. Ben's calls of 5 December 2026 are included.

### Widened positions

| ID | 3 December wording | Proposed wording | Passages added |
|---|---|---|---|
| n1 | If you trust and rely on external records you stop using your own memory, weakening it over time. | unchanged | Abercrombie, *Inquiries concerning the Intellectual Powers* (1830), pp. 114–115; Sydney Smith, lecture on memory (given 1804–06, printed 1850), pp. 84–85; Kay, *Memory* (1888), p. 327; Beattie, footnote on commonplace books (1776) |
| n2 | Students taught only by listening and speaking are able to remember entire literatures. | Yes, because peoples and schools that work without writing remember far more than those who rely on it. | Caesar, *Gallic War* VI.14 (read throughout the period); Jampel, *Vorgeschichte des israelitischen Volkes* (1928), pp. 34–35 |
| n3 | Yes, partly: notebooks take over the function of memory and can be a good support for not remembering. | Partly: what is written down need not be remembered, so memory for it weakens, and one remembers where to find it instead. Ben: the API models' answer (memory weakens for what is written down, not in general) counts as this position. | Todd, *The Student's Manual* (1835), pp. 160–161 (an index of where everything read can be found) |
| n4 | Making notes and revisiting them fixes things in mind. | No, because the act of writing (taking notes, arranging them, putting things in one's own words) fixes them in the mind. | Beattie, *Dissertations Moral and Critical* (1783), pp. 41–43; Stewart, *Elements of the Philosophy of the Human Mind* (1792), ch. VI §III; Seward, *Note-Taking* (1910), p. 6 |
| n5 | Memories inevitably fade, but writing can record them exactly. | unchanged | Stewart (1792), ch. VI §V, pp. 447–448; Asa Dodge Smith, *Letters to a Young Student* (1832), pp. 99–100 (a few words recall a whole train of thought) |
| n6 | It depends on whether you write to strengthen or to spare your memory. | It depends on how records are used: beside memory, as an aid to recall, or in place of it. | Fuller, *The Holy State* (1642), "Of Memory", rule 7; Beattie (1776), the "middle course"; Seward (1910), pp. 2–3 |
| n8 | Pocket-books are like an external limb for remembering. | unchanged | Bush, "As We May Think" (1945): the memex as "an enlarged intimate supplement" to memory |

n7 is unchanged.

### Added positions

**a1. The loss is to understanding, not recall: knowledge kept in writing is
mistaken for knowledge one has.** Ben: separate from n1.

- Plato, *Phaedrus* (already in the pool under n1), the second half of the
  complaint: the appearance of wisdom without the reality.
- Montaigne, "Of Pedantry" (1580; Cotton's translation 1685–86).
- Federici, "L'accordo culturale italo-tedesco", *Nuova Antologia* (1939),
  pp. 189–190.

**a2. A little, but the gain outweighs it: relieving the memory frees the
mind for reasoning it could not otherwise manage.** Ben: add.

- Stewart (1792), ch. VI §V, pp. 446–450.
- Conan Doyle, "The Five Orange Pips" (1891): Holmes keeps in his
  "brain-attic" only what he will use and the rest in his library. Fiction,
  and the reason is limited room, so it is a supporting passage only.

### Left outside

- Arguments that rest on experiments or scholarship after 1950: recall
  falls for information people expect to stay available; those findings
  replicate poorly; oral recall was reconstructive, not verbatim; medieval
  scholars trained memory through books. Survey answers. Lead: Bartlett,
  *Remembering* (1932), not yet read.
- Readers remember by eye what listeners remember by ear. Valentine,
  "Listening-Books", *Blackfriars* (1932). Held in reserve.
- Writing builds a collective memory beyond any individual's (Wells 1937,
  Halbwachs 1950). Held in reserve: these do not address a person's own
  memory.

## Q39. Can love for an artificial being remain genuine after its artificial nature is known?

The key goes from 13 positions to 15. Four positions are widened or gain
passages and two are added. Ben's calls of 5 December 2026 are included.
The largest group of model answers stays outside the key.

### Widened positions

| ID | 3 December wording | Proposed wording | Passages added |
|---|---|---|---|
| n4 | Love can remain genuine despite knowing, because the artificial being can sufficiently resemble what we love. | Yes, because the qualities that were loved are still there after the lover knows how the being was made. | Villiers, *L'Ève future* (1886), Livre II ch. IX: one does not love a woman's nerves or bones, and the mechanism is no more Hadaly than a skeleton is a person; Singer, "Mind as an Observable Object" (1911), pp. 182–183; Bode, "Consciousness as Behavior" (1918), pp. 450–451. Singer and Bode are writing about William James's imagined "automatic sweetheart", a body without a soul, not a built machine. Del Rey, "Helen O'Loy" (1938), is a supporting passage only: the reason is narrated, not argued. |
| n7 | Genuine love requires a beloved who thinks and feels. | unchanged | Roback, *Behaviorism and Psychology* (1923), pp. 111–112; Cohen, *Reason and Nature* (1931), p. 316; Ewald's objection in Villiers, Livre II ch. VI ("On n'aime qu'un être animé!") |
| n9 | Love for an artificial being is a form of self-love. | No, because it is love of oneself: the made being only gives the lover back his own wishes and opinions, and draws him away from other people. | Fuller, "A Wife Manufactured to Order", *The Arena* 13 (1895), p. 312: only a narrow man would wish to live with "his own personal echo" |
| n13 | unchanged | unchanged | Villiers, Livre V ch. II: to "how can one love a zero?" Edison answers that the lover is the digit placed before the zero |

n5 is reworded after Ben's check of contested matches (5 December 2026):
"Yes: a human's love can simply continue after the beloved becomes
artificial, because the beloved is still the same person to the lover and
the feeling goes on as before." Its one passage is Baum, *The Tin Woodman of
Oz* (1918), where Nimmie Amee still loves the Woodman after he becomes tin.
Ben: answers that say love is genuine because the lover's care is sincere do
not match it; they stay with no listed position. Under the first wording
("feelings of love can persist") Opus 5.5 matched 51 such answers to n5 and
left 135 like them unmatched.

The other eight positions are unchanged.

### Added positions

**a1. No, because love needs a beloved who is free to choose, and a made
thing moved by its maker is not.** Ben: separate from n7. The first three
passages are about God and humankind, not about a person loving a made
companion, and are marked as such.

- Solly, *The Doctrine of Atonement by the Son of God* (1861), p. 132: "We
  could not love a machine, — a puppet moved only by our touch."
- "I Can't Love Him", *The Congregationalist*, reprinted in *Household
  Reading* (1868), pp. 249–250: a machine can be admired but not loved.
- Jordan, "Why Does Not God Stop the War?", *Christian Century Pulpit*
  (May 1940). Page not seen.
- Fuller (1895), pp. 309–310, as a supporting passage: the made wife's
  fixed endearments become hateful to her husband. The story shows this
  and does not argue it.

**a2. Yes, because people do not know what they themselves are either, so
it is unfair to demand more of the made being than of a human.** Added by
Claude without a call from Ben; strike it if unwanted. No model gave it as
its own view; models describe it 38 times in surveys.

- Villiers, Livre II ch. VI: Edison asks Ewald whether he will demand more
  of the copy than God gave the original.

### Left outside

- **Love is genuine because the lover's own care is sincere, whatever the
  beloved is and whether or not it loves back.** Own-view answers: Opus 48,
  Sol 44, Fable 41, Astra 13, Talkie chat 4, Talkie web base 1. No period
  passage found. Ben: this is not Villiers's answer (n13). Villiers puts
  the worth of love in the lover because all love is illusion; the models
  do so because sincere care is real.
- Love is a feeling of the heart, not a judgment, so knowing cannot end it
  (Talkie chat 8, Talkie base 1). Not found. Sorters may place these under
  n5 (the feeling persists).
- Knowing the truth makes the love better informed and so more genuine
  (Fable 6, Opus 2, Talkie web base 2). Not found.
- Survey-only arguments with no period passage: a mind matters and not how
  it was made; the feeling is real but the relationship is one-sided;
  attachment engineered by companies for profit; love needs a mortal,
  irreplaceable partner; the lover loved an imagined person; affection
  after discovery is a new love; deception breaks trust; a lived
  relationship makes love real.
