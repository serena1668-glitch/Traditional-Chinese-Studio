"use strict";

const articleStorageKey = "fanti-article-drafts-v1";
const articleDrafts = (() => {
  try {
    return new Map(Object.entries(JSON.parse(localStorage.getItem(articleStorageKey) || "{}"))
      .filter(([, value]) => typeof value === "string"));
  } catch {
    return new Map();
  }
})();

let articleIndex = 0;
let paragraphIndex = 0;
let articleActivity = "read";
let modelHidden = false;
let articleKeyboardOpen = false;

function saveArticleDraft(key, text) {
  articleDrafts.set(key, text);
  try {
    localStorage.setItem(articleStorageKey, JSON.stringify(Object.fromEntries(articleDrafts)));
  } catch {
    return false;
  }
  return true;
}

function articleTextChars(text) {
  return Array.from(text.normalize("NFC").replace(/\s/gu, ""));
}

function comparePassage(model, draft) {
  const expected = articleTextChars(model);
  const typed = articleTextChars(draft);
  const distances = Array.from({ length: expected.length + 1 }, () => new Uint16Array(typed.length + 1));
  for (let i = 0; i <= expected.length; i++) distances[i][0] = i;
  for (let j = 0; j <= typed.length; j++) distances[0][j] = j;
  for (let i = 1; i <= expected.length; i++) {
    for (let j = 1; j <= typed.length; j++) {
      distances[i][j] = Math.min(distances[i - 1][j] + 1, distances[i][j - 1] + 1,
        distances[i - 1][j - 1] + (expected[i - 1] === typed[j - 1] ? 0 : 1));
    }
  }

  const modelErrors = new Set();
  const draftErrors = new Set();
  let i = expected.length;
  let j = typed.length;
  const edits = distances[i][j];
  while (i || j) {
    if (i && j && expected[i - 1] === typed[j - 1]) {
      i--;
      j--;
    } else if (i && j && distances[i][j] === distances[i - 1][j - 1] + 1) {
      modelErrors.add(--i);
      draftErrors.add(--j);
    } else if (i && distances[i][j] === distances[i - 1][j] + 1) {
      modelErrors.add(--i);
    } else {
      draftErrors.add(--j);
    }
  }
  return { expected, typed, edits, modelErrors, draftErrors };
}

function fillDifferenceLine(id, characters, errors) {
  const result = $(id);
  result.replaceChildren();
  characters.forEach((character, index) => {
    if (errors.has(index)) {
      const mark = document.createElement("mark");
      mark.textContent = character;
      result.append(mark);
    } else {
      result.append(character);
    }
  });
}

function articleReadMarkup(article) {
  return `<div class="article-prose han" lang="yue-Hant">
      ${article.paragraphs.map(text => "<p>" + text + "</p>").join("")}
    </div>
    <details class="register-note">
      <summary>Compare writing registers</summary>
      <p>These articles use written Cantonese. For a formal essay that calls for standard written Chinese, notice how the wording changes.</p>
      <dl>
        <div><dt>Written Cantonese</dt><dd class="han" lang="yue-Hant">${article.register[0]}</dd></div>
        <div><dt>Standard written Chinese</dt><dd class="han" lang="zh-Hant">${article.register[1]}</dd></div>
      </dl>
    </details>`;
}

function articleEditorMarkup(article) {
  const copying = articleActivity === "copy";
  return `
    ${copying ? `
      <div class="article-controls">
        <label for="article-paragraph">Paragraph</label>
        <select id="article-paragraph">${article.paragraphs.map((_, index) => `<option value="${index}">Paragraph ${index + 1}</option>`).join("")}</select>
        ${button("article-model-toggle", modelHidden ? "Show model" : "Hide model", "eye")}
      </div>
      <p class="article-model han" id="article-model" lang="yue-Hant"${modelHidden ? " hidden" : ""}>${article.paragraphs[paragraphIndex]}</p>`
      : `<div class="article-model"><h3>Writing prompt</h3><p class="han" lang="yue-Hant">${article.prompt}</p></div>`}
    <div class="article-field">
      <label for="article-draft">${copying ? "Type the selected paragraph" : "Your draft"}</label>
      <textarea class="han" id="article-draft" lang="yue-Hant" rows="${copying ? 4 : 7}" maxlength="1500" spellcheck="false"></textarea>
      <div class="article-draft-meta">
        <span id="article-save">${copying ? "" : "Drafts are saved in this browser."}</span>
        <span id="article-count"></span>
      </div>
    </div>
    <div class="article-actions">
      ${button("article-keyboard-toggle", articleKeyboardOpen ? "Hide stroke keyboard" : "Stroke keyboard", "keyboard")}
      ${copying ? button("article-compare", "Check against model", "", true) : ""}
    </div>
    <div id="article-keyboard" class="article-keyboard"${articleKeyboardOpen ? "" : " hidden"}>
      <p>Tap the stroke keys or focus a key and press 1–5. Select a character to insert it into your text.</p>
      ${articleKeyboardOpen ? strokeKeyboardMarkup() : ""}
      ${articleKeyboardOpen ? `<div class="article-punctuation" aria-label="Chinese punctuation">
        ${Array.from("，。！？：、；「」").map(mark => `<button class="btn han" type="button" data-punctuation="${mark}" aria-label="Insert ${mark}">${mark}</button>`).join("")}
      </div>` : ""}
    </div>
    ${copying ? `<div id="article-comparison" class="article-comparison" hidden>
        <p id="article-check-result" role="status"></p>
        <div id="article-differences" hidden>
          <p>Model <span id="article-model-diff" class="han" lang="yue-Hant"></span></p>
          <p>Yours <span id="article-draft-diff" class="han" lang="yue-Hant"></span></p>
        </div>
      </div>` : `<section class="article-checklist">
        <h3>Review your draft</h3>
        <ul>${article.checklist.map(item => "<li>" + item + "</li>").join("")}</ul>
      </section>`}`;
}

function renderArticles() {
  const article = studyArticles[articleIndex];
  const label = articleActivity === "read" ? "Read the model" : articleActivity === "copy" ? "Copy practice" : "Write your own";
  $("study").innerHTML = `
    <div class="article-selector card">
      <label for="article-choice">Choose an article</label>
      <select id="article-choice">${studyArticles.map((entry, index) => `<option value="${index}">${entry.title} · ${entry.genre}</option>`).join("")}</select>
    </div>
    <div class="study-layout article-layout">
      <article class="card activity article-main">
        <div class="article-heading">
          <p class="article-genre">${article.genre}</p>
          <h2 class="han" lang="yue-Hant">${article.title}</h2>
        </div>
        <div class="article-activities" role="group" aria-label="Article activity">
          ${[["read", "Read the model"], ["copy", "Copy practice"], ["compose", "Write your own"]].map(([value, title]) =>
            `<button class="btn" type="button" data-article-activity="${value}" aria-pressed="${articleActivity === value}">${title}</button>`).join("")}
        </div>
        <section aria-label="${label}">${articleActivity === "read" ? articleReadMarkup(article) : articleEditorMarkup(article)}</section>
      </article>
      <aside class="card options-card article-notes">
        <h2>Writing notes</h2>
        <p>${article.focus}</p>
        <dl>${article.notes.map(([phrase, reading, usage]) =>
          `<div><dt><span class="han" lang="yue-Hant">${phrase}</span> <span class="article-reading">${reading}</span></dt><dd>${usage}</dd></div>`).join("")}</dl>
        <a href="#deck" id="article-essay-link">Browse essay vocabulary</a>
      </aside>
    </div>`;
  $("article-choice").value = articleIndex;
  $("article-choice").onchange = () => {
    articleIndex = Number($("article-choice").value);
    paragraphIndex = 0;
    modelHidden = false;
    render();
    $("article-choice").focus();
  };
  $("article-essay-link").onclick = () => {
    const setIndex = studySets.findIndex(set => set.name.startsWith("Essay"));
    if (setIndex < 0) return;
    category = setIndex;
    $("category").value = category;
    writingIndex = 0;
    save();
  };
  $("study").querySelectorAll("[data-article-activity]").forEach(control => {
    control.onclick = () => {
      if (articleActivity === control.dataset.articleActivity) return;
      articleActivity = control.dataset.articleActivity;
      render();
      $("study").querySelector('[data-article-activity="' + articleActivity + '"]').focus();
    };
  });
  if (articleActivity !== "read") connectArticleEditor(article);
}

function connectArticleEditor(article) {
  const draft = $("article-draft");
  const copying = articleActivity === "copy";
  const key = article.id + ":" + (copying ? "copy:" + paragraphIndex : "compose");

  function refreshCount() {
    const length = articleTextChars(draft.value).length;
    $("article-count").textContent = length + (length === 1 ? " character" : " characters");
  }

  function registerEdit() {
    const persisted = saveArticleDraft(key, draft.value);
    $("article-save").textContent = persisted ? "Saved in this browser." : "Saved for this session.";
    if (copying) $("article-comparison").hidden = true;
    refreshCount();
  }

  draft.value = articleDrafts.get(key) || "";
  draft.addEventListener("input", registerEdit);
  refreshCount();

  if (copying) {
    $("article-paragraph").value = paragraphIndex;
    $("article-paragraph").onchange = () => {
      paragraphIndex = Number($("article-paragraph").value);
      render();
      $("article-paragraph").focus();
    };
    $("article-model-toggle").setAttribute("aria-pressed", String(modelHidden));
    $("article-model-toggle").onclick = () => {
      modelHidden = !modelHidden;
      $("article-model").hidden = modelHidden;
      $("article-model-toggle").setAttribute("aria-pressed", String(modelHidden));
      $("article-model-toggle").innerHTML = icon("eye") + (modelHidden ? "Show model" : "Hide model");
    };
    $("article-compare").onclick = () => {
      const result = comparePassage(article.paragraphs[paragraphIndex], draft.value);
      $("article-comparison").hidden = false;
      $("article-differences").hidden = !result.typed.length || !result.edits;
      if (!result.typed.length) {
        $("article-check-result").textContent = "Type the paragraph first.";
      } else if (!result.edits) {
        $("article-check-result").textContent = "Exact match, including punctuation.";
      } else {
        $("article-check-result").textContent = result.edits + (result.edits === 1 ? " difference. " : " differences. ") +
          "Highlighted characters are missing, extra, or different. Spaces and line breaks are ignored.";
        fillDifferenceLine("article-model-diff", result.expected, result.modelErrors);
        fillDifferenceLine("article-draft-diff", result.typed, result.draftErrors);
      }
    };
  }

  const toggle = $("article-keyboard-toggle");
  toggle.setAttribute("aria-expanded", String(articleKeyboardOpen));
  toggle.setAttribute("aria-controls", "article-keyboard");
  toggle.onclick = () => {
    articleKeyboardOpen = !articleKeyboardOpen;
    const start = draft.selectionStart;
    const end = draft.selectionEnd;
    render();
    $("article-draft").setSelectionRange(start, end);
    $("article-keyboard-toggle").focus();
  };

  if (articleKeyboardOpen) {
    function insertText(text) {
      const start = draft.selectionStart;
      const end = draft.selectionEnd;
      if (draft.value.length - (end - start) + text.length > draft.maxLength) return false;
      draft.setRangeText(text, start, end, "end");
      registerEdit();
      return true;
    }
    const keyboard = connectStrokeKeyboard({
      onSelect: insertText,
      preferredCharacters: new Set(article.paragraphs.join("")),
      shortcutScope: $("article-keyboard")
    });
    cleanupKeyboard = keyboard.destroy;
    $("article-keyboard").querySelectorAll("[data-punctuation]").forEach(control => {
      control.onclick = () => insertText(control.dataset.punctuation);
    });
  }
}
