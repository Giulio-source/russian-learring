import { studyItems } from "./session";
import { isDue, isLearned, isNew } from "./srs";
import { stripStress } from "./stress";
import type { Card, Dir, Progress, Section, Slot, Verb } from "./types";

/**
 * Logic of the "Elenco" screen: every word/verb of the Excel, in sheet order,
 * with a status derived from the same SRS functions the menu and sessions use.
 */

/** new = never studied · learning = seen, not learned · due = to review today · learned = box ≥ LEARNED_BOX. */
export type Status = "new" | "learning" | "due" | "learned";
export type StatusFilter = Status | "all";

export interface ListEntry {
  card: Card;
  /** Slots that make up the status: the chosen direction (words), plus "conj" for verbs. */
  slots: Slot[];
  status: Status;
}

/**
 * Status over all of an entry's slots: new if none was ever studied; due if any
 * is due today (it takes priority, it's what the next session will ask); learned
 * if all are learned; otherwise learning.
 */
export function statusOf(progress: Progress, card: Card, slots: Slot[], now: number = Date.now()): Status {
  if (slots.every(s => isNew(progress, card, s))) return "new";
  if (slots.some(s => isDue(progress, card, s, now))) return "due";
  if (slots.every(s => isLearned(progress, card, s))) return "learned";
  return "learning";
}

/** One entry per card/verb, in sheet order; slots come from `studyItems`, so they match the sessions. */
export function listEntries(
  section: Section, cards: Card[], verbs: Verb[], dir: Dir, progress: Progress, now: number = Date.now(),
): ListEntry[] {
  const byId = new Map<string, { card: Card; slots: Slot[] }>();
  for (const item of studyItems(section, cards, verbs, dir)) {
    const e = byId.get(item.card.id);
    if (e) e.slots.push(item.slot);
    else byId.set(item.card.id, { card: item.card, slots: [item.slot] });
  }
  return [...byId.values()].map(e => ({ ...e, status: statusOf(progress, e.card, e.slots, now) }));
}

/** Text for matching: lower case, no stress marks, ё = е. */
export function searchKey(s: string): string {
  return stripStress(s).toLowerCase().replace(/ё/g, "е").trim();
}

/** Entries matching the status filter and the query (in Russian, Italian or pronunciation). */
export function filterEntries(entries: ListEntry[], query: string, filter: StatusFilter): ListEntry[] {
  const q = searchKey(query);
  return entries.filter(e =>
    (filter === "all" || e.status === filter) &&
    (!q || [e.card.ru, e.card.it, e.card.pron].some(t => searchKey(t).includes(q))));
}

export function countByStatus(entries: ListEntry[]): Record<StatusFilter, number> {
  const c: Record<StatusFilter, number> = { all: entries.length, new: 0, learning: 0, due: 0, learned: 0 };
  for (const e of entries) c[e.status]++;
  return c;
}
