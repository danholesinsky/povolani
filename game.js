"use strict";

const suitcase = document.querySelector("button");
const label = suitcase.querySelector("span");
const message = document.querySelector("#message");

// Nativní tlačítko vyvolá click až po dokončeném klepnutí.
suitcase.addEventListener("click", () => {
  const opening = message.hidden;
  message.hidden = !opening;
  suitcase.setAttribute("aria-expanded", String(opening));
  label.textContent = opening ? "Zavřít kufřík" : "Otevřít kufřík";
});
