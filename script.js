const STORAGE_KEYS = {
  markdown: "studyMarkdownNotes",
  code: "studyCodeNotes",
  gallery: "studyGalleryImages",
  settings: "pomodoroSettings"
};

const state = {
  timerId: null,
  mode: "focus",
  remainingSeconds: 25 * 60,
  isRunning: false,
  completedFocusSessions: 0,
  selectedImageData: ""
};

const elements = {
  todayText: document.querySelector("#todayText"),
  timerDisplay: document.querySelector("#timerDisplay"),
  timerModeText: document.querySelector("#timerModeText"),
  focusInput: document.querySelector("#focusInput"),
  shortBreakInput: document.querySelector("#shortBreakInput"),
  longBreakInput: document.querySelector("#longBreakInput"),
  startTimerBtn: document.querySelector("#startTimerBtn"),
  pauseTimerBtn: document.querySelector("#pauseTimerBtn"),
  resetTimerBtn: document.querySelector("#resetTimerBtn"),
  pomodoroCount: document.querySelector("#pomodoroCount"),
  markdownTitle: document.querySelector("#markdownTitle"),
  markdownContent: document.querySelector("#markdownContent"),
  markdownPreview: document.querySelector("#markdownPreview"),
  saveMarkdownBtn: document.querySelector("#saveMarkdownBtn"),
  clearMarkdownBtn: document.querySelector("#clearMarkdownBtn"),
  markdownList: document.querySelector("#markdownList"),
  codeTitle: document.querySelector("#codeTitle"),
  codeLanguage: document.querySelector("#codeLanguage"),
  codeContent: document.querySelector("#codeContent"),
  saveCodeBtn: document.querySelector("#saveCodeBtn"),
  copyCurrentCodeBtn: document.querySelector("#copyCurrentCodeBtn"),
  clearCodeBtn: document.querySelector("#clearCodeBtn"),
  codeList: document.querySelector("#codeList"),
  imageTitle: document.querySelector("#imageTitle"),
  imageInput: document.querySelector("#imageInput"),
  saveImageBtn: document.querySelector("#saveImageBtn"),
  galleryGrid: document.querySelector("#galleryGrid"),
  saveStatus: document.querySelector("#saveStatus")
};

function init() {
  setTodayText();
  loadTimerSettings();
  bindEvents();
  resetTimer(false);
  renderMarkdownPreview();
  renderMarkdownNotes();
  renderCodeNotes();
  renderGallery();
}

function setTodayText() {
  const formatter = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long"
  });
  elements.todayText.textContent = formatter.format(new Date());
}

function bindEvents() {
  elements.startTimerBtn.addEventListener("click", startTimer);
  elements.pauseTimerBtn.addEventListener("click", pauseTimer);
  elements.resetTimerBtn.addEventListener("click", () => resetTimer(true));

  [elements.focusInput, elements.shortBreakInput, elements.longBreakInput].forEach((input) => {
    input.addEventListener("change", () => {
      saveTimerSettings();
      if (!state.isRunning) resetTimer(false);
    });
  });

  elements.markdownContent.addEventListener("input", renderMarkdownPreview);
  elements.saveMarkdownBtn.addEventListener("click", saveMarkdownNote);
  elements.clearMarkdownBtn.addEventListener("click", clearMarkdownForm);

  elements.saveCodeBtn.addEventListener("click", saveCodeNote);
  elements.copyCurrentCodeBtn.addEventListener("click", () => copyText(elements.codeContent.value));
  elements.clearCodeBtn.addEventListener("click", clearCodeForm);

  elements.imageInput.addEventListener("change", handleImageSelect);
  elements.saveImageBtn.addEventListener("click", saveGalleryImage);
}

function loadTimerSettings() {
  const settings = getFromStorage(STORAGE_KEYS.settings, null);
  if (!settings) return;

  elements.focusInput.value = settings.focus || 25;
  elements.shortBreakInput.value = settings.shortBreak || 5;
  elements.longBreakInput.value = settings.longBreak || 15;
}

function saveTimerSettings() {
  const settings = {
    focus: getPositiveNumber(elements.focusInput.value, 25),
    shortBreak: getPositiveNumber(elements.shortBreakInput.value, 5),
    longBreak: getPositiveNumber(elements.longBreakInput.value, 15)
  };
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  setSaveStatus("타이머 설정 저장 완료");
}

function startTimer() {
  if (state.isRunning) return;
  state.isRunning = true;
  elements.startTimerBtn.textContent = "진행 중";

  state.timerId = setInterval(() => {
    state.remainingSeconds -= 1;
    updateTimerDisplay();

    if (state.remainingSeconds <= 0) {
      completeTimerCycle();
    }
  }, 1000);
}

function pauseTimer() {
  state.isRunning = false;
  elements.startTimerBtn.textContent = "시작";
  clearInterval(state.timerId);
}

function resetTimer(showStatus) {
  pauseTimer();
  state.mode = "focus";
  state.remainingSeconds = getPositiveNumber(elements.focusInput.value, 25) * 60;
  updateTimerDisplay();
  updateTimerModeText();
  if (showStatus) setSaveStatus("타이머가 초기화되었습니다.");
}

function completeTimerCycle() {
  pauseTimer();

  if (state.mode === "focus") {
    state.completedFocusSessions += 1;
    elements.pomodoroCount.textContent = state.completedFocusSessions;

    if (state.completedFocusSessions % 4 === 0) {
      state.mode = "longBreak";
      state.remainingSeconds = getPositiveNumber(elements.longBreakInput.value, 15) * 60;
    } else {
      state.mode = "shortBreak";
      state.remainingSeconds = getPositiveNumber(elements.shortBreakInput.value, 5) * 60;
    }
  } else {
    state.mode = "focus";
    state.remainingSeconds = getPositiveNumber(elements.focusInput.value, 25) * 60;
  }

  updateTimerDisplay();
  updateTimerModeText();
  setSaveStatus("타이머 한 사이클이 완료되었습니다.");
}

function updateTimerDisplay() {
  const minutes = Math.floor(state.remainingSeconds / 60).toString().padStart(2, "0");
  const seconds = (state.remainingSeconds % 60).toString().padStart(2, "0");
  elements.timerDisplay.textContent = `${minutes}:${seconds}`;
}

function updateTimerModeText() {
  const modeText = {
    focus: "집중 시간",
    shortBreak: "짧은 휴식",
    longBreak: "긴 휴식"
  };
  elements.timerModeText.textContent = modeText[state.mode];
}

function getPositiveNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function saveMarkdownNote() {
  const title = elements.markdownTitle.value.trim();
  const content = elements.markdownContent.value.trim();

  if (!title || !content) {
    alert("마크다운 노트 제목과 내용을 모두 입력하세요.");
    return;
  }

  const notes = getFromStorage(STORAGE_KEYS.markdown, []);
  notes.unshift({
    id: createId(),
    title,
    content,
    createdAt: getDateText()
  });

  localStorage.setItem(STORAGE_KEYS.markdown, JSON.stringify(notes));
  clearMarkdownForm();
  renderMarkdownNotes();
  setSaveStatus("마크다운 노트 저장 완료");
}

function clearMarkdownForm() {
  elements.markdownTitle.value = "";
  elements.markdownContent.value = "";
  renderMarkdownPreview();
}

function renderMarkdownPreview() {
  const content = elements.markdownContent.value.trim();
  if (!content) {
    elements.markdownPreview.classList.add("empty-state");
    elements.markdownPreview.textContent = "마크다운을 입력하면 이곳에 미리보기가 표시됩니다.";
    return;
  }

  elements.markdownPreview.classList.remove("empty-state");
  elements.markdownPreview.innerHTML = parseMarkdown(content);
}

function parseMarkdown(markdown) {
  const escaped = escapeHtml(markdown);
  return escaped
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>")
    .replace(/\*\*(.*?)\*\*/gim, "<strong>$1</strong>")
    .replace(/`([^`]+)`/gim, "<code>$1</code>")
    .replace(/^- (.*$)/gim, "<li>$1</li>")
    .replace(/(<li>.*<\/li>)/gims, "<ul>$1</ul>")
    .replace(/\n/g, "<br />");
}

function renderMarkdownNotes() {
  const notes = getFromStorage(STORAGE_KEYS.markdown, []);
  elements.markdownList.innerHTML = "";

  if (notes.length === 0) {
    elements.markdownList.innerHTML = `<p class="empty-state">저장된 마크다운 노트가 없습니다.</p>`;
    return;
  }

  notes.forEach((note) => {
    const item = document.createElement("article");
    item.className = "saved-item";
    item.innerHTML = `
      <h4>${escapeHtml(note.title)}</h4>
      <p>${note.createdAt}</p>
      <div class="item-actions">
        <button data-action="load" data-id="${note.id}">불러오기</button>
        <button class="danger" data-action="delete" data-id="${note.id}">삭제</button>
      </div>
    `;
    elements.markdownList.appendChild(item);
  });

  elements.markdownList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", handleMarkdownAction);
  });
}

function handleMarkdownAction(event) {
  const id = event.target.dataset.id;
  const action = event.target.dataset.action;
  const notes = getFromStorage(STORAGE_KEYS.markdown, []);
  const note = notes.find((item) => String(item.id) === String(id));

  if (action === "load" && note) {
    elements.markdownTitle.value = note.title;
    elements.markdownContent.value = note.content;
    renderMarkdownPreview();
  }

  if (action === "delete") {
    const filtered = notes.filter((item) => String(item.id) !== String(id));
    localStorage.setItem(STORAGE_KEYS.markdown, JSON.stringify(filtered));
    renderMarkdownNotes();
    setSaveStatus("마크다운 노트 삭제 완료");
  }
}

function saveCodeNote() {
  const title = elements.codeTitle.value.trim();
  const language = elements.codeLanguage.value;
  const code = elements.codeContent.value.trim();

  if (!title || !code) {
    alert("코드 제목과 코드를 모두 입력하세요.");
    return;
  }

  const notes = getFromStorage(STORAGE_KEYS.code, []);
  notes.unshift({
    id: createId(),
    title,
    language,
    code,
    createdAt: getDateText()
  });

  localStorage.setItem(STORAGE_KEYS.code, JSON.stringify(notes));
  clearCodeForm();
  renderCodeNotes();
  setSaveStatus("코드 메모 저장 완료");
}

function clearCodeForm() {
  elements.codeTitle.value = "";
  elements.codeLanguage.value = "HTML";
  elements.codeContent.value = "";
}

function renderCodeNotes() {
  const notes = getFromStorage(STORAGE_KEYS.code, []);
  elements.codeList.innerHTML = "";

  if (notes.length === 0) {
    elements.codeList.innerHTML = `<p class="empty-state">저장된 코드 메모가 없습니다.</p>`;
    return;
  }

  notes.forEach((note) => {
    const item = document.createElement("article");
    item.className = "saved-item";
    item.innerHTML = `
      <h4>${escapeHtml(note.title)} <small>(${escapeHtml(note.language)})</small></h4>
      <p>${note.createdAt}</p>
      <pre><code>${escapeHtml(note.code)}</code></pre>
      <div class="item-actions">
        <button data-action="load" data-id="${note.id}">불러오기</button>
        <button data-action="copy" data-id="${note.id}">복사</button>
        <button class="danger" data-action="delete" data-id="${note.id}">삭제</button>
      </div>
    `;
    elements.codeList.appendChild(item);
  });

  elements.codeList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", handleCodeAction);
  });
}

function handleCodeAction(event) {
  const id = event.target.dataset.id;
  const action = event.target.dataset.action;
  const notes = getFromStorage(STORAGE_KEYS.code, []);
  const note = notes.find((item) => String(item.id) === String(id));

  if (action === "load" && note) {
    elements.codeTitle.value = note.title;
    elements.codeLanguage.value = note.language;
    elements.codeContent.value = note.code;
  }

  if (action === "copy" && note) {
    copyText(note.code);
  }

  if (action === "delete") {
    const filtered = notes.filter((item) => String(item.id) !== String(id));
    localStorage.setItem(STORAGE_KEYS.code, JSON.stringify(filtered));
    renderCodeNotes();
    setSaveStatus("코드 메모 삭제 완료");
  }
}

function handleImageSelect(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("이미지 파일만 첨부할 수 있습니다.");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    state.selectedImageData = reader.result;
    setSaveStatus("이미지가 선택되었습니다.");
  };
  reader.readAsDataURL(file);
}

function saveGalleryImage() {
  const title = elements.imageTitle.value.trim();

  if (!title || !state.selectedImageData) {
    alert("이미지 제목과 이미지 파일을 모두 선택하세요.");
    return;
  }

  const images = getFromStorage(STORAGE_KEYS.gallery, []);
  images.unshift({
    id: createId(),
    title,
    imageData: state.selectedImageData,
    createdAt: getDateText()
  });

  try {
    localStorage.setItem(STORAGE_KEYS.gallery, JSON.stringify(images));
  } catch (error) {
    alert("저장 공간이 부족합니다. 이미지 크기를 줄이거나 기존 이미지를 삭제해 주세요.");
    return;
  }

  elements.imageTitle.value = "";
  elements.imageInput.value = "";
  state.selectedImageData = "";
  renderGallery();
  setSaveStatus("이미지 갤러리 저장 완료");
}

function renderGallery() {
  const images = getFromStorage(STORAGE_KEYS.gallery, []);
  elements.galleryGrid.innerHTML = "";

  if (images.length === 0) {
    elements.galleryGrid.innerHTML = `<p class="empty-state">첨부된 이미지가 없습니다.</p>`;
    return;
  }

  images.forEach((image) => {
    const item = document.createElement("article");
    item.className = "gallery-item";
    item.innerHTML = `
      <img src="${image.imageData}" alt="${escapeHtml(image.title)}" />
      <h4>${escapeHtml(image.title)}</h4>
      <p>${image.createdAt}</p>
      <div class="item-actions">
        <button class="danger" data-id="${image.id}">삭제</button>
      </div>
    `;
    elements.galleryGrid.appendChild(item);
  });

  elements.galleryGrid.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => deleteGalleryImage(button.dataset.id));
  });
}

function deleteGalleryImage(id) {
  const images = getFromStorage(STORAGE_KEYS.gallery, []);
  const filtered = images.filter((image) => String(image.id) !== String(id));
  localStorage.setItem(STORAGE_KEYS.gallery, JSON.stringify(filtered));
  renderGallery();
  setSaveStatus("이미지 삭제 완료");
}

function getFromStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getDateText() {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date());
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function copyText(text) {
  if (!text.trim()) {
    alert("복사할 내용이 없습니다.");
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    setSaveStatus("클립보드에 복사되었습니다.");
  } catch (error) {
    alert("복사에 실패했습니다. 브라우저 권한을 확인하세요.");
  }
}

function setSaveStatus(message) {
  elements.saveStatus.textContent = `저장 상태: ${message}`;
}

init();
