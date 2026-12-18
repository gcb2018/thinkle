const picker = document.querySelector("select");
picker.value =
  localStorage.getItem("thinkle.language") ||
  (navigator.language.startsWith("nl") ? "nl" : "en");
picker.onchange = () => {
  document.documentElement.lang = picker.value;
  localStorage.setItem("thinkle.language", picker.value);
  for (const article of document.querySelectorAll("article"))
    article.hidden = article.lang !== picker.value;
};
picker.onchange();
