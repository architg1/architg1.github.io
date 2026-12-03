// ---------------------------------------------------------------------------
// Helpers for the `notes` content collection (src/content/notes/<slug>/).
// ---------------------------------------------------------------------------
import { getCollection, type CollectionEntry } from 'astro:content';
import { decodeEntities } from './text';

export type Note = CollectionEntry<'notes'>;

/**
 * Notes, newest first. Drafts are included while running `npm run dev` so you
 * can see them on the real page as you write, and left out of every build.
 * Unlisted notes are left out of lists unless `includeUnlisted` is set (the
 * page itself is still built, see pages/notes/[id].astro).
 */
export async function getNotes({ includeUnlisted = false } = {}): Promise<Note[]> {
  const items = await getCollection('notes', ({ data }) =>
    (import.meta.env.DEV || !data.draft) && (includeUnlisted || import.meta.env.DEV || !data.unlisted));
  return items.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** True once at least one note is published and listed (shows "Notes" in the nav). */
export async function hasPublishedNotes(): Promise<boolean> {
  return (await getCollection('notes', ({ data }) => !data.draft && !data.unlisted)).length > 0;
}

export const noteHref = (n: Note) => n.data.source ? n.data.url : `${import.meta.env.BASE_URL}notes/${n.id}/`;

/**
 * The opening of a note as plain text, for the lead on /notes/: the post's
 * HTML without figures, footnote markers and widgets, cut at a word boundary
 * after roughly `max` characters.
 */
export function noteExcerpt(n: Note, max = 340): string {
  const body = decodeEntities(
    (n.body ?? '')
      .replace(/<(figure|form)\b[\s\S]*?<\/\1>/g, '')
      .replace(/<a class="footnote-anchor"[^>]*>[^<]*<\/a>/g, '')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ').trim();
  if (body.length <= max) return body;
  const cut = body.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.—–-]+$/, '') + '…';
}
