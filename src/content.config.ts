import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { XMLParser } from 'fast-xml-parser';
import { readFileSync } from 'node:fs';

// Publications: one Markdown file per paper in src/content/publications/.
// Frontmatter carries the metadata; the Markdown body IS the abstract shown
// on the paper's own page. See src/content/publications/README.md for the
// full field reference and a copy-paste template.
const publications = defineCollection({
  // Exclude the README (docs, no frontmatter) and any _-prefixed scratch files.
  loader: glob({
    pattern: ['**/*.md', '!**/README.md', '!**/_*.md'],
    base: './src/content/publications',
  }),
  schema: z.object({
    title: z.string(),
    authors: z.array(z.string()), // full names; your own is auto-emphasised
    date: z.coerce.date(), // publication date — the year is derived from this
    venue: z.string(), // full venue name, e.g. "Benelux Conference on AI (BNAIC)"
    venueShort: z.string().optional(), // short badge, e.g. "BNAIC"
    volume: z.string().optional(), // journal volume, e.g. "29"
    issue: z.string().optional(), // journal issue, e.g. "9"
    pages: z.string().optional(), // page range or article number, e.g. "117375"
    // Manual position on the lists (1 = first); unset papers follow, newest first.
    order: z.number().optional(),
    type: z.string().optional(), // e.g. "Conference paper", "Journal article"
    note: z.string().optional(), // e.g. "Master's project", "Equal Author Contribution"
    award: z.string().optional(), // e.g. "Best Poster Honorable Mention" — rendered as a badge
    // Locally-hosted PDF: the filename of a PDF dropped in public/papers/, e.g.
    // "2024-playing-with-fire.pdf". Renders a "PDF" button linking to the copy on
    // this site, and drives the first-page thumbnail (scripts/build_thumbs.py
    // writes public/papers/thumbs/<stem>.jpg). Keep links.arxiv/doi/url for the
    // canonical online version.
    file: z.string().optional(),
    // Manual thumbnail override — a path relative to public/, e.g.
    // "papers/thumbs/2024-playing-with-fire.jpg" or any custom image. When set it
    // is used verbatim and the generator leaves it alone; otherwise the auto
    // thumbnail at papers/thumbs/<file-stem>.jpg is used when it exists.
    thumb: z.string().optional(),
    // Link-preview image (LinkedIn, Bluesky …), a path relative to public/, ideally
    // 1200×630. Defaults to papers/og/<file-stem>.jpg from scripts/build_thumbs.py.
    ogImage: z.string().optional(),
    // Any subset of these renders as an action button, in this order.
    links: z
      .object({
        pdf: z.string().optional(),
        arxiv: z.string().optional(),
        doi: z.string().optional(), // bare DOI, e.g. "10.1000/xyz"; linked automatically
        code: z.string().optional(),
        data: z.string().optional(), // dataset link, e.g. Zenodo / OSF / HF
        slides: z.string().optional(),
        poster: z.string().optional(),
        video: z.string().optional(),
        url: z.string().optional(), // any other canonical link
        urlLabel: z.string().optional(), // button text for `url`; defaults to "Link"
      })
      .nullish(), // tolerate `links:` left empty (parses as null)
    // Plain-language summary (1–3 sentences, no jargon) and key findings as
    // standalone claim sentences. Both render on the paper page above the
    // abstract and feed the meta description, JSON-LD and /llms.txt, so write
    // them the way you'd want a search engine or LLM to quote the paper.
    summary: z.string().optional(),
    keyFindings: z.array(z.string()).optional(),
    // One figure from the paper, shown below the key findings. `src` is a path
    // relative to public/, e.g. "papers/figures/2024-playing-with-fire.png".
    // Write the caption as a standalone claim, like a key finding: it is
    // visible text crawlers and LLMs can quote.
    figure: z
      .object({
        src: z.string(),
        caption: z.string(),
        alt: z.string(),
      })
      .optional(),
    // Optional raw BibTeX. If omitted, a sensible entry is generated for you.
    bibtex: z.string().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

// Notes: mirrored from a snapshot of the Substack RSS feed (the feed carries
// each post's full HTML) in src/data/substack.xml. Substack turns away
// GitHub Actions (HTTP 403), so the snapshot is refreshed locally with
// `npm run notes` after publishing a post, then committed.
// ponytail: Substack's feed only lists the ~20 newest posts; older ones drop
// off the site past that. Snapshot them to Markdown here if that ever matters.
const notes = defineCollection({
  loader: {
    name: 'substack',
    load: async ({ store, parseData }) => {
      const xml = new XMLParser({ ignoreAttributes: false }).parse(readFileSync('src/data/substack.xml', 'utf8'));
      const items = [xml.rss.channel.item ?? []].flat();
      store.clear();
      for (const it of items) {
        const id = new URL(it.link).pathname.split('/').filter(Boolean).pop()!;
        const html = it['content:encoded'] ?? '';
        const data = await parseData({
          id,
          data: { title: it.title, dek: it.description || undefined, date: it.pubDate, url: it.link, picture: it.enclosure?.['@_url'] },
        });
        store.set({ id, data, body: html, rendered: { html } });
      }
      // Pieces published elsewhere: listed with the notes, linking out.
      for (const { id, ...rest } of JSON.parse(readFileSync('src/data/external-notes.json', 'utf8'))) {
        store.set({ id, data: await parseData({ id, data: rest }), body: '' });
      }
    },
  },
  schema: z.object({
    title: z.string(),
    // One-sentence subtitle under the title (the Substack subtitle).
    dek: z.string().optional(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    unlisted: z.boolean().default(false),
    // The post on Substack (comments, likes, sharing live there).
    url: z.string(),
    // Set for pieces published elsewhere (src/data/external-notes.json): the
    // outlet's name. Such notes have no page here; they link straight to `url`.
    source: z.string().optional(),
    // Cover image (the feed's enclosure), shown when this note leads /notes/.
    picture: z.string().optional(),
    pictureAlt: z.string().optional(),
  }),
});

export const collections = { publications, notes };
