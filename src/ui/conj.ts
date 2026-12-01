import { speak } from "../speech";
import type { Verb } from "../types";
import { PERSONS_RU, spokenForm } from "../verbs";
import { setRu } from "./ru";

/**
 * Present-tense table of a verb, cells in person order (CSS lays them out as
 * singular on the left, plural on the right; one column on narrow screens). Each cell is a button reading "pronoun + form" slowly,
 * to hear the stress. `highlight` marks the person just asked. Null if the
 * sheet has no forms for the verb.
 */
export function conjTable(verb: Verb, highlight?: number): HTMLElement | null {
  if (!verb.forms.some(f => f)) return null;
  const grid = document.createElement("div");
  grid.className = "conj";
  for (let i = 0; i < 6; i++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = highlight === i ? "hl" : "";
    const spoken = spokenForm(verb, i);
    cell.disabled = !spoken;
    cell.title = "Ascolta";
    cell.onclick = e => { e.stopPropagation(); speak(spoken, true); };
    const p = document.createElement("span");
    p.textContent = PERSONS_RU[i] ?? "";
    const f = document.createElement("b");
    setRu(f, verb.forms[i] || "—");
    cell.append(p, f);
    grid.append(cell);
  }
  return grid;
}

/** The verb's note (may contain Russian), or null. */
export function verbNote(verb: Verb): HTMLElement | null {
  if (!verb.note) return null;
  const note = document.createElement("div");
  note.className = "note";
  setRu(note, verb.note);
  return note;
}
