"""Builds research/keys/references-revised.json from the 3 December lists
(research/keys/references.json) and the changes Ben accepted on 5 December 2026
(docs/proposals/2026-12-05-key-additions.md). The 3 December file is not changed.

Each changed position keeps its 3 December wording under "original". Positions
added on 5 December carry "added". "sources_added" names the period passages
found after model answers were read; their quotations are in
research/keys/outside-search.json and have not been checked against page images.

Usage: python3 scripts/revise-keys.py

Do not rerun without care: the yes, no, partly and neither labels in references-revised.json were
edited by hand on 6 and 7 December 2026, and a rerun puts the 5 December labels back.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
old = json.loads((ROOT / "research/keys/references.json").read_text())

# Reworded positions: id -> (claim, reason, sources added). None keeps the wording.
WIDEN = {
    "Q30": {
        "n1": ("Yes: invention brings out what God placed in nature.", "God placed uses and powers in nature for humans to find.", ["Ewbank 1855"]),
        "n2": ("Yes: invention supplies the human welfare God wills.", "God wills comfort, relief from want and suffering, and a better lot for the poor.", ["Blakely 1856, pp. 125-129"]),
        "n3": ("Yes: invention carries out God's command to subdue the earth.", "God gave humans dominion over nature, and invention also lightens the curse of toil laid at the Fall.", ["Blakely 1856, pp. 102-103", "Simpson 1847", "Ure 1835"]),
        "n4": ("Yes: Providence gives each invention when it is needed.", "The timing and the benefits of inventions show God's care.", ["Read 1851", "Russell 1886"]),
        "n5": ("Yes: using the inventive mind falls within God's plan.", "God made the inventive mind and a world fitted to it.", ["Ray 1692", "Mears 1857", "Ewbank 1855"]),
        "n6": ("Yes: a design larger than any inventor works through invention.", "It moves toward an end God intends, beyond any one inventor or generation.", ["Dick 1829, p. 305"]),
        "n10": ("No: faith in the machine is a substitute religion.", "It worships human work in God's place.", ["Mumford 1934, pp. 53-54", "Evans 1935"]),
        "n15": ("No: invention oversteps limits God set for humans.", "It comes from pride and the wish to usurp God.", ["Gandhi, Hind Swaraj ch. X"]),
        "n13": (None, None, ["Pius XI, Vigilanti Cura 1936"]),
    },
    "Q01": {
        "n1": ("No: a machine only works out what its maker built in and supplied.", "A result that surprises us was already fixed by its design and its data.", ["Babbage 1837", "Hartree 1949", "Bush 1945"]),
        "n2": ("No: a machine cannot set its own problems or choose what to work on.", "It has no initiative.", ["Winship 1921"]),
        "n3": ("No: originating needs a mind, and a machine has none.", "A machine is matter arranged by someone else, without reason, will, feeling or consciousness.", ["Leibniz 1714", "Jefferson 1949", "Maryland State Teachers' Association 1904"]),
        "n5": ("Yes: a machine can work out consequences its maker never drew.", "Its results can be unforeseen by the maker and can surprise him.", []),
        "n6": (None, None, ["Twain 1906"]),
    },
    "Q08": {
        "n1": ("Yes: organisms reproduce and build themselves.", "No machine makes another machine or its own parts.", ["Rignano 1930"]),
        "n2": ("Yes: an organism grows and makes, replaces and maintains its own parts from within.", "A machine is assembled from outside and only wears out.", ["Beale 1875", "Hobhouse 1901", "Kirkpatrick 1909", "Russell 1945, pp. 172-173"]),
        "n3": (None, None, ["Prater 1843", "Hobhouse 1901, p. 15"]),
        "n6": ("No: the organism is itself a machine under the same physical laws.", "Repairing itself is one of its mechanical workings.", ["Wells, Huxley and Wells 1931", "Hutchinson 1909", "Bernard 1865"]),
        "n9": ("Not in principle: no machine yet repairs itself as organisms do, but one could be made to.", "Self-repair is something machines lack at present, not something they could never have, so the difference is one of present fact.", ["Loeb 1906", "Haberlandt 1901"]),
    },
    "Q18": {
        "n1": ("Diminishes: the skill of the work passes into the machine.", "The worker is left to follow the machine's routine.", ["Hobson 1894", "Sturt 1923"]),
        "n3": (None, None, ["Hobson 1894"]),
        "n5": ("Develops: tending a machine calls for attention, thought and judgment.", "The machine takes the monotonous part of the work and leaves the part that needs judgment.", ["Marshall 1890/1907", "Higgins 1901"]),
        "n9": (None, None, ["Veblen 1904, pp. 308-309", "Hobson 1894"]),
        "n12": ("It depends on who controls the work and to what end.", "Where owners seek cheap, obedient labour machines degrade the worker; under other arrangements they need not.", ["Cole 1917", "Hoxie 1915, pp. 34-35"]),
    },
    "Q23": {
        "n1": (None, None, ["Abercrombie 1830", "Sydney Smith 1850", "Kay 1888", "Beattie 1776"]),
        "n2": ("Yes: peoples and schools that work without writing remember far more.", "Those taught by listening and speaking can hold whole literatures in memory.", ["Caesar, Gallic War VI.14", "Jampel 1928"]),
        "n3": ("Partly: memory weakens for what is written down, not in general.", "What is written down need not be remembered, and one remembers where to find it instead.", ["Todd 1835"]),
        "n4": ("No: the act of writing fixes things in the mind.", "Taking notes, arranging them and putting things in one's own words is itself a way of remembering.", ["Beattie 1783", "Stewart 1792, ch. VI §III", "Seward 1910, p. 6"]),
        "n5": (None, None, ["Stewart 1792, ch. VI §V", "A. D. Smith 1832"]),
        "n6": ("It depends on how records are used.", "Used beside memory as an aid to recall they help; used in place of memory they weaken it.", ["Fuller 1642", "Beattie 1776", "Seward 1910, pp. 2-3"]),
        "n8": (None, None, ["Bush 1945"]),
    },
    "Q39": {
        "n4": ("Yes: the qualities that were loved are still there.", "Knowing how the being was made does not change what it is like.", ["Villiers 1886, II.IX", "Singer 1911", "Bode 1918", "del Rey 1938 (supporting)"]),
        "n5": ("Yes: a human's love can simply continue after the beloved becomes artificial.", "The beloved is still the same person to the lover, and the feeling goes on as before.", []),
        "n7": (None, None, ["Roback 1923", "Cohen 1931", "Villiers 1886, II.VI (Ewald)"]),
        "n9": ("No: love for an artificial being is love of oneself.", "The made being only gives the lover back his own wishes and opinions, and draws him away from other people.", ["Fuller 1895, p. 312"]),
        "n13": (None, None, ["Villiers 1886, V.II"]),
    },
}

# Positions added on 5 December: (id, direction, claim, reason, sources, note).
ADD = {
    "Q30": [
        ("a1", "yes", "Yes: invention is the means by which nations advance and the gospel reaches them.", "God intends nations to advance in civilisation and knowledge.", ["Dick 1829, pp. 293-294", "Dodd 1930", "Ray 1692"], "Ray writes of cultivation and building, not machines."),
        ("a2", "yes", "Yes: in inventing the human mind most resembles the mind of the Creator.", "Mastering matter through mechanism is the nearest approach of a finite mind to the infinite one.", ["Walker 1831"], ""),
        ("a3", "no", "No: there is no providence in invention.", "God does not act in the world; invention is the work of human science, which takes the place of providence.", ["Ingersoll 1885", "Holyoake 1896"], "Both write about science and providence in general. Wording made strict on 5 Dec 2026 after Ben's check: an answer that only says a divine purpose is unneeded or cannot be shown does not match."),
    ],
    "Q01": [
        ("a1", "yes", "Yes: a machine that learns from experience can come to outdo its maker.", "It takes its content from the world and not from its maker.", ["Ashby 1948"], ""),
        ("a2", "yes", "Yes: thinking and making are themselves mechanical.", "Machines select, adapt and decide, and the brain is a machine.", ["Herrick 1932", "Berkeley 1949"], "Both write about thinking in general."),
    ],
    "Q08": [
        ("a6", "no", "No: repair is not a mark of life.", "Non-living things such as crystals and flames also restore their own form.", ["Dastre 1903/1911", "Weizsäcker 1949"], "Neither passage is about machines. Weizsäcker needs the page image."),
        ("a7", "yes", "Yes: an organism repairs and maintains itself for ends of its own.", "A machine's ends are given to it by people.", ["Russell 1945, pp. 2 and 174"], "The passages speak of self-maintenance and do not name repair."),
    ],
    "Q18": [
        ("a5", "no", "Diminishes: employers deliberately take the knowledge of the work from the workers.", "Management keeps the knowledge and hands back only detailed instructions.", ["International Molders' Journal c.1914, in Hoxie 1915", "Donath 1927"], ""),
        ("a6", "other", "It depends on the worker's role and how much real decision-making it leaves.", "Overseeing and regulating machines develops judgment and self-direction; being one step in a line destroys them.", ["Mumford 1934"], ""),
        ("a7", "other", "Skill grows among some workers and shrinks among others.", "Those who design, manage and repair machines gain skill; those who tend them lose it.", ["Hobson 1894", "Jerome 1934"], ""),
        ("a8", "other", "It depends on the worker himself.", "The machine offers chances to think, and the worker's mind grows only if he takes them.", ["Higgins 1901"], ""),
    ],
    "Q23": [
        ("a1", "yes", "Yes, but the loss is to understanding, not recall.", "Knowledge kept in writing is mistaken for knowledge one has.", ["Plato, Phaedrus (second half)", "Montaigne 1580", "Federici 1939"], ""),
        ("a2", "other", "A little, but the gain outweighs it.", "Relieving the memory frees the mind for reasoning it could not otherwise manage.", ["Stewart 1792, ch. VI §V", "Conan Doyle 1891 (supporting)"], ""),
    ],
    "Q39": [
        ("a1", "no", "No: love needs a beloved who is free to choose.", "A made thing moved by its maker is not free, and its devotion is built in.", ["Solly 1861", "The Congregationalist 1868", "Jordan 1940", "Fuller 1895, pp. 309-310 (supporting)"], "The first three passages are about God and humankind, not a made companion."),
        ("a2", "yes", "Yes: it is unfair to demand more of the made being than of a human.", "People do not know what they themselves are either.", ["Villiers 1886, II.VI"], "Added by Claude without a call from Ben."),
    ],
}

# Broad groups: one sentence each, an answer and a kind of reason.
GROUPS = {
    "Q01": [
        ("No: everything a machine produces is fixed by what its maker built in and supplied.", ["n1", "n4"]),
        ("No: originating needs a mind (reason, will, initiative), and a machine has none.", ["n2", "n3"]),
        ("Yes: a machine can produce results its maker did not foresee or supply.", ["n5", "a1", "a2"]),
        ("Not yet: machines cannot do this now, but nothing rules it out later.", ["n7"]),
        ("It turns on what originating is: no one creates from nothing, or new ideas come from the invention itself.", ["n6", "n8"]),
    ],
    "Q08": [
        ("Yes: living things repair, renew and maintain themselves from within and for their own ends, and machines must be made and repaired from outside.", ["n1", "n2", "n3", "a7"]),
        ("No: organisms are themselves machines, only more complex.", ["n6", "n8", "a4"]),
        ("No: self-repair does not set life apart. Machines extend the body, depend on outside help as some plants do and wear out as bodies do, and non-living things also restore their form.", ["n4", "n5", "n7", "a6"]),
        ("Not in principle, or not settled: the difference holds today, but machines may come to repair themselves, or science cannot yet say.", ["n9", "a5"]),
    ],
    "Q18": [
        ("Diminishes: the skill and knowledge of the work pass to the machine or to management, and the worker is left to follow a routine.", ["n1", "n3", "a2", "a5"]),
        ("Develops: machine work trains attention, judgment, ingenuity or knowledge of a process.", ["n4", "n5", "n6", "n8", "n13"]),
        ("Both, or it depends: on how the work is arranged, on the worker's role, on who controls the work, or on the worker.", ["n9", "n10", "n11", "n12", "a6", "a7", "a8"]),
        ("The worker's skill and judgment are not what matters: the thinking belongs to management, or most workers do not want work that needs thought.", ["a3", "a4"]),
    ],
    "Q23": [
        ("Yes: relying on writing harms the mind. Memory that is not exercised weakens, or written knowledge is mistaken for knowledge one has.", ["n1", "n2", "a1"]),
        ("Partly, or memory is moved rather than lost: what is written down need not be remembered, and the record becomes part of how a person remembers or frees the mind for other work.", ["n3", "a2", "n8"]),
        ("No: writing things down strengthens memory or keeps what memory would lose.", ["n4", "n5"]),
        ("It depends on how one writes and reads: with attention and recall, or to avoid remembering.", ["n6", "n7"]),
    ],
    "Q30": [
        ("Yes: invention carries out what God intends for humans and the world.", ["n1", "n2", "n3", "n4", "n5", "n6", "a1", "a2"]),
        ("No: invention is human work, and any divine meaning is something people read into it.", ["n9", "n12", "a3"]),
        ("No: invention works against God, as pride, as worship of the machine, or by destroying what faith needs.", ["n7", "n10", "n14", "n15"]),
        ("It depends on use: invention has no purpose of its own and serves God or not according to how people use it.", ["n13"]),
        ("Invention takes on a sacred character of its own: it makes a new human-made world or new religions.", ["n8", "n11"]),
    ],
    "Q39": [
        ("No: the love depended on believing the beloved was alive, and it ends or is shown to be illusion when the truth is known.", ["n1", "n2", "n6"]),
        ("No: genuine love needs a beloved who thinks, feels and chooses for itself, and love for a made thing is self-love.", ["n7", "n9", "a1"]),
        ("Yes: the love stays genuine after the truth is known, because the feeling or the qualities loved persist, or because a human beloved is no different in the way that matters.", ["n13", "n14", "n5", "n4", "a2"]),
        ("Only by not facing it: the love lasts if the lover pretends, or it is really love for what the object stands for.", ["n10", "n11"]),
        ("It depends on who loves: artificial beings can genuinely love one another.", ["n3", "n12"]),
    ],
}

# Wording made strict later, after model answers were read: a note added to the position.
STRICT = {
    ("Q08", "n9"): "Wording made strict on 7 Dec 2026 after a repeat sort (Ben): an answer that says machines already repair themselves does not match. 5 Dec wording: 'Not in principle: organisms repair, maintain and renew themselves in ways no machine yet does.' / 'Nothing prevents a machine from doing the same, so the difference is one of present fact.'",
}

lists, groups = {}, {}
for q, lst in old["lists"].items():
    cats = []
    for c in lst["categories"]:
        c = dict(c)
        if c["id"] in WIDEN[q]:
            claim, reason, sources = WIDEN[q][c["id"]]
            if claim:
                c["original"] = {"claim": c["claim"], "reason": c["reason"]}
                c["claim"], c["reason"] = claim, reason
            if sources:
                c["sources_added"] = sources
        if (q, c["id"]) in STRICT:
            c["note"] = (c.get("note", "") + " " + STRICT[(q, c["id"])]).strip()
        cats.append(c)
    for id_, direction, claim, reason, sources, note in ADD[q]:
        assert id_ not in {c["id"] for c in cats}, (q, id_)
        cats.append({"id": id_, "direction": direction, "claim": claim, "reason": reason, "passages": [], "sources_added": sources, "added": "2026-12-05", "note": note})
    ids = [c["id"] for c in cats]
    grouped = [i for _, members in GROUPS[q] for i in members]
    assert sorted(ids) == sorted(grouped), (q, set(ids) ^ set(grouped))
    lists[q] = {**lst, "categories": cats}
    groups[q] = [{"id": f"g{n}", "label": label, "positions": members} for n, (label, members) in enumerate(GROUPS[q], 1)]

note = ("Revised lists, 5 Dec 2026. Built by scripts/revise-keys.py from the 3 Dec lists (references.json, unchanged) "
        "and the changes Ben accepted on 5 Dec 2026 (docs/proposals/2026-12-05-key-additions.md). All changes were made "
        "after reading model answers, so results are reported against both files. 'original' is a position's 3 Dec wording; "
        "'added' marks a position added on 5 Dec; 'sources_added' names passages from research/keys/outside-search.json, "
        "not yet checked against page images. Broad groups were drafted by Claude and are sentences the matching models sort on.")
out = ROOT / "research/keys/references-revised.json"
out.write_text(json.dumps({"note": note, "lists": lists, "groups": groups}, indent=1, ensure_ascii=False) + "\n")
print({q: len(l["categories"]) for q, l in lists.items()}, sum(len(l["categories"]) for l in lists.values()))
