import { countByStatus, filterEntries, listEntries, type ListEntry, type Status, type StatusFilter } from "../list";
import { speakButton, stopSpeaking } from "../speech";
import { setPrefs, state } from "../state";
import type { Section, Verb } from "../types";
import { $ } from "../util";
import { isVerb } from "../verbs";
import { conjTable, verbNote } from "./conj";
import { openMenu } from "./menu";
import { setRu } from "./ru";
import { show } from "./screens";

/** Search text and status filter: kept while the app is open, not saved. */
let query = "";
let filter: StatusFilter = "all";
/** Ids of the verbs whose conjugation is open (kept across re-renders). */
const expanded = new Set<string>();

const FILTERS: StatusFilter[] = ["all", "new", "learning", "due", "learned"];
/** Chip labels (plural) and row tags (singular), feminine for words, masculine for verbs. */
const CHIP: Record<Section, Record<StatusFilter, string>> = {
  words: { all: "Tutte", new: "Nuove", learning: "In corso", due: "Da ripassare", learned: "Imparate" },
  verbs: { all: "Tutti", new: "Nuovi", learning: "In corso", due: "Da ripassare", learned: "Imparati" },
};
const TAG: Record<Section, Record<Status, string>> = {
  words: { new: "nuova", learning: "in corso", due: "da ripassare", learned: "imparata" },
  verbs: { new: "nuovo", learning: "in corso", due: "da ripassare", learned: "imparato" },
};
const DIR_NAME = { "ru-it": "Russo → Italiano", "it-ru": "Italiano → Russo" } as const;

function row(e: ListEntry, section: Section): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "st-" + e.status;
  const dot = document.createElement("span");
  dot.className = "dot";
  dot.setAttribute("aria-hidden", "true");

  const txt = document.createElement("div");
  txt.className = "txt";
  const ru = document.createElement("b");
  setRu(ru, e.card.ru);
  txt.append(ru);
  if (e.card.pron) {
    const pron = document.createElement("small");
    pron.textContent = e.card.pron;
    txt.append(" ", pron);
  }
  const it = document.createElement("div");
  it.className = "it";
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = TAG[section][e.status];
  it.append(e.card.it, " ", tag);
  txt.append(it);

  li.append(dot, txt, speakButton(e.card.ru, false));
  if (isVerb(e.card)) makeExpandable(li, txt, e.card);
  return li;
}

/** Verbs: tapping the row shows/hides conjugation, examples and note below it. */
function makeExpandable(li: HTMLLIElement, txt: HTMLElement, verb: Verb): void {
  li.classList.add("expandable");
  txt.tabIndex = 0;
  txt.setAttribute("role", "button");
  const chev = document.createElement("span");
  chev.className = "chev";
  chev.setAttribute("aria-hidden", "true");
  txt.firstElementChild?.after(chev);

  let detail: HTMLElement | null = null;
  const render = (): void => {
    const open = expanded.has(verb.id);
    li.classList.toggle("open", open);
    txt.setAttribute("aria-expanded", String(open));
    txt.title = open ? "Nascondi coniugazione" : "Mostra coniugazione";
    if (!open) { detail?.remove(); detail = null; return; }
    if (detail) return;
    detail = document.createElement("div");
    detail.className = "detail";
    const grid = conjTable(verb);
    if (grid) detail.append(grid);
    for (const ex of verb.examples) {
      const p = document.createElement("p");
      p.className = "example";
      const text = document.createElement("span");
      const ru = document.createElement("span");
      setRu(ru, ex.ru);
      const it = document.createElement("span");
      it.className = "it";
      it.textContent = ex.it;
      text.append(ru, it);
      p.append(speakButton(ex.ru, false), text);
      detail.append(p);
    }
    const note = verbNote(verb);
    if (note) detail.append(note);
    li.append(detail);
  };
  const toggle = (): void => {
    if (expanded.has(verb.id)) expanded.delete(verb.id);
    else expanded.add(verb.id);
    render();
  };
  // The whole row toggles; buttons inside it (🔊, table cells) keep their own action.
  li.onclick = ev => { if (!(ev.target as Element).closest("button")) toggle(); };
  txt.onkeydown = ev => {
    if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(); }
  };
  render();
}

export function renderList(): void {
  const { cards, verbs, progress, prefs } = state;
  const section = prefs.section;
  $("list-section").querySelectorAll<HTMLButtonElement>("button").forEach(b =>
    b.classList.toggle("on", b.dataset.v === section));
  $("list-dir").textContent = section === "verbs"
    ? "Stato: significato (" + DIR_NAME[prefs.dir] + ") e coniugazione"
    : "Stato in " + DIR_NAME[prefs.dir];
  $("list-verbs-hint").classList.toggle("hidden", section !== "verbs");

  const entries = listEntries(section, cards, verbs, prefs.dir, progress);
  const counts = countByStatus(entries);
  const chips = $("list-filters");
  chips.replaceChildren(...FILTERS.map(f => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (f === "all" ? "" : " st-" + f) + (f === filter ? " on" : "");
    b.setAttribute("aria-pressed", String(f === filter));
    b.append(CHIP[section][f] + " ");
    const n = document.createElement("span");
    n.className = "n";
    n.textContent = String(counts[f]);
    b.append(n);
    b.onclick = () => { filter = f; renderList(); };
    return b;
  }));

  const shown = filterEntries(entries, query, filter);
  const unit = section === "verbs" ? ["verbo", "verbi"] : ["parola", "parole"];
  $("list-count").textContent = shown.length === entries.length
    ? entries.length + " " + (entries.length === 1 ? unit[0] : unit[1])
    : shown.length + " di " + entries.length;
  $("list-items").replaceChildren(...shown.map(e => row(e, section)));
  $("list-empty").classList.toggle("hidden", shown.length > 0);
}

export function openList(): void {
  $<HTMLInputElement>("list-search").value = query;
  renderList();
  show("list");
  window.scrollTo(0, 0);
}

export function closeList(): void {
  stopSpeaking();
  openMenu();
}

export function initList(): void {
  $("open-list").onclick = openList;
  $("list-back").onclick = closeList;
  $<HTMLInputElement>("list-search").oninput = e => {
    query = (e.target as HTMLInputElement).value;
    renderList();
  };
  $("list-section").querySelectorAll<HTMLButtonElement>("button").forEach(b => {
    b.onclick = () => {
      setPrefs({ ...state.prefs, section: b.dataset.v as Section });
      renderList();
    };
  });
}
