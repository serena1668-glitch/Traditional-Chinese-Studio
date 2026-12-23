"use strict";

const paths = {
  pen: '<path d="m13.5 6.5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/>',
  cards: '<rect x="6" y="5" width="13" height="15" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v11m7-3 2 2 3-4"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01m4 0h.01m4 0h.01M6 14h.01M10 14h4m4 0h.01"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v13"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.6 2.24c-.85.45-1.1 1.02-1.1 2.1m0 2.9h.01"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  play: '<path d="m8 5 12 7-12 7V5Z"/>',
  refresh: '<path d="M4 12a8 8 0 1 1 2.5 5.8M4 5v7h7"/>',
  eye: '<path d="M2 12s3.2-6 10-6 10 6 10 6-3.2 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.4"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + paths[name] + '</svg>';
const $ = id => document.getElementById(id);
const modeCopy = {
  write: ["Writing", "HANDWRITING", "Write it by hand", "Watch the stroke order, then trace the traditional character yourself.", "寫"],
  practice: ["Practice", "RECOGNITION", "Spot the traditional form", "Pick the traditional form using a simplified word or an English clue.", "練"],
  type: ["Typing", "TYPING", "Type with five strokes", "Build traditional words from simplified or English prompts using five stroke keys.", "打"],
  articles: ["Articles", "WRITING PRACTICE", "Read and write in Cantonese", "Study model articles in traditional characters, then copy a paragraph or write your own.", "文"],
  deck: ["Word bank", "REFERENCE", "Explore the word bank", "Compare forms, look up Cantonese Jyutping, and jump into handwriting practice.", "詞"]
};
const storageKey = "fanti-study-v1";
function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && saved.days && saved.items) return saved;
  } catch {
    // Keep drills usable if browser storage is unavailable.
  }
  return { days: {}, items: {} };
}
const progress = loadProgress();
let category = Number(progress.category) || 0;
if (!studySets[category]) category = 0;
let mode;
let writingIndex = 0;
let guided = true;
let modelVisible = true;
let tutorialIndex = null;
let showHint = false;
let reviewOnly = false;
let quickRound = progress.quickRound !== false;
const quickRoundSize = 8;
let bankMissed = false;
let round;
let cleanupWriter = () => {};
let cleanupKeyboard = () => {};
const strokeCache = new Map();
const wordReadings = new Map(studySets.flatMap(set => set.words.map(([word, , jyutping]) => [word, jyutping])));

function localDay() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].join("-");
}

function save() {
  progress.category = category;
  progress.quickRound = quickRound;
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    // Preserve progress in memory for this session.
  }
}

function updateGoal() {
  const count = progress.days[localDay()] || 0;
  $("goal").value = Math.min(10, count);
  $("goal-value").textContent = count + " / 10";
  $("goal-copy").textContent = count >= 10 ? "Daily goal complete." : "Finish 10 drills today.";
}

function record(kind, item, clean) {
  progress.items[kind + ":" + item[0]] = { seen: true, missed: !clean, lastSeen: Date.now() };
  const day = localDay();
  progress.days[day] = (progress.days[day] || 0) + 1;
  save();
  updateGoal();
}

function markMissed(kind, item) {
  progress.items[kind + ":" + item[0]] = { ...progress.items[kind + ":" + item[0]], missed: true };
  save();
}

function deck() {
  return studySets[category];
}
function missed(kind, item) {
  return Boolean(progress.items[kind + ":" + item[0]]?.missed);
}
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function feedback(text, status = "") {
  const node = $("feedback");
  node.textContent = text;
  node.className = "feedback " + status;
}

function button(id, label, symbol = "", primary = false) {
  return '<button type="button" class="btn' + (primary ? ' primary' : '') + '" id="' + id + '">' +
    (symbol ? icon(symbol) : "") + label + "</button>";
}
const han = (value, simplified = false) => '<span class="han" lang="' + (simplified ? "zh-Hans" : "zh-Hant") + '">' + value + '</span>';
const statusRegion = '<p id="feedback" class="feedback" role="status"></p>';

function loadStrokes(char) {
  if (!strokeCache.has(char)) {
    strokeCache.set(char, fetch("strokes/" + encodeURIComponent(char) + ".json").then(response => {
      if (!response.ok) throw new Error("Stroke data unavailable");
      return response.json();
    }).catch(error => {
      strokeCache.delete(char);
      throw error;
    }));
  }
  return strokeCache.get(char);
}

function renderWriter() {
  const item = deck().characters[writingIndex];
  const [traditional, simplified, jyutping, meaning, word, pair] = item;
  $("study").innerHTML = `
    <div class="study-layout">
      <article class="card activity">
        <div class="card-top"><h2>Writing board</h2><span class="meta">Character ${writingIndex + 1} of ${deck().characters.length}</span></div>
        <div class="squares">
          <div class="square-column">
            <div class="square-label"><span>Model <button class="text-btn" type="button" id="model-toggle"></button></span><span id="stroke-count"></span></div>
            <div id="model" class="square" role="img" aria-label="Stroke-order model for ${traditional}">
              <div class="model-fallback han" lang="zh-Hant">${traditional}</div>
            </div>
          </div>
          <div class="square-column">
            <div class="square-label"><span>Your turn</span><span id="stroke-progress"></span></div>
            <div id="board" class="square draw" role="img" aria-label="Handwriting pad. Draw on the grid using a mouse, finger, or stylus."></div>
          </div>
        </div>
        <div class="activity-tools">
          ${button("play", "Play order", "play")}
          ${button("reset", "Clear", "refresh")}
          ${button("trace", "Trace guide", "eye")}
        </div>
        ${statusRegion}
        <div class="activity-bottom">${button("prev", "Previous")}${button("next", "Next character", "", true)}</div>
      </article>
      <aside>
        <section class="card reference">
          <div class="reference-title"><h2>Character notes</h2>${icon("book")}</div>
          <div class="reference-main">
            <div class="glyph han" lang="zh-Hant">${traditional}</div>
            <div><div class="pronunciation">${jyutping}</div><p class="reading-label">Cantonese Jyutping</p><p class="meaning">${meaning}</p></div>
          </div>
          <dl>
            <div><dt>Simplified</dt><dd class="han" lang="zh-Hans">${simplified}</dd></div>
            <div><dt>Traditional</dt><dd class="han" lang="zh-Hant">${traditional}</dd></div>
            <div><dt>In a word</dt><dd><span class="han" lang="zh-Hant">${word}</span><span class="example-reading">${wordReadings.get(word)}</span></dd></div>
          </dl>
          ${pair.includes("→") ? `<p class="word-tip">Compare the forms<span class="han" lang="zh-Hant">${pair}</span></p>` : ""}
        </section>
        <section class="card pick-card">
          <div class="pick-title"><h3>In this set</h3><span>${deck().characters.length} characters</span></div>
          <div class="tiles">${deck().characters.map(([char, , sound], index) =>
            `<button type="button" data-write-index="${index}" class="tile han${progress.items["write:" + char]?.seen ? " done" : ""}" lang="zh-Hant" aria-current="${index === writingIndex}" aria-label="Practice ${char}, ${sound}">${char}</button>`
          ).join("")}</div>
        </section>
      </aside>
    </div>`;
  const board = $("board");
  const model = $("model");
  let current = true;
  let observer;
  let writer;
  let demo;
  let counted = false;
  let hadMistake = false;
  let isQuizzing = false;
  cleanupWriter = () => {
    current = false;
    observer?.disconnect();
    writer?.cancelQuiz();
  };

  function go(index, focusId) {
    writingIndex = index;
    render();
    $(focusId)?.focus();
  }
  $("prev").disabled = writingIndex === 0;
  $("prev").onclick = () => go(writingIndex - 1, "prev");
  $("next").textContent = writingIndex === deck().characters.length - 1 ? "First character" : "Next character";
  $("next").onclick = () => go((writingIndex + 1) % deck().characters.length, "next");
  $("study").querySelectorAll("[data-write-index]").forEach(tile => {
    tile.onclick = () => go(Number(tile.dataset.writeIndex), "board");
  });
  function syncModelVisibility() {
    model.classList.toggle("concealed", !modelVisible);
    $("model-toggle").textContent = modelVisible ? "Hide" : "Show";
    $("model-toggle").setAttribute("aria-label", modelVisible ? "Hide model" : "Show model");
    model.setAttribute("aria-hidden", String(!modelVisible));
  }
  $("model-toggle").onclick = () => {
    modelVisible = !modelVisible;
    syncModelVisibility();
  };
  syncModelVisibility();
  board.tabIndex = -1;
  for (const id of ["play", "reset", "trace"]) $(id).disabled = true;
  $("trace").setAttribute("aria-pressed", String(guided));
  feedback("Loading handwriting board…");

  loadStrokes(traditional).then(data => {
    if (!current) return;
    const strokes = data.strokes.length;
    const options = {
      width: board.clientWidth, height: board.clientHeight, padding: 16,
      strokeColor: "#234638", outlineColor: "#cad8c9", drawingColor: "#24503e",
      drawingWidth: 7, showHintAfterMisses: 2,
      charDataLoader: (_char, resolve) => resolve(data)
    };

    function startQuiz() {
      hadMistake = false;
      isQuizzing = true;
      $("stroke-progress").textContent = "0 / " + strokes;
      feedback(guided ? "Follow the model, one stroke at a time." : "Write from memory, one stroke at a time.");
      writer.quiz({
        showOutline: guided,
        onMistake: ({ strokeNum }) => {
          hadMistake = true;
          markMissed("write", item);
          feedback("Try stroke " + (strokeNum + 1) + " again. Check its direction and starting point.", "bad");
        },
        onCorrectStroke: ({ strokeNum }) => {
          $("stroke-progress").textContent = (strokeNum + 1) + " / " + strokes;
          feedback("Stroke " + (strokeNum + 1) + " accepted.", "good");
        },
        onComplete: () => {
          if (!current) return;
          isQuizzing = false;
          if (!counted) {
            record("write", item, !hadMistake);
            counted = true;
            $("study").querySelector('[aria-current="true"]').classList.add("done");
          } else if (!hadMistake) {
            progress.items["write:" + traditional].missed = false;
            save();
          }
          feedback(hadMistake ? "Character complete. Clear the board for another try." : "Character complete. All strokes accepted!", "good");
        }
      });
    }

    model.replaceChildren();
    demo = HanziWriter.create(model, traditional, {
      ...options, width: model.clientWidth, height: model.clientHeight, showOutline: false,
      strokeAnimationSpeed: 1.05, delayBetweenStrokes: 240
    });
    writer = HanziWriter.create(board, traditional, { ...options, showOutline: guided, showCharacter: false });
    $("stroke-count").textContent = strokes + " strokes";
    $("play").onclick = () => {
      modelVisible = true;
      syncModelVisibility();
      demo.animateCharacter();
    };
    $("reset").onclick = startQuiz;
    $("trace").onclick = () => {
      guided = !guided;
      $("trace").setAttribute("aria-pressed", String(guided));
      if (guided) writer.showOutline({duration: 0});
      else writer.hideOutline({duration: 0});
      if (isQuizzing) feedback(guided ? "Trace guide on." : "Trace guide off. Keep going from memory.");
    };
    for (const id of ["play", "reset", "trace"]) $(id).disabled = false;
    startQuiz();
    observer = new ResizeObserver(() => {
      demo.updateDimensions({width: model.clientWidth, height: model.clientHeight, padding: 16});
      writer.updateDimensions({width: board.clientWidth, height: board.clientHeight, padding: 16});
    });
    observer.observe(board);
  }).catch(() => {
    if (current) feedback("The handwriting board could not load. Refresh to try again.", "bad");
  });
}

function startRound() {
  const bank = reviewOnly ? deck().words.filter(item => missed(mode, item)) : deck().words;
  let items = shuffle(bank);
  if (quickRound && items.length > quickRoundSize) {
    const lastSeen = item => {
      const saved = progress.items[mode + ":" + item[0]];
      return saved?.lastSeen ?? (saved?.seen ? 1 : 0);
    };
    items.sort((left, right) => lastSeen(left) - lastSeen(right));
    items = shuffle(items.slice(0, quickRoundSize));
  }
  round = { items, index: 0, results: [], locked: false, attempted: false };
  showHint = false;
}

function roundSidebar() {
  const missedCount = deck().words.filter(item => missed(mode, item)).length;
  return `<aside class="card options-card">
    <h2>${mode === "type" ? "How stroke typing works" : "Review options"}</h2>
    ${mode === "type" ? `<p>Tap the five stroke keys or press 1–5. Enter strokes in order and select a matching character as soon as it appears.</p>
    ${button("start-tutorial", "Learn the stroke keys", "keyboard")}` : ""}
    <label class="round-label" for="round-size">Round length</label>
    <select id="round-size" class="round-select">
      <option value="quick">Quick round · ${quickRoundSize} words</option>
      <option value="full">Full set · ${deck().words.length} words</option>
    </select>
    <p>${missedCount ? missedCount + " word" + (missedCount === 1 ? "" : "s") + " to review in this set." : "Words you miss will appear in your review list."}</p>
    ${button("review", reviewOnly ? "Study all words" : "Review missed words", "cards")}
  </aside>`;
}

function connectRoundSidebar() {
  $("round-size").value = quickRound ? "quick" : "full";
  $("round-size").onchange = () => {
    quickRound = $("round-size").value === "quick";
    save();
    startRound();
    render();
    $("round-size").focus({preventScroll: true});
  };
  $("review").setAttribute("aria-pressed", String(reviewOnly));
  $("review").disabled = !reviewOnly && !deck().words.some(item => missed(mode, item));
  $("review").onclick = () => {
    reviewOnly = !reviewOnly;
    startRound();
    render();
  };
  if ($("start-tutorial")) {
    $("start-tutorial").onclick = () => {
      tutorialIndex = 0;
      render();
      $("tutorial-title").focus();
    };
  }
}

function refreshReview() {
  const old = $("review").parentElement;
  old.outerHTML = roundSidebar();
  connectRoundSidebar();
}

function normalizeJyutping(value) {
  return value.toLowerCase().replace(/[\s'’1-6]/g, "");
}

function finishQuestion(item, clean) {
  round.locked = true;
  round.results.push(clean);
  record(mode, item, clean);
  $("next-question").disabled = false;
  refreshReview();
}

function renderRoundEnd() {
  const total = round.results.length;
  const correct = round.results.filter(Boolean).length;
  $("study").innerHTML = `
    <div class="study-layout">
      <article class="card activity">
        <div class="card-top"><h2>${total ? "Round complete" : "No words due for review"}</h2></div>
        <div class="prompt"><p class="prompt-word">${total ? correct + " / " + total : "✓"}</p>
          <p class="prompt-hint">${total ? "Correct on the first try" : "Missed words will appear here as you practice."}</p></div>
        ${button("again", total ? "Start another round" : "Study all words", "refresh", true)}
      </article>
      ${roundSidebar()}
    </div>`;
  $("again").onclick = () => {
    if (!deck().words.some(item => missed(mode, item))) reviewOnly = false;
    startRound();
    render();
    ($("study").querySelector(".stroke-key, .choice"))?.focus();
  };
  connectRoundSidebar();
}

function makeChoices(item) {
  const [traditional, simplified] = item;
  const variants = new Set([traditional, simplified]);
  Array.from(traditional).forEach((char, index) => {
    const original = simplified[index];
    if (original === char) return;
    const mixed = traditional.slice(0, index) + original + traditional.slice(index + 1);
    variants.add(mixed);
  });
  const otherWords = shuffle(deck().words.filter(word => word !== item && word[0].length === traditional.length));
  otherWords.push(...shuffle(deck().words.filter(word => word !== item && word[0].length !== traditional.length)));
  for (const word of otherWords) {
    if (variants.size >= 4) break;
    variants.add(word[0]);
  }
  return shuffle([...variants].slice(0, 4));
}

function renderRound() {
  if (!round || !round.items[round.index]) {
    renderRoundEnd();
    return;
  }
  const item = round.items[round.index];
  const [traditional, simplified, jyutping, meaning] = item;
  const isType = mode === "type";
  const englishPrompt = traditional === simplified;
  const wordClue = englishPrompt ? meaning : simplified;
  const hintCopy = showHint ? (englishPrompt ? jyutping : meaning + " · " + jyutping) : (englishPrompt ? "" : meaning);
  const drill = isType ? `
    <div class="composed-word">
      <div>
        <span class="stroke-caption">Your word</span>
        <div id="typed-word" class="han" lang="zh-Hant" aria-label="Your word is empty"></div>
      </div>
      ${button("undo-char", "Undo character")}
    </div>
    ${strokeKeyboardMarkup()}
    <div class="typing-actions">
      ${button("stroke-hint", "Show next stroke code", "eye")}
      ${button("reveal", "Reveal word")}
      ${button("check", "Check word", "", true)}
    </div>
    <p id="stroke-hint-copy" class="stroke-hint" role="status" hidden></p>` : `
    <div class="choices" aria-label="Answer choices">${makeChoices(item).map(choice => '<button class="choice han" lang="zh-Hant" type="button">' + choice + "</button>").join("")}</div>`;
  $("study").innerHTML = `
    <div class="study-layout">
      <article class="card activity">
        <div class="card-top"><h2>${isType ? "Typing drill" : "Recognition drill"}</h2><span class="meta">Word ${round.index + 1} of ${round.items.length}</span></div>
        <div class="prompt"><p class="prompt-label">${englishPrompt ? "English clue" : "Simplified Chinese"}</p>
          <div class="prompt-word ${englishPrompt ? "prompt-english" : "han"}" lang="${englishPrompt ? "en" : "zh-Hans"}">${wordClue}</div>
          <p class="prompt-hint" id="hint-copy">${hintCopy}</p></div>
        ${drill}${statusRegion}
        <div class="activity-bottom">
          ${button("hint", showHint ? "Hide Jyutping" : "Show Jyutping", "eye")}
          ${button("next-question", round.index === round.items.length - 1 ? "See results" : "Next word", "", true)}
        </div>
      </article>
      ${roundSidebar()}
    </div>`;
  $("hint").onclick = () => {
    showHint = !showHint;
    $("hint-copy").textContent = [englishPrompt ? "" : meaning, showHint ? jyutping : ""].filter(Boolean).join(" · ");
    $("hint").innerHTML = icon("eye") + (showHint ? "Hide Jyutping" : "Show Jyutping");
  };
  $("next-question").disabled = !round.locked;
  $("next-question").onclick = () => {
    round.index++;
    round.locked = false;
    round.attempted = false;
    round.typed = [];
    round.typingFeedback = null;
    showHint = false;
    render();
    ($("study").querySelector(".stroke-key, .choice") || $("again"))?.focus();
  };
  feedback(isType ? "Build the traditional word one character at a time." : "Choose the traditional spelling.");
  connectRoundSidebar();

  if (!isType) {
    const choices = [...$("study").querySelectorAll(".choice")];
    choices.forEach(choice => {
      choice.onclick = () => {
        const correct = choice.textContent === traditional;
        choices.forEach(option => {
          option.disabled = true;
          if (option.textContent === traditional) option.classList.add("correct");
        });
        if (!correct) choice.classList.add("incorrect");
        feedback(correct ? "Correct! " + traditional + " · " + jyutping : "The traditional form is " + traditional + " · " + jyutping + ".", correct ? "good" : "bad");
        finishQuestion(item, correct);
        $("next-question").focus();
      };
    });
    return;
  }

  const typed = round.typed ??= [];
  const target = Array.from(traditional);
  const keyboard = connectStrokeKeyboard({
    preferredCharacters: deck().typingCharacters,
    onSelect(character) {
      typed.push(character);
      updateWord();
      $("stroke-hint-copy").hidden = true;
      feedback(typed.length === target.length ? "Check your word when ready." : "Enter the strokes for the next character.");
      if (typed.length === target.length) $("check").focus();
      return true;
    }
  });
  cleanupKeyboard = keyboard.destroy;

  function updateWord() {
    const display = $("typed-word");
    display.innerHTML = target.map((_, index) => '<span>' + (typed[index] || "　") + '</span>').join("");
    display.setAttribute("aria-label", typed.length ? "Your word: " + typed.join("") : "Your word is empty");
    const complete = typed.length === target.length;
    keyboard.setDisabled(round.locked || complete);
    $("undo-char").disabled = round.locked || !typed.length;
    $("check").disabled = round.locked || !complete;
    $("stroke-hint").disabled = round.locked || complete;
    $("reveal").disabled = round.locked;
  }

  $("undo-char").onclick = () => {
    typed.pop();
    keyboard.clear();
    updateWord();
    $("stroke-hint-copy").hidden = true;
    feedback("Character removed. Enter its replacement.");
    $("study").querySelector(".stroke-key").focus();
  };
  $("stroke-hint").onclick = () => {
    const character = target[typed.length];
    const code = strokeCodes[character][0];
    const hint = $("stroke-hint-copy");
    hint.innerHTML = `Character ${typed.length + 1} · ${han(character)} · ${code} · ${han(strokeSymbols(code))}`;
    hint.hidden = false;
  };

  function closeWord(clean, text, status) {
    round.typingFeedback = [text, status];
    feedback(text, status);
    finishQuestion(item, clean);
    updateWord();
    $("stroke-hint-copy").hidden = true;
    $("next-question").focus();
  }

  $("check").onclick = () => {
    const entered = typed.join("");
    if (entered === traditional) {
      closeWord(!round.attempted, "Correct! " + traditional + " · " + jyutping, "good");
      return;
    }
    round.attempted = true;
    markMissed(mode, item);
    const wrongIndex = target.findIndex((character, index) => character !== typed[index]);
    feedback("Check character " + (wrongIndex + 1) + ". Use Undo character to revise your word.", "bad");
    refreshReview();
    $("undo-char").focus();
  };
  $("reveal").onclick = () => {
    typed.splice(0, typed.length, ...target);
    closeWord(false, "Answer revealed. " + traditional + " · " + jyutping, "bad");
  };
  updateWord();
  if (round.typingFeedback) feedback(...round.typingFeedback);
}

function renderStrokeTutorial() {
  const step = tutorialSteps[tutorialIndex];
  const legend = `<aside class="card options-card stroke-legend">
    <h2>The five stroke keys</h2>
    <p>Press a number key or tap the corresponding stroke.</p>
    <dl>${strokeKeys.map((key, index) =>
      `<div><dt><kbd>${index + 1}</kbd> ${han(key.symbol)} ${key.english} · ${han(key.name)} ${key.romanization}</dt>
        <dd>${key.tip}</dd></div>`).join("")}</dl>
  </aside>`;
  const intro = step ? `
    <div class="tutorial-example">
      <div class="tutorial-glyph">${han(step.character)}<span>${step.jyutping}</span></div>
      <div><p>${step.description}</p>
        <p class="tutorial-code">${han(strokeSymbols(step.code))} <kbd>${step.code}</kbd></p>
        <p>Enter every stroke, then select ${han(step.character)} from the candidates.</p>
      </div>
    </div>
    ${strokeKeyboardMarkup()}${statusRegion}
    <div class="activity-bottom">${button("leave-tutorial", "Back to word practice")}${button("tutorial-next", tutorialIndex === tutorialSteps.length - 1 ? "Finish tutorial" : "Next example", "", true)}</div>` :
    `<p class="tutorial-summary">In word practice, you can pick a character as soon as it appears. Enter more strokes if you need to narrow the list.</p>
      <div class="activity-bottom">${button("tutorial-repeat", "Repeat tutorial", "refresh")}${button("leave-tutorial", "Start word practice", "", true)}</div>`;
  $("study").innerHTML = `<div class="study-layout">
    <article class="card activity">
      <div class="card-top"><h2 id="tutorial-title" tabindex="-1">${step ? "Stroke keyboard tutorial" : "Tutorial complete"}</h2>
      ${step ? `<span class="meta">Example ${tutorialIndex + 1} of ${tutorialSteps.length}</span>` : ""}</div>
      ${intro}
    </article>${legend}
  </div>`;

  function openStep(index) {
    tutorialIndex = index;
    render();
    $("tutorial-title").focus();
  }
  $("leave-tutorial").onclick = () => {
    tutorialIndex = null;
    render();
    ($("study").querySelector(".stroke-key") || $("again"))?.focus();
  };
  if (!step) {
    $("tutorial-repeat").onclick = () => openStep(0);
    return;
  }

  $("tutorial-next").disabled = true;
  $("tutorial-next").onclick = () => openStep(tutorialIndex + 1);
  const keyboard = connectStrokeKeyboard({
    onSelect(character, code) {
      if (character !== step.character || code !== step.code) {
        feedback("Enter the full example code " + step.code + ", then choose " + step.character + ".", "bad");
        return false;
      }
      feedback("Correct! You entered " + character + ".", "good");
      keyboard.setDisabled(true);
      $("tutorial-next").disabled = false;
      $("tutorial-next").focus();
      return true;
    }
  });
  cleanupKeyboard = keyboard.destroy;
}

function renderBank() {
  $("study").innerHTML = `<section class="card bank">
    <div class="bank-toolbar">
      <div><label class="search-label" for="search">Search this set</label>
      <input class="search" id="search" type="search" placeholder="Chinese, Jyutping, or English"></div>
      ${button("bank-filter", "Missed only", "cards")}
    </div>
    <div id="results"></div>
  </section>`;

  function rows() {
    const query = $("search").value.trim().toLowerCase();
    const jyutpingQuery = normalizeJyutping(query);
    const match = item => !query || item.slice(0, 4).some((value, index) =>
      value.toLowerCase().includes(query) || (index === 2 && jyutpingQuery && normalizeJyutping(value).includes(jyutpingQuery)));
    const chars = deck().characters.filter(item => match(item) && (!bankMissed || missed("write", item)));
    const words = deck().words.filter(item => match(item) && (!bankMissed || missed("practice", item) || missed("type", item)));
    function table(items, isChars) {
      if (!items.length) return '<p class="empty">No matching ' + (isChars ? "characters" : "words") + ".</p>";
      return `<div class="table-wrap"><table aria-label="${isChars ? "Characters" : "Words"}"><thead><tr><th scope="col">Traditional</th><th scope="col">Simplified</th><th scope="col">Jyutping</th><th scope="col">Meaning</th>${isChars ? '<th scope="col">Handwriting</th>' : ""}</tr></thead><tbody>
        ${items.map(item => `<tr><td class="han" lang="zh-Hant">${item[0]}</td><td class="han" lang="zh-Hans">${item[1]}</td><td>${item[2]}</td><td>${item[3]}</td>
        ${isChars ? '<td><button class="btn row-button" type="button" data-character="' + deck().characters.indexOf(item) + '" aria-label="Write ' + item[0] + '">Write</button></td>' : ""}</tr>`).join("")}
      </tbody></table></div>`;
    }
    $("results").innerHTML = "<h2>Characters <span>" + chars.length + "</span></h2>" + table(chars, true) +
      "<h2 class='word-heading'>Words <span>" + words.length + "</span></h2>" + table(words, false);
    $("results").querySelectorAll("[data-character]").forEach(link => {
      link.onclick = () => {
        writingIndex = Number(link.dataset.character);
        location.hash = "write";
      };
    });
  }

  $("search").addEventListener("input", rows);
  $("bank-filter").setAttribute("aria-pressed", String(bankMissed));
  $("bank-filter").onclick = () => {
    bankMissed = !bankMissed;
    $("bank-filter").setAttribute("aria-pressed", String(bankMissed));
    rows();
  };
  rows();
}

function render() {
  cleanupWriter();
  cleanupWriter = () => {};
  cleanupKeyboard();
  cleanupKeyboard = () => {};
  const [label, eyebrow, title, description, mark] = modeCopy[mode];
  $("breadcrumb").textContent = label;
  $("eyebrow").textContent = eyebrow;
  $("title").textContent = title;
  $("description").textContent = description;
  $("hero-mark").textContent = mark;
  document.querySelectorAll("[data-mode]").forEach(tab => {
    if (tab.dataset.mode === mode) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
  $("category").closest(".deck-select").hidden = mode === "articles";
  if (mode === "articles") renderArticles();
  else if (mode === "write") renderWriter();
  else if (mode === "deck") renderBank();
  else if (mode === "type" && tutorialIndex !== null) renderStrokeTutorial();
  else renderRound();
}

function navigate() {
  const requested = location.hash.slice(1);
  const nextMode = Object.hasOwn(modeCopy, requested) ? requested : "write";
  if (mode === nextMode) return;
  mode = nextMode;
  tutorialIndex = null;
  reviewOnly = false;
  if (mode === "practice" || mode === "type") startRound();
  render();
}

document.querySelectorAll("[data-icon]").forEach(node => {
  node.innerHTML = icon(node.dataset.icon);
});
for (const set of studySets) {
  set.typingCharacters = new Set(set.words.flatMap(([word]) => Array.from(word)));
}
$("category").innerHTML = studySets.map((set, index) => '<option value="' + index + '">' + set.name + ' · ' + set.words.length + '</option>').join("");
$("category").value = category;
$("category").onchange = () => {
  category = Number($("category").value);
  writingIndex = 0;
  reviewOnly = false;
  if (mode === "practice" || mode === "type") startRound();
  save();
  render();
};

function openInfo(body) {
  $("info-content").innerHTML = body;
  $("info").showModal();
}
$("guide-open").onclick = () => openInfo(`<h2>How to study</h2>
  <ol>
    <li><strong>Write.</strong> Play the stroke order, trace the outline, then switch off the guide, hide the model, and write from memory.</li>
    <li><strong>Practice.</strong> Identify the traditional form of each simplified word. Review the ones you miss.</li>
    <li><strong>Type.</strong> Use the five stroke keys to enter a traditional character one stroke at a time. Open the tutorial for three guided examples.</li>
    <li><strong>Articles.</strong> Read a Cantonese model, copy a paragraph, or write your own piece with the prompt and checklist.</li>
  </ol>
  <p>Completed drills count toward your daily goal. Progress is saved in this browser.</p>`);
$("about-open").onclick = () => openInfo(`<h2>Credits</h2>
  <p>Handwriting uses Hanzi Writer under the <a href="licenses/hanzi-writer.txt">MIT license</a>.</p>
  <p>Character stroke data comes from Make Me a Hanzi and Arphic Technology under the <a href="licenses/hanzi-writer-data.txt">Arphic Public License</a>.</p>
  <p>Stroke codes are adapted from <a href="https://github.com/rime/rime-stroke">Rime 五筆畫</a> (<a href="licenses/rime-stroke.txt">LGPL-3.0</a>, <a href="licenses/gpl-3.txt">GPL-3.0</a>, <a href="licenses/rime-stroke-authors.txt">authors</a>). Cantonese readings use the <a href="https://lshk.org/jyutping-scheme/">LSHK Jyutping scheme</a> and were checked against <a href="https://github.com/rime/rime-cantonese">Rime Cantonese</a> (<a href="licenses/rime-cantonese.txt">CC BY 4.0</a>).</p>
  <p>The bundled Chinese font uses Noto Serif CJK TC under the <a href="licenses/noto-cjk.txt">SIL Open Font License</a>.</p>`);
$("info-close").onclick = () => $("info").close();
window.addEventListener("hashchange", navigate);
window.addEventListener("focus", updateGoal);
updateGoal();
navigate();
