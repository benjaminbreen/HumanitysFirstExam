"""Look up each author in data/works.json on Wikipedia and Wikidata.

Writes data/authors.json: one record per person, with the Wikidata ID, the
English Wikipedia short description, a portrait thumbnail from Wikimedia
Commons where one exists, and birth and death years. A match is kept only
if Wikidata says the item is a human whose lifespan fits the work's date.

Several author strings can name one person ("Alan Turing", "Alan M. Turing");
LOOKUP maps them to the same Wikipedia title. Strings that name more than one
person, or no findable person, get a record with no Wikipedia data.

data/author-portraits.json adds public-domain portraits found by hand for
people whose Wikipedia page has none; it is applied after the lookup.

Usage: python3 scripts/fetch-authors.py
"""

import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
UA = {"User-Agent": "research-site-author-lookup/0.1 (Python urllib)"}

# Author string in works.json -> English Wikipedia title.
LOOKUP = {
    "Samuel Butler (as 'Cellarius')": "Samuel Butler (novelist)",
    "Samuel Butler": "Samuel Butler (novelist)",
    "Augusta Ada King, Countess of Lovelace": "Ada Lovelace",
    "Condorcet": "Marquis de Condorcet",
    "Rudolph Hermann Lotze": "Hermann Lotze",
    "Alan M. Turing": "Alan Turing",
    "Gnaeus Flavius (Hermann Kantorowicz)": "Hermann Kantorowicz",
    "George Birdwood (quoted by A. K. Coomaraswamy)": "George Birdwood",
    "Bertha von Suttner (published anonymously as 'Jemand')": "Bertha von Suttner",
    "G. Valbert (Victor Cherbuliez)": "Victor Cherbuliez",
    "Lafcadio Hearn (Koizumi Yakumo)": "Lafcadio Hearn",
    "Henry George Atkinson (with Harriet Martineau)": "Henry George Atkinson",
    "Oliver Wendell Holmes": "Oliver Wendell Holmes Sr.",
    "Thomas Brown": "Thomas Brown (philosopher)",
    "Robert Willis": "Robert Willis (engineer)",
    "William Lawrence": "Sir William Lawrence, 1st Baronet",
    "Charles Knight": "Charles Knight (publisher)",
    # The son (1787–1824) wrote Remarks on Scepticism, not his father the Dean.
    "Thomas Rennell": "Thomas Rennell (scholar)",
    "W. Morrant Baker": "William Morrant Baker",
    "S. J. Meltzer": "Samuel James Meltzer",
    "Roger North": "Roger North (biographer)",
    # Authors of key passages (results.json).
    "Joseph Rickaby, S.J.": "Joseph Rickaby",
    "Eugène Rambert, quoted by Ferdinand Buisson": "Eugène Rambert",
    "Ferdinand Buisson, quoting H. Sonnet": "Ferdinand Buisson",
    "John Norris": "John Norris (philosopher)",
    "William Perkins": "William Perkins (theologian)",
    "Thomas Dick": "Thomas Dick (scientist)",
    "John W. Salmond": "John Salmond",
    "Robert Earl (judge, New York Court of Appeals)": "Robert Earl (judge)",
    "Arthur H. Smith": "Arthur Henderson Smith",
    'Samuel Butler (signed "Cellarius")': "Samuel Butler (novelist)",
    "Timothy Walker (unsigned)": "Timothy Walker (judge)",
    "Joshua G. Fitch": "Joshua Girling Fitch",
    "C. Judson Herrick": "Charles Judson Herrick",
    "Bernard Shaw": "George Bernard Shaw",
    "George C. M. Birdwood": "George Birdwood",
    "A. N. Whitehead": "Alfred North Whitehead",
    "J. C. L. Simonde de Sismondi": "Jean Charles Léonard de Sismondi",
    "Alfred T. Mahan": "Alfred Thayer Mahan",
    "Sir James Steuart": "James Steuart (economist)",
    "Joseph Le Conte": "Joseph LeConte",
    "E. S. Russell": "Edward Stuart Russell",
    "Alexander Svyatogor (pseudonym of Alexander Agienko)": "Alexander Svyatogor",
    "Thomas Browne": "Thomas Browne",
    "John Ray": "John Ray",
    "Charlotte M. Mason": "Charlotte Mason",
    "Adam Müller": "Adam Müller",
    "Timothy Walker": "Timothy Walker (judge)",
    "Gustav Wolff": "Gustav Wolff (biologist)",
    "William Dodd": "William Dodd (writer)",
    "Paul-Henri Thiry, baron d'Holbach": "Baron d'Holbach",
    "J.-C.-L. Simonde de Sismondi": "Jean Charles Léonard de Sismondi",
    "Villiers de l'Isle-Adam": "Auguste Villiers de l'Isle-Adam",
    "Zhuangzi": "Zhuang Zhou",
    "Shadworth H. Hodgson": "Shadworth Hodgson",
    "William B. Carpenter": "William Benjamin Carpenter",
    "Augustus Lane Fox Pitt-Rivers": "Augustus Pitt Rivers",
    "Enrico Ferri": "Enrico Ferri (criminologist)",
    "Nikolai Fedorov": "Nikolai Fyodorovich Fyodorov",
    "Douglas R. Hartree": "Douglas Hartree",
    "Alexander Bain": "Alexander Bain (philosopher)",
}

# Works first printed long after the author's death; skip the date check.
POSTHUMOUS = {"Roger North", "Plato (tr. Benjamin Jowett)"}

# Strings that name a group or no single person: no lookup.
GROUPS = {
    "Stafford Northcote and Charles Trevelyan",
    "Plenipotentiaries of the Hague Peace Conference",
    "Henry Head and Gordon Holmes",
    "Arturo Rosenblueth, Norbert Wiener and Julian Bigelow",
    "W. Phillips (letter in Auberon Herbert's collection)",
    "Lenient, quoted and endorsed by Ferdinand Buisson",
    "Schröter",
    "unsigned news report quoting Judge De Bolt",
    "Burroughs Adding Machine Company",
    "Amos A. Fries and Clarence J. West",
    "Anonymous (The Congregationalist)",
    "International Molders' Journal (editorial, quoted by Robert F. Hoxie)",
    "Cloth merchants of Leeds (Appleby & Sawyer, Bernard Bischoff & Sons, and 59 others)",
    "Leeds woollen workers (signed Joseph Hepworth, Thomas Lobley, Robert Wood, Thos. Blackburn)",
    "James Franck and six others (Committee on Political and Social Problems, Metallurgical Laboratory, Chicago)",
    "American trade unions (statement of objections compiled by Robert F. Hoxie for the U.S. Commission on Industrial Relations)",
}


def get(url):
    req = urllib.request.Request(url, headers=UA)
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code == 429 or e.code >= 500:
                print(f"  {e.code} on {url[:90]}; retrying", flush=True)
                time.sleep(int(e.headers.get("Retry-After") or 0) or 10 * (attempt + 1))
                continue
            raise
        except (urllib.error.URLError, TimeoutError) as e:
            print(f"  {e!r} on {url[:90]}; retrying", flush=True)
            time.sleep(2)
    return None


def summaries(titles):
    """Batch lookup on the Wikipedia Action API, 50 titles per request.

    Returns title -> {title, description, thumbnail, url, wikibase_item} or None.
    """
    out = {}
    titles = list(titles)
    for i in range(0, len(titles), 50):
        chunk = titles[i : i + 50]
        q = urllib.parse.urlencode({
            "action": "query", "format": "json", "formatversion": 2, "redirects": 1,
            "prop": "pageprops|pageimages|description|info", "inprop": "url",
            "ppprop": "wikibase_item|disambiguation", "piprop": "thumbnail", "pithumbsize": 330,
            "titles": "|".join(chunk),
        })
        d = get(f"https://en.wikipedia.org/w/api.php?{q}") or {}
        qy = d.get("query", {})
        alias = {}
        for kind in ("normalized", "redirects"):
            for r in qy.get(kind, []):
                alias[r["from"]] = r["to"]
        pages = {pg["title"]: pg for pg in qy.get("pages", [])}
        for t in chunk:
            final = t
            while final in alias:
                final = alias[final]
            pg = pages.get(final)
            pp = (pg or {}).get("pageprops", {})
            if not pg or pg.get("missing") or "disambiguation" in pp:
                out[t] = None
                continue
            out[t] = {
                "title": pg["title"],
                "description": pg.get("description"),
                "thumbnail": (pg.get("thumbnail") or {}).get("source"),
                "url": pg.get("fullurl"),
                "wikibase_item": pp.get("wikibase_item"),
            }
        time.sleep(5)
    return out


def year_of(claims, prop):
    for c in claims.get(prop, []):
        v = c.get("mainsnak", {}).get("datavalue", {}).get("value", {})
        m = re.match(r"([+-])(\d+)-", v.get("time", ""))
        if m:
            y = int(m.group(2))
            return -y if m.group(1) == "-" else y
    return None


def wikidata(qids):
    out = {}
    qids = list(qids)
    for i in range(0, len(qids), 50):
        ids = "|".join(qids[i : i + 50])
        d = get(
            "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json"
            f"&props=claims&ids={ids}"
        )
        for q, e in (d or {}).get("entities", {}).items():
            c = e.get("claims", {})
            image = None
            for s in c.get("P18", []):
                image = s["mainsnak"].get("datavalue", {}).get("value")
                break
            out[q] = {
                "human": any(
                    s["mainsnak"].get("datavalue", {}).get("value", {}).get("id") == "Q5"
                    for s in c.get("P31", [])
                ),
                "born": year_of(c, "P569"),
                "died": year_of(c, "P570"),
                "image": image,
            }
    return out


def commons_thumb(filename, width=330):
    f = urllib.parse.quote(filename.replace(" ", "_"))
    return f"https://commons.wikimedia.org/wiki/Special:FilePath/{f}?width={width}"


def slug(s):
    s = re.sub(r"\(.*?\)", "", s)
    s = re.sub(r"[^\w\s-]", "", s.lower(), flags=re.U)
    return re.sub(r"[\s_]+", "-", s).strip("-")


def main():
    works = json.loads((DATA / "works.json").read_text())["works"]
    by_author = {}
    for w in works:
        by_author.setdefault(w["author"], []).append(w)
    # Authors of passages in the position keys (used by the experiments pages)
    # who have no work in works.json.
    results = json.loads((DATA / "results.json").read_text())
    for q in results["questions"].values():
        for pos in q["positions"]:
            for psg in pos["passages"]:
                a = psg["author"]
                if a not in by_author or by_author[a][0].get("passage"):
                    by_author.setdefault(a, []).append({"year": psg.get("year"), "passage": True})

    titles = {LOOKUP.get(a, re.sub(r"\(.*?\)", "", a).strip()) for a in by_author if a not in GROUPS}
    pages = summaries(sorted(titles))
    wd = wikidata({p["wikibase_item"] for p in pages.values() if p and p.get("wikibase_item")})

    people, of_author, rejected = {}, {}, []
    for a, ws in by_author.items():
        title = None if a in GROUPS else LOOKUP.get(a, re.sub(r"\(.*?\)", "", a).strip())
        p = pages.get(title) if title else None
        q = p.get("wikibase_item") if p else None
        facts = wd.get(q, {}) if q else {}
        ok = bool(p and facts.get("human"))
        if ok:
            # The earliest dated work must fall within the person's adult life
            # (or a few decades after, for posthumous publication). Later
            # dates can be translations or editions.
            years = [w["year"] for w in ws if w["year"] is not None and not w.get("earlier")]
            b, d = facts.get("born"), facts.get("died")
            y = min(years) if years else None
            if a in POSTHUMOUS:
                y = None
            if y is not None and ((b is not None and y < b + 12) or (d is not None and y > d + 80)):
                ok = False
            if not ok:
                rejected.append((a, title, b, d, years))
        elif p:
            rejected.append((a, title, "not a human on Wikidata"))
        bare = re.sub(r",\s*S\.J\.$", "", a)  # "Michael Maher, S.J." and "Michael Maher" are one person
        key = q if ok else "x-" + slug(bare)
        of_author[a] = key
        if key in people:
            continue
        if ok:
            thumb = p.get("thumbnail")
            if not thumb and facts.get("image"):
                thumb = commons_thumb(facts["image"])
            people[key] = {
                "id": key,
                "name": p["title"],
                "wikidata": q,
                "description": p.get("description"),
                "url": p["url"],
                "image": thumb,
                "born": facts.get("born"),
                "died": facts.get("died"),
            }
        else:
            people[key] = {
                "id": key,
                "name": bare,
                "wikidata": None,
                "description": None,
                "url": None,
                "image": None,
                "born": None,
                "died": None,
            }

    extra = json.loads((DATA / "author-portraits.json").read_text())["portraits"]
    for key, rec in extra.items():
        # An entry with "image": null removes a Wikipedia page image that is not a portrait.
        if key in people and (rec["image"] is None or not people[key]["image"]):
            people[key]["image"] = rec["image"]

    out = {
        "note": "Built by scripts/fetch-authors.py from English Wikipedia summaries and Wikidata. "
        "Portraits are Wikimedia Commons thumbnails; a few found by hand are listed "
        "in data/author-portraits.json.",
        "people": sorted(people.values(), key=lambda r: r["name"]),
        "byAuthor": of_author,
    }
    (DATA / "authors.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    found = [r for r in people.values() if r["wikidata"]]
    print(f"{len(by_author)} author strings -> {len(people)} people; "
          f"{len(found)} on Wikipedia; {sum(1 for r in found if r['image'])} with a portrait")
    print("Rejected:")
    for r in rejected:
        print("  ", r)
    print("Not found:", [a for a, k in of_author.items() if k.startswith("x-") and a not in GROUPS])


if __name__ == "__main__":
    main()
