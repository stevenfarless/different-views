# Different Views format specification

Version 0.3.0. This document defines the dataset format. The machine-readable
definitions are `schema/entry.schema.json` and `schema/topic.schema.json`.
Where this document and the schema disagree, the schema governs validation
and this document should be corrected.

## Design goals

1. **Portable.** Plain JSON, one entry per file, plus a JSONL export per
   topic. No build step and no dependencies for consumers.
2. **Translation-neutral.** Entries contain Scripture references, never
   embedded translation text. The dataset pairs with any translation and
   carries no translation licensing burden.
3. **Passage-keyed.** Every entry declares the passage or passages it
   covers as structured references, so an app can match entries to what a
   reader is viewing with a simple range check.
4. **Topic-organized.** Entries belong to a topic (a disputed question).
   The topic file defines the views once; entries apply them to passages.
5. **Honest about maturity.** Every entry carries a review status and a
   version, so consumers can decide what to show.
6. **Layman-first.** A plain-English summary carries each point first;
   depth sits underneath. Technical terms are introduced and defined on
   first use, never assumed. The substance is never dumbed down, only the
   jargon, so a first-time reader and a specialist can use the same entry.

## Directory layout

```
data/<topic-id>/topic.json
data/<topic-id>/entries/<entry-slug>.json
data/<topic-id>/entries.jsonl        (generated, do not hand-edit)
```

Topic ids and entry slugs are lowercase kebab-case. An entry's `id` is
`<topic-id>/<entry-slug>` and matches its file path.

## Scripture references

A reference is an object:

```json
{
  "book": "MAT",
  "book_slug": "matthew",
  "chapter": 25,
  "verse_start": 31,
  "verse_end": 46,
  "reference": "Matthew 25:31-46"
}
```

- `book`: the three-letter USFM book code (`GEN`, `PSA`, `MAT`, `REV`, ...).
  This is the stable machine key.
- `book_slug`: lowercase kebab-case book name, for URLs and file paths.
- `chapter`: chapter number. References never span chapters; use multiple
  reference objects for a passage that does.
- `verse_start`, `verse_end`: inclusive verse range within the chapter.
  For a single verse, both are the same number. Omit both for a
  whole-chapter reference.
- `reference`: human-readable form, plain hyphens for ranges. Display
  convenience only; consumers should key on the structured fields.

Versification follows the common English Bible numbering. Where a passage's
numbering differs in other traditions, note it in the entry's `framing`.
Single-chapter books (Obadiah, Philemon, 2 John, 3 John, Jude) use
`chapter: 1` with the verse fields carrying the verse numbers, so Jude 7 is
chapter 1, verse 7, while the `reference` string keeps the customary form.

## Topic file

`topic.json` describes one disputed question:

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Kebab-case, matches directory name |
| `schema_version` | string | Format version the file follows |
| `title` | string | Human-readable topic title |
| `question` | string | The question at issue, stated neutrally |
| `description` | string | What the topic covers and what it does not |
| `status` | string | `draft` or `reviewed` |
| `terminology` | array | Optional. Plain-English glossary of the topic's terms (below) |
| `further_debate` | array | Optional. Longer debate articles for the whole topic (below); inherited by every entry |
| `views` | array | The views in dispute, defined once here |
| `bibliography` | array | Sources for the topic as a whole |

Each term in `terminology` exists so a reader meeting the topic's
vocabulary for the first time is not left guessing, especially where two
terms are related but not interchangeable:

| Field | Type | Notes |
| --- | --- | --- |
| `term` | string | The term as used in entries |
| `also_called` | string | Optional. A related name readers may meet elsewhere |
| `plain` | string | One or two plain-English sentences defining the term |
| `detail` | string | Optional. How the term relates to neighboring terms, and where writers differ in preference |

Consumers should render `terminology` near the top of a topic, before or
beside the first entry, so both names for a position are introduced
together at first mention.

Each view in a topic file:

| Field | Type | Notes |
| --- | --- | --- |
| `view_id` | string | Kebab-case, stable across entries |
| `name` | string | Display name |
| `summary` | string | The view in two or three sentences |
| `proponents` | object | `historical` and `modern` arrays of names |

## Entry file

One entry covers one passage or a small group of related passages within a
topic.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | `<topic-id>/<entry-slug>` |
| `schema_version` | string | Format version the entry follows |
| `topic` | string | Topic id |
| `status` | string | `draft` or `reviewed` |
| `version` | integer | Entry revision, starts at 1, increments on substantive edits |
| `title` | string | Short descriptive title |
| `passages` | array | Reference objects the entry covers |
| `question` | string | The question this passage raises, stated neutrally |
| `framing` | string | Neutral orientation: context, why Christians disagree here, what the passage does and does not settle |
| `views` | array | Each view applied to this passage (below) |
| `key_terms` | array | Optional. Original-language terms that matter |
| `sources` | array | Optional. Entry-specific bibliography |
| `related_entries` | array | Optional. Ids of related entries, within the topic or across topics (see Related passages) |
| `further_debate` | array | Optional. Longer debate articles for this entry (below) |

Each view in an entry:

| Field | Type | Notes |
| --- | --- | --- |
| `view_id` | string | Matches a view defined in the topic file |
| `name` | string | Display name, repeated for consumer convenience |
| `summary` | string | How this view reads this passage, two or three sentences |
| `arguments` | array | The view's key arguments from this passage |
| `response_to_other_views` | string | The view's strongest response to the other side's reading of this passage |
| `proponents` | object | Optional. `historical` and `modern` arrays, if entry-specific |

Each argument:

| Field | Type | Notes |
| --- | --- | --- |
| `claim` | string | The argument in one sentence |
| `detail` | string | The supporting explanation, layman-readable |
| `references` | array | Reference objects the argument rests on |

Each key term:

| Field | Type | Notes |
| --- | --- | --- |
| `term` | string | Transliterated term, e.g. `aionios` |
| `language` | string | `Greek`, `Hebrew`, or `Aramaic` |
| `original` | string | Optional. The term in its original script |
| `note` | string | What the term means and why it matters here, stated neutrally |

Each source:

| Field | Type | Notes |
| --- | --- | --- |
| `author` | string | Author or issuing body |
| `title` | string | Work title |
| `year` | integer | Optional. Year of the edition cited |
| `note` | string | Optional. What the source contributes |

## Related passages

`related_entries` links an entry to other entries a reader should see
next: the other passages where the same question arises, or a passage
in another topic where a neighboring question touches this one (for
example, Luke 16 in both the soul sleep and conditional immortality
topics). Ids are full entry ids (`<topic-id>/<entry-slug>`), so
cross-topic links need no extra machinery. Links should be reciprocal:
if entry A lists entry B, entry B lists entry A. Every entry should
link at least the most relevant others in its topic; no entry should
be an orphan, and linking everything to everything is not required.
Consumers should render each related entry as its passage reference
plus its title or question, clickable to load that passage and entry,
naming the other topic when the link crosses topics. The validator
checks that every related id exists.

## Further debate links

`further_debate` points readers to longer debate articles that treat a
topic or passage at full length, beyond what a study note can carry. It
may appear on a topic, on an entry, or both. Topic items are inherited
by every entry in the topic; entry items are specific to that entry.
Consumers should show the combined list on each entry, entry items
first, duplicates (same title and url) removed.

Each item:

| Field | Type | Notes |
| --- | --- | --- |
| `title` | string | The article's title, shown whether or not it is published |
| `url` | string or null | Optional. The article's address; omit it or set it to `null` while unpublished |
| `status` | string | `coming-soon` or `published` |
| `note` | string | Optional. One plain sentence on what the article covers |

Rendering rule: an item with `status: published` and a `url` is a real
link. Any other item is a dummy link: show the title with a "coming
soon" note, styled so readers can see a longer article is planned, but
not a working or focusable link. This lets a dataset announce articles
that are written but not yet public without exposing a private address.
The validator enforces the pairing: `published` requires a `url`, and
`coming-soon` must not carry one. When an article publishes, set its
`url` and flip `status` to `published`; no other change is needed.

## Editorial rules encoded in the format

The format exists to enforce the editorial standard in the README:

- `question` and `framing` are neutral. Contested conclusions belong
  inside a view, attributed to that view.
- Every view gets `arguments` and a `response_to_other_views`. An entry
  with a view missing either is incomplete.
- Plain English first, depth underneath. Summaries and framing must make
  sense to a reader with no theological vocabulary; technical and
  original-language terms are defined where they first appear, and
  related-but-distinct terms are named together with the difference
  stated. Arguments, key terms, and sources carry the full scholarly
  weight below the summary.
- `status: draft` means unreviewed. Consumers should not present draft
  entries as finished, and the dataset should not ship them silently.

## JSONL export

`entries.jsonl` in each topic directory holds one complete entry per line,
sorted by entry id. It is generated by `tools/export_jsonl.py` and checked
by `tools/validate.py`. Consumers that prefer a single file per topic can
use it directly; it contains exactly the same data as the entry files.

## Versioning

- `schema_version` versions the format itself, using semantic versioning.
  Additive optional fields are a minor bump. Renaming, removing, or
  changing the meaning of a field is a major bump.
- Each entry's integer `version` tracks that entry's content revisions.
- Consumers should tolerate unknown fields within the same major schema
  version.
