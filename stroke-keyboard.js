"use strict";

const strokeKeys = [
  { symbol: "一", name: "橫", romanization: "waang4", english: "Horizontal", tip: "A horizontal line or a rising stroke (提)." },
  { symbol: "丨", name: "豎", romanization: "syu6", english: "Vertical", tip: "A vertical line or a vertical stroke with a small left hook (亅)." },
  { symbol: "丿", name: "撇", romanization: "pit3", english: "Left-falling", tip: "A line falling to the left." },
  { symbol: "丶", name: "點", romanization: "dim2", english: "Dot / right-falling", tip: "A dot (點) or a right-falling stroke (捺)." },
  { symbol: "乛", name: "折", romanization: "zit3", english: "Turn", tip: "A stroke with a bend or a hook such as 橫鉤. A vertical left hook (亅) uses 2." }
];
const maxStrokeLength = Math.max(...Object.values(strokeCodes).flat().map(code => code.length));

function strokeSymbols(code) {
  return Array.from(code, digit => strokeKeys[Number(digit) - 1].symbol).join(" ");
}

function strokeKeyboardMarkup() {
  return `<div class="stroke-keyboard" aria-label="Five-stroke keyboard">
    <div class="stroke-keys">${strokeKeys.map((key, index) => `
      <button type="button" class="stroke-key" data-digit="${index + 1}" aria-label="${index + 1} ${key.english}, ${key.name}" aria-keyshortcuts="${index + 1}">
        <kbd>${index + 1}</kbd><span class="han stroke-symbol" lang="zh-Hant">${key.symbol}</span>
        <span class="stroke-name" lang="zh-Hant">${key.name}</span>
      </button>`).join("")}</div>
    <div class="stroke-entry">
      <div><span class="stroke-caption">Stroke sequence</span><span id="stroke-buffer" class="han stroke-buffer" lang="zh-Hant">—</span></div>
      <div class="stroke-edit">${button("stroke-back", "Backspace")}${button("stroke-clear", "Clear strokes")}</div>
    </div>
    <div class="candidate-area"><p class="stroke-caption" id="candidate-label">Candidates</p>
      <p id="candidate-status" class="candidate-status" role="status"></p>
      <div id="stroke-candidates" aria-labelledby="candidate-label"></div>
      <button type="button" class="btn more-candidates" id="stroke-more" hidden>More candidates</button>
    </div>
  </div>`;
}

function connectStrokeKeyboard({ onSelect, preferredCharacters, shortcutScope = document }) {
  let code = "";
  let disabled = false;
  let limit = 10;
  const step = 10;
  const keys = [...$("study").querySelectorAll("[data-digit]")];
  const candidates = $("stroke-candidates");
  const more = $("stroke-more");

  function update() {
    $("stroke-buffer").textContent = code ? strokeSymbols(code) : "—";
    $("stroke-buffer").setAttribute("aria-label", code ? "Stroke digits " + code.split("").join(" ") : "No strokes");
    $("stroke-back").disabled = disabled || !code;
    $("stroke-clear").disabled = disabled || !code;
    keys.forEach(key => { key.disabled = disabled || code.length >= maxStrokeLength; });

    const exact = [];
    const prefix = [];
    if (!disabled && code) {
      for (const [character, forms] of Object.entries(strokeCodes)) {
        if (forms.includes(code)) exact.push(character);
        else if (forms.some(form => form.startsWith(code))) prefix.push(character);
      }
    }
    if (preferredCharacters) {
      const preferSet = (left, right) => Number(preferredCharacters.has(right)) - Number(preferredCharacters.has(left));
      exact.sort(preferSet);
      prefix.sort(preferSet);
    }
    const matches = [...exact, ...prefix];
    $("candidate-status").textContent = disabled ? "Entry complete." : !code ? "Enter a stroke to see matching characters." :
      matches.length ? matches.length + (matches.length === 1 ? " match" : " matches") : "No match. Backspace or clear the sequence.";
    candidates.replaceChildren();
    for (const character of matches.slice(0, limit)) {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "btn han stroke-candidate";
      option.lang = "zh-Hant";
      option.textContent = character;
      option.onclick = () => {
        if (!onSelect(character, code)) return;
        clear();
        if (!disabled) keys[0].focus();
      };
      candidates.append(option);
    }
    more.hidden = matches.length <= limit;
  }

  function clear() {
    code = "";
    limit = step;
    update();
  }

  function typeStroke(digit) {
    if (disabled || code.length >= maxStrokeLength) return;
    code += digit;
    limit = step;
    update();
  }

  function backspace() {
    if (disabled || !code) return;
    code = code.slice(0, -1);
    limit = step;
    update();
  }

  keys.forEach(key => { key.onclick = () => typeStroke(key.dataset.digit); });
  $("stroke-back").onclick = backspace;
  $("stroke-clear").onclick = clear;
  more.onclick = () => {
    const firstNewCandidate = limit;
    limit += step;
    update();
    candidates.children[firstNewCandidate]?.focus();
  };

  const listeners = new AbortController();
  shortcutScope.addEventListener("keydown", event => {
    if (disabled || event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
        $("info").open || event.target.closest?.("input, select, textarea, [contenteditable]")) return;
    if (/^[1-5]$/.test(event.key)) {
      event.preventDefault();
      typeStroke(event.key);
    } else if (event.key === "Backspace" && code) {
      event.preventDefault();
      backspace();
    }
  }, { signal: listeners.signal });

  update();
  return {
    destroy: () => listeners.abort(),
    clear,
    setDisabled(value) {
      if (disabled === value) return;
      disabled = value;
      update();
    }
  };
}

const tutorialSteps = [
  { character: "三", jyutping: "saam1", code: "111", description: "Each horizontal line is a separate stroke. Enter the lines from top to bottom." },
  { character: "口", jyutping: "hau2", code: "251", description: "Start with the left vertical. The top turns down in one stroke. Finish with the bottom horizontal." },
  { character: "水", jyutping: "seoi2", code: "2534", description: "Start with the vertical left hook. Then enter the turning stroke, the left-falling stroke, and the right-falling stroke." }
];
