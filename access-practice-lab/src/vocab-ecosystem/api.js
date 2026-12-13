// Vocabulary ecosystem · global API for plain HTML pages.
//
// Load this once on a page that is not part of the lab router:
//   <script type="module" src="/access-practice-lab/src/vocab-ecosystem/api.js"></script>
// then register words and mark them with data-vocab. See
// docs/vocabulary-ecosystem/README.md for the full contract.
import { lookupVocab, loadRegistry, registerVocabulary, vocabItems } from "./registry.js";
import { enhanceVocabulary, openVocabCard, openWordbookDrawer } from "./ui.js";
import { listEntries, saveManual, saveWord } from "./store.js";

if (typeof window !== "undefined") {
  window.LPVocab = {
    registerVocabulary,
    enhanceVocabulary,
    lookupVocab,
    vocabItems,
    openVocabCard,
    openWordbookDrawer,
    load: loadRegistry,
    listEntries,
    saveWord,
    saveManual,
  };
}
