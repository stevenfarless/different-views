"use strict";

// Book code (USFM), name, chapter count. Static canon data for the selector.
const BOOKS = [
  ["GEN", "Genesis", 50], ["EXO", "Exodus", 40], ["LEV", "Leviticus", 27],
  ["NUM", "Numbers", 36], ["DEU", "Deuteronomy", 34], ["JOS", "Joshua", 24],
  ["JDG", "Judges", 21], ["RUT", "Ruth", 4], ["1SA", "1 Samuel", 31],
  ["2SA", "2 Samuel", 24], ["1KI", "1 Kings", 22], ["2KI", "2 Kings", 25],
  ["1CH", "1 Chronicles", 29], ["2CH", "2 Chronicles", 36], ["EZR", "Ezra", 10],
  ["NEH", "Nehemiah", 13], ["EST", "Esther", 10], ["JOB", "Job", 42],
  ["PSA", "Psalms", 150], ["PRO", "Proverbs", 31], ["ECC", "Ecclesiastes", 12],
  ["SNG", "Song of Solomon", 8], ["ISA", "Isaiah", 66], ["JER", "Jeremiah", 52],
  ["LAM", "Lamentations", 5], ["EZK", "Ezekiel", 48], ["DAN", "Daniel", 12],
  ["HOS", "Hosea", 14], ["JOL", "Joel", 3], ["AMO", "Amos", 9],
  ["OBA", "Obadiah", 1], ["JON", "Jonah", 4], ["MIC", "Micah", 7],
  ["NAM", "Nahum", 3], ["HAB", "Habakkuk", 3], ["ZEP", "Zephaniah", 3],
  ["HAG", "Haggai", 2], ["ZEC", "Zechariah", 14], ["MAL", "Malachi", 4],
  ["MAT", "Matthew", 28], ["MRK", "Mark", 16], ["LUK", "Luke", 24],
  ["JHN", "John", 21], ["ACT", "Acts", 28], ["ROM", "Romans", 16],
  ["1CO", "1 Corinthians", 16], ["2CO", "2 Corinthians", 13],
  ["GAL", "Galatians", 6], ["EPH", "Ephesians", 6], ["PHP", "Philippians", 4],
  ["COL", "Colossians", 4], ["1TH", "1 Thessalonians", 5],
  ["2TH", "2 Thessalonians", 3], ["1TI", "1 Timothy", 6],
  ["2TI", "2 Timothy", 4], ["TIT", "Titus", 3], ["PHM", "Philemon", 1],
  ["HEB", "Hebrews", 13], ["JAS", "James", 5], ["1PE", "1 Peter", 5],
  ["2PE", "2 Peter", 3], ["1JN", "1 John", 5], ["2JN", "2 John", 1],
  ["3JN", "3 John", 1], ["JUD", "Jude", 1], ["REV", "Revelation", 22],
];
const BOOK_NAME = Object.fromEntries(BOOKS.map(([code, name]) => [code, name]));
const BSB_API = "https://bible.helloao.org/api/BSB";

let manifest = { topics: [] };
const entryCache = new Map();

const $ = (id) => document.getElementById(id);

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function badge(status) {
  return el("span", status, "badge");
}

async function loadManifest() {
  const res = await fetch("manifest.json");
  if (!res.ok) throw new Error("manifest " + res.status);
  manifest = await res.json();
  renderEntries();
}

function renderEntries() {
  const box = $("entries");
  box.replaceChildren();
  if (!manifest.topics.length) {
    box.append(el("p", "No entries yet."));
    return;
  }
  for (const topic of manifest.topics) {
    const heading = el("h3", topic.title + " ");
    heading.append(badge(topic.status));
    box.append(heading);
    if (topic.question) box.append(el("p", topic.question, "note"));
    const terms = renderTerminology(topic);
    if (terms) box.append(terms);
    const list = el("ul");
    for (const entry of topic.entries) {
      const item = el("li");
      const button = el("button");
      button.type = "button";
      const ref = entry.passages.map((p) => p.reference).join("; ");
      const line = el("span", ref + " ", "entry-ref");
      line.append(badge(entry.status));
      button.append(line, el("span", entry.title, null),
        el("span", entry.question, "entry-q"));
      button.addEventListener("click", () => {
        const p = entry.passages[0];
        if (BOOK_NAME[p.book]) {
          setSelector(p.book, p.chapter, p.verse_start, p.verse_end);
          showPassage();
        } else {
          showEntryDirect(topic, entry);
        }
      });
      item.append(button);
      list.append(item);
    }
    box.append(list);
  }
}

function setSelector(book, chapter, start, end) {
  $("book").value = book;
  $("chapter").value = chapter;
  $("verse-start").value = start;
  $("verse-end").value = end;
}

function currentSelection() {
  const book = $("book").value;
  const chapters = BOOKS.find(([code]) => code === book)[2];
  const chapter = Math.min(Math.max(1, Number($("chapter").value) || 1), chapters);
  let start = Math.max(1, Number($("verse-start").value) || 1);
  let end = Math.max(1, Number($("verse-end").value) || start);
  if (end < start) [start, end] = [end, start];
  setSelector(book, chapter, start, end);
  return { book, chapter, start, end };
}

function referenceText(sel) {
  const name = BOOK_NAME[sel.book];
  const range = sel.start === sel.end
    ? String(sel.start)
    : sel.start + "-" + sel.end;
  const chapters = BOOKS.find(([code]) => code === sel.book)[2];
  return chapters === 1
    ? name + " " + range
    : name + " " + sel.chapter + ":" + range;
}

function verseText(content) {
  return content.map((part) => {
    if (typeof part === "string") return part;
    if (part && typeof part.text === "string") return part.text;
    return "";
  }).join("").replace(/\s+/g, " ").trim();
}

async function showPassage() {
  const sel = currentSelection();
  $("passage-title").textContent = referenceText(sel) + " (BSB)";
  const box = $("passage");
  box.replaceChildren(el("p", "Loading..."));
  renderViews(sel);
  try {
    const res = await fetch(BSB_API + "/" + sel.book + "/" + sel.chapter + ".json");
    if (!res.ok) throw new Error("BSB " + res.status);
    const data = await res.json();
    const verses = data.chapter.content.filter(
      (item) => item.type === "verse" &&
        item.number >= sel.start && item.number <= sel.end);
    box.replaceChildren();
    if (!verses.length) {
      box.append(el("p", "No verses in that range. Check the verse numbers."));
      return;
    }
    for (const verse of verses) {
      const p = el("p");
      p.append(el("sup", String(verse.number)),
        document.createTextNode(verseText(verse.content)));
      box.append(p);
    }
  } catch (err) {
    box.replaceChildren(el("p",
      "Could not load the BSB text for this passage (" + err.message +
      "). Check your connection and try again."));
  }
}

function overlappingEntries(sel) {
  const found = [];
  for (const topic of manifest.topics) {
    for (const entry of topic.entries) {
      const hit = entry.passages.some((p) =>
        p.book === sel.book && p.chapter === sel.chapter &&
        p.verse_start <= sel.end && sel.start <= p.verse_end);
      if (hit) found.push({ topic, entry });
    }
  }
  return found;
}

async function loadEntry(entry) {
  if (!entryCache.has(entry.path)) {
    const res = await fetch(entry.path);
    if (!res.ok) throw new Error(entry.path + " " + res.status);
    entryCache.set(entry.path, await res.json());
  }
  return entryCache.get(entry.path);
}

// Passage outside the selector's canon (e.g. deuterocanon): show the
// entry directly; BSB text is not available for it.
function showEntryDirect(topic, entry) {
  const ref = entry.passages.map((p) => p.reference).join("; ");
  $("passage-title").textContent = ref;
  $("passage").replaceChildren(el("p",
    "This passage is outside the Berean Standard Bible's canon, " +
    "so its text is not shown here. The notes below cover it."));
  loadEntry(entry).then((full) => {
    $("views").replaceChildren(renderEntry(topic, full));
  }).catch((err) => {
    $("views").replaceChildren(el("p",
      "Could not load the notes (" + err.message + ")."));
  });
}

async function renderViews(sel) {
  const box = $("views");
  const found = overlappingEntries(sel);
  if (!found.length) {
    box.replaceChildren(el("p",
      "No Different Views entry covers " + referenceText(sel) + " yet."));
    return;
  }
  box.replaceChildren(el("p", "Loading notes..."));
  try {
    const nodes = [];
    for (const { topic, entry } of found) {
      nodes.push(renderEntry(topic, await loadEntry(entry)));
    }
    box.replaceChildren(...nodes);
  } catch (err) {
    box.replaceChildren(el("p", "Could not load the notes (" + err.message + ")."));
  }
}

// Plain-English glossary from the topic file, so related terms are
// introduced together before a reader meets them in an entry.
function renderTerminology(topic) {
  if (!topic.terminology || !topic.terminology.length) return null;
  const details = el("details", null, "terminology");
  details.append(el("summary", "Words used in this topic"));
  const dl = el("dl", null, "key-terms");
  for (const term of topic.terminology) {
    const label = term.also_called
      ? term.term + " (also called " + term.also_called + ")"
      : term.term;
    dl.append(el("dt", label));
    const dd = el("dd", term.plain);
    if (term.detail) dd.append(el("p", term.detail, "note"));
    dl.append(dd);
  }
  details.append(dl);
  return details;
}

// Longer debate articles for the topic or entry. Entry items come first,
// then topic items not already listed. A published item with a url is a
// real link; anything else is a dummy: title plus a "coming soon" note,
// styled link-like but not a focusable dead anchor.
function renderFurtherDebate(topic, entry) {
  const items = [];
  const seen = new Set();
  for (const item of [...(entry.further_debate || []),
                      ...(topic.further_debate || [])]) {
    const key = item.title + "|" + (item.url || "");
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(item);
  }
  if (!items.length) return null;
  const section = el("section", null, "further-debate");
  section.append(el("h4", "Further debate"));
  const list = el("ul");
  for (const item of items) {
    const li = el("li");
    if (item.status === "published" && item.url) {
      const link = el("a", item.title);
      link.href = item.url;
      li.append(link);
    } else {
      const dummy = el("span", item.title, "dummy-link");
      dummy.setAttribute("aria-disabled", "true");
      li.append(dummy, document.createTextNode(" "),
        el("span", "coming soon", "badge"));
    }
    if (item.note) li.append(el("p", item.note, "note"));
    list.append(li);
  }
  section.append(list);
  return section;
}

// Related entries, within the topic or across topics. Each related id
// is resolved against the manifest and shown as its passage reference
// plus title and question; clicking loads that passage and its entry.
function renderRelated(entry) {
  const ids = entry.related_entries || [];
  if (!ids.length) return null;
  const byId = new Map();
  for (const topic of manifest.topics) {
    for (const item of topic.entries) byId.set(item.id, { topic, entry: item });
  }
  const found = ids.map((id) => byId.get(id)).filter(Boolean);
  if (!found.length) return null;
  const section = el("section", null, "related-passages");
  section.append(el("h4", "Related passages"));
  const list = el("ul");
  for (const { topic, entry: related } of found) {
    const item = el("li");
    const button = el("button");
    button.type = "button";
    const ref = related.passages.map((p) => p.reference).join("; ");
    const line = el("span", ref + " ", "entry-ref");
    line.append(badge(related.status));
    button.append(line, el("span", related.title, null),
      el("span", related.question, "entry-q"));
    if (topic.id !== entry.topic) {
      button.append(el("span", topic.title, "entry-q"));
    }
    button.addEventListener("click", () => {
      const p = related.passages[0];
      if (BOOK_NAME[p.book]) {
        setSelector(p.book, p.chapter, p.verse_start, p.verse_end);
        showPassage();
      } else {
        showEntryDirect(topic, related);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    item.append(button);
    list.append(item);
  }
  section.append(list);
  return section;
}

function renderEntry(topic, entry) {
  const root = el("article");
  const heading = el("h3", entry.title + " ");
  heading.append(badge(entry.status));
  root.append(heading);
  root.append(el("p", topic.title, "note"));
  root.append(el("p", entry.question));
  if (entry.framing) root.append(el("p", entry.framing));
  const terms = renderTerminology(topic);
  if (terms) root.append(terms);

  for (const view of entry.views || []) {
    const section = el("section", null, "view");
    section.append(el("h4", view.name));
    if (view.summary) section.append(el("p", view.summary, "summary"));
    for (const arg of view.arguments || []) {
      const block = el("div", null, "argument");
      block.append(el("p", arg.claim, "claim"));
      if (arg.detail) block.append(el("p", arg.detail));
      const refs = (arg.references || []).map((r) => r.reference).join("; ");
      if (refs) block.append(el("p", refs, "refs"));
      section.append(block);
    }
    if (view.response_to_other_views) {
      section.append(el("p", "Response to the other view: " +
        view.response_to_other_views));
    }
    root.append(section);
  }

  if (entry.key_terms && entry.key_terms.length) {
    root.append(el("h4", "Key terms"));
    const dl = el("dl", null, "key-terms");
    for (const term of entry.key_terms) {
      const label = [term.term, term.original, term.language]
        .filter(Boolean).join(" - ");
      dl.append(el("dt", label), el("dd", term.note));
    }
    root.append(dl);
  }

  if (entry.sources && entry.sources.length) {
    root.append(el("h4", "Sources"));
    const list = el("ul", null, "sources");
    for (const source of entry.sources) {
      const text = [source.author, source.title,
        source.year ? "(" + source.year + ")" : null, source.note]
        .filter(Boolean).join(". ");
      list.append(el("li", text));
    }
    root.append(list);
  }

  const related = renderRelated(entry);
  if (related) root.append(related);

  const debate = renderFurtherDebate(topic, entry);
  if (debate) root.append(debate);
  return root;
}

function init() {
  const select = $("book");
  for (const [code, name] of BOOKS) {
    const option = el("option", name);
    option.value = code;
    select.append(option);
  }
  select.value = "MAT";
  setSelector("MAT", 25, 31, 46);
  $("selector").addEventListener("submit", (event) => {
    event.preventDefault();
    showPassage();
  });
  loadManifest()
    .then(showPassage)
    .catch((err) => {
      $("entries").replaceChildren(el("p",
        "Could not load the entry list (" + err.message + ")."));
      showPassage();
    });
}

init();
