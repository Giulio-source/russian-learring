import { describe, expect, it } from "vitest";
import { countByStatus, filterEntries, listEntries, searchKey, statusOf } from "../src/list";
import { DAY } from "../src/srs";
import type { Card, Progress, Verb } from "../src/types";
import { rowsToCards } from "../src/words";
import { rowsToVerbs } from "../src/verbs";

const now = new Date(2026, 10, 30, 12).getTime();
const cards: Card[] = rowsToCards([["h"],
  ["Приве'т", "Ciao", "Pri-viét"], ["Спаси'бо", "Grazie", "Spa-sí-ba"], ["Всё хорошо'!", "Va tutto bene!", "Fsyo ha-ra-shó"], ["Да", "Sì", "Da"]]);
const header = ["Inf", "Trad", "Pron", "Я", "Ты", "Он", "Мы", "Вы", "Они", "Esempio 1", "Traduzione 1", "Note"];
const verbs: Verb[] = rowsToVerbs([header,
  ["Знать", "Sapere", "Znat'", "знаю", "знаешь", "знает", "знаем", "знаете", "знают"],
  ["Мочь", "Potere", "Moch", "могу"]]);
const [privet, spasibo, vsyo] = cards as [Card, Card, Card];
const [znat] = verbs as [Verb];

const later = now + 3 * DAY;
const past = now - DAY;
const progress: Progress = {
  [privet.id]: { "ru-it": { box: 3, due: later } },        // learned
  [spasibo.id]: { "ru-it": { box: 1, due: past } },        // due
  [vsyo.id]: { "ru-it": { box: 2, due: later }, "it-ru": { box: 5, due: later } }, // learning in ru-it
  [znat.id]: { "ru-it": { box: 4, due: later }, conj: { box: 1, due: later } },
};

describe("statusOf / listEntries", () => {
  it("gives each word one status in the chosen direction, in sheet order", () => {
    const e = listEntries("words", cards, verbs, "ru-it", progress, now);
    expect(e.map(x => [x.card.it, x.status])).toEqual([
      ["Ciao", "learned"], ["Grazie", "due"], ["Va tutto bene!", "learning"], ["Sì", "new"]]);
    // Other direction: only "Всё хорошо!" was studied, and it's learned there.
    expect(listEntries("words", cards, verbs, "it-ru", progress, now).map(x => x.status))
      .toEqual(["new", "new", "learned", "new"]);
  });

  it("combines meaning and conjugation for verbs (one entry per verb, infinitive only)", () => {
    const e = listEntries("verbs", cards, verbs, "ru-it", progress, now);
    expect(e.map(x => [x.card.ru, x.slots, x.status])).toEqual([
      ["Знать", ["ru-it", "conj"], "learning"], // meaning learned, conjugation not yet
      ["Мочь", ["ru-it", "conj"], "new"],
    ]);
    const all = { ...progress, [znat.id]: { "ru-it": { box: 3, due: later }, conj: { box: 3, due: later } } };
    expect(statusOf(all, znat, ["ru-it", "conj"], now)).toBe("learned");
    const due = { ...progress, [znat.id]: { "ru-it": { box: 3, due: later }, conj: { box: 3, due: past } } };
    expect(statusOf(due, znat, ["ru-it", "conj"], now)).toBe("due");
  });

  it("counts entries by status", () => {
    const c = countByStatus(listEntries("words", cards, verbs, "ru-it", progress, now));
    expect(c).toEqual({ all: 4, new: 1, learning: 1, due: 1, learned: 1 });
  });
});

describe("filterEntries", () => {
  const e = listEntries("words", cards, verbs, "ru-it", progress, now);
  it("matches Russian ignoring accents, case and ё/е, Italian and pronunciation", () => {
    expect(searchKey("Всё хорошо́!")).toBe("все хорошо!");
    expect(filterEntries(e, "СПАСИБО", "all").map(x => x.card.it)).toEqual(["Grazie"]);
    expect(filterEntries(e, "все хор", "all").map(x => x.card.it)).toEqual(["Va tutto bene!"]);
    expect(filterEntries(e, "ciao", "all").map(x => x.card.it)).toEqual(["Ciao"]);
    expect(filterEntries(e, "spa-sí", "all").map(x => x.card.it)).toEqual(["Grazie"]);
    expect(filterEntries(e, "  ", "all")).toHaveLength(4);
  });
  it("combines query and status filter", () => {
    expect(filterEntries(e, "", "new").map(x => x.card.ru)).toEqual(["Да"]);
    expect(filterEntries(e, "ciao", "due")).toEqual([]);
  });
});
