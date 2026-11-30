import "./styles.css";
import { removeLegacyKeys } from "./storage";
import { initSpeech } from "./speech";
import { initKeyboard } from "./ui/keyboard";
import { loadDeck } from "./ui/load";
import { initList } from "./ui/list";
import { initMenu } from "./ui/menu";
import { initQuiz } from "./ui/quiz";
import { initSession } from "./ui/session";
import { initSummary } from "./ui/summary";

removeLegacyKeys();
initMenu();
initSession();
initQuiz();
initSummary();
initList();
initKeyboard();
initSpeech();
void loadDeck();

// PWA: offline copy + "Aggiungi a Home". Only in the published build (not in dev,
// nor when dist/index.html is opened from disk).
if (import.meta.env.PROD && "serviceWorker" in navigator && window.isSecureContext && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => { /* the app works without it */ });
  });
}
