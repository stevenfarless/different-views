# Different Views

A portable dataset of supplemental study notes for passages where Christians
disagree. Each entry presents the main readings of a passage side by side:
the best arguments for each view, each view's strongest response to the
others, and the sources behind them. No entry declares a winner.

The guiding principle: challenge your belief. If true, it will emerge
stronger. If false, it should yield to truth. A reader who finishes an entry
should understand why serious, Scripture-honoring Christians land in
different places, and should be better equipped to weigh the texts
personally.

## Status

Early development. A basic preview site is public for editorial and demo
purposes (see below), but the dataset itself is still being built and
reviewed. Entries marked `"status": "draft"` have not yet been reviewed
and should not be treated as finished.

## Preview site

https://stevenfarless.github.io/different-views/

A very basic proof of concept: a passage selector showing the Berean
Standard Bible text beside any Different Views entry covering the
selected passage. It is a content preview for editorial and demo
purposes, not a daily Bible.

New content appears automatically. On every push to `main`, the
`pages.yml` workflow validates the dataset, runs `tools/build_site.py`
to generate a manifest from everything under `data/`, and deploys the
site to GitHub Pages. Adding an entry JSON file and pushing is all it
takes; the page reads the generated manifest and hardcodes no entries.

The first topic is conditional immortality (annihilationism) versus eternal
conscious torment (traditionalism). The two names on each side are related
but not exact synonyms; the topic file explains the difference in plain
English.
Planned topics include baptism, the millennium, and election.

## What this is for

The dataset was started to feed a "Different Views" section in a Bible
reading app, but it is designed from the start as a universal, portable
format. Any Bible project, app, website, or study tool should be able to
consume it with minimal work:

- Plain JSON files, one entry per file, plus a JSONL export per topic.
- Entries are keyed by Scripture reference only. No Bible translation text
  is embedded, so the notes pair with any translation and stay
  license-clean.
- No dependencies, no build step, no proprietary tooling. A JSON parser is
  all a consumer needs.
- A JSON Schema (`schema/entry.schema.json`) defines and validates every
  entry.

## Repository layout

```
data/
  <topic-id>/
    topic.json          Topic metadata: question, view definitions, bibliography
    entries/
      <entry>.json      One entry per passage or passage group
    entries.jsonl       Generated JSONL export of all entries in the topic
schema/
  entry.schema.json     JSON Schema for entries
  topic.schema.json     JSON Schema for topic files
docs/
  format.md             Full format specification
examples/
  example-entry.json    A minimal annotated example entry
tools/
  validate.py           Validates all data against the schema rules
  export_jsonl.py       Regenerates the JSONL exports
```

## How another project would consume it

1. Copy or vendor the `data/` directory, or fetch the JSONL export for a
   topic.
2. Index entries by passage. Each entry lists its passages as structured
   references (USFM book code, book slug, chapter, verse range), so
   matching an entry to the passage a reader is viewing is a simple range
   check.
3. Render the `question`, the `framing` note, and each view's `summary`,
   `arguments`, and `response_to_other_views`. Show the `status` field
   honestly if an entry is still a draft.
4. Render `further_debate` on each entry (topic items are inherited by
   every entry; entry items are passage-specific). These point to longer
   debate articles. While an article is unpublished its item has
   `status: "coming-soon"` and no `url`, and consumers show the title
   with a "coming soon" note as a dummy link; the link activates when
   the article publishes and the item gains a `url` and
   `status: "published"`.
5. Credit the dataset and keep the license notice with the data (see
   License below).

See `docs/format.md` for the full specification, including versioning rules.

## Editorial standard

Every entry is held to the same standard:

- **Best arguments for each side.** Each view is presented at its
  strongest, in terms its own defenders would recognize.
- **No declared winner.** Entries do not announce which view is correct,
  and no section may let a reader recover a hidden verdict.
- **No strawmen.** A view's response section answers the other side's
  strongest form, not its weakest.
- **Honest weight.** A minority view is never presented as consensus, and
  a majority view is never presented as beyond question. Where historical
  reception matters, it is stated plainly and its weight is left for the
  reader to judge.
- **Attributed claims.** Contested conclusions are attributed to the view
  that holds them, never stated in editorial voice.
- **Original writing.** Notes are written for this dataset. Modern
  copyrighted works are cited in the bibliography, never copied.
  Public-domain sources may be quoted with attribution.
- **Layman-first, without talking down.** The lay reader is the priority,
  and the learned reader should never feel their intelligence insulted.
  Every entry leads with a plain-English summary that carries the point on
  its own; the depth (arguments, original-language terms, sources) sits
  underneath for readers who want it. Technical terms are introduced and
  defined on first use, never assumed, and where two terms are related but
  not interchangeable, both are named together and the difference is
  stated plainly. Nothing is dumbed down except the jargon: the substance
  of each argument stays at full strength.
- **Translation-neutral.** Quotations, where needed, follow the Berean
  Standard Bible, but entries are keyed by reference so they work beside
  any translation.

## Validation

```
python3 tools/validate.py        # validate all entries and topic files
python3 tools/export_jsonl.py    # regenerate JSONL exports after edits
```

Both scripts use only the Python standard library. CI runs validation on
every push.

## License

GPLv3, for now. The data license is provisional while the repository is
private. A permissive data license such as CC BY 4.0 would maximize
portability for other Bible projects, and that decision will be made before
any public release. Until then, treat the contents as private development
material.
