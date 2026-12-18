import { messages, commands } from "./lang-en.js";

export let english =
  typeof document !== "undefined" &&
  localStorage.getItem("thinkle.language") === "en";
export let locale = english ? "en-GB" : "nl-NL";
export function switchLanguage() {
  english = !english;
  locale = english ? "en-GB" : "nl-NL";
  localStorage.setItem("thinkle.language", english ? "en" : "nl");
}
export function tr(text) {
  return english && Object.hasOwn(messages, text) ? messages[text] : text;
}
export function setupLanguage(hasPreview) {
  const picker = document.getElementById("language");
  picker.value = english ? "en" : "nl";
  picker.onchange = () => {
    if (
      hasPreview() &&
      !confirm(
        tr(
          "Van taal wisselen herlaadt het spel. Je huidige ontwerp of oefening stoppen?",
        ),
      )
    ) {
      picker.value = english ? "en" : "nl";
      return;
    }
    localStorage.setItem("thinkle.language", picker.value);
    location.reload();
  };
  if (!english) return;
  document.documentElement.lang = "en";
  document.title = "Thinkle · My island";
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const source = node.data.trim();
    if (source && Object.hasOwn(messages, source))
      node.data = node.data.replace(source, tr(source));
  }
  for (const el of document.querySelectorAll(
    "[placeholder],[title],[aria-label]",
  )) {
    for (const attr of ["placeholder", "title", "aria-label"])
      if (el.hasAttribute(attr))
        el.setAttribute(attr, tr(el.getAttribute(attr)));
  }
}
// Translate whole commands and item names before the existing closed-vocabulary parser.
export function command(text, kinds, colors) {
  if (!english) return text;
  const terms = { ...commands };
  for (const key of [...kinds, ...colors])
    terms[tr(key).toLowerCase()] = key.toLowerCase();
  const names = Object.keys(terms).sort((a, b) => b.length - a.length);
  return text.replace(
    new RegExp("\\b(?:" + names.join("|") + ")\\b", "g"),
    (word) => terms[word],
  );
}
export function format(message, values) {
  return tr(message).replace(/\{(\w+)\}/g, (_, name) => values[name]);
}
