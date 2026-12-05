"use strict";

const $ = (s) => document.querySelector(s);
const chat = $("#chat");
const log = $("#log");
const loading = $("#loading");
const error = $("#error");
const interactionEl = $("#interaction");
const readingContent = $("#readingContent");

let sessionId = null;
let lastCommand = null;
let autoAdvanceTimer = null;
// What the home screen recalls is only what really happened here, kept in this browser alone.
const MEMORY_KEY = "guardian.home";
let memory = {};
try { memory = JSON.parse(localStorage.getItem(MEMORY_KEY)) || {}; } catch { /* storage unavailable */ }

function remember(update) {
  memory = update ? { ...memory, ...update } : {};
  try { localStorage.setItem(MEMORY_KEY, JSON.stringify(memory)); } catch { /* storage unavailable */ }
  renderMemory();
  renderStationMarks();
}

function renderMemory() {
  document.documentElement.classList.toggle("calm", Boolean(memory.calm));
  $("#profileName").textContent = memory.name || "האזור שלי";
  $("#greeting").textContent = memory.name ? `היי ${memory.name}, טוב שהגעת ✨` : "היי, טוב שהגעת ✨";
  $("#luminaMemory").textContent = memory.question
    ? `בפעם הקודמת שאלת: "${memory.question}". רוצה לדבר על זה היום?`
    : "אני כאן להקשיב. אפשר להתחיל מכל מקום.";
  $("#lastInsight").textContent = memory.insight || "אחרי הקריאה הראשונה, השאלה שכדאי לקחת איתך תופיע כאן.";
  $("#insightSource").textContent = memory.question ? `מתוך הקריאה על: "${memory.question}"` : "";
  $("#insightSource").hidden = !memory.insight || !memory.question;
  $("#forget").hidden = !memory.insight && !memory.question;
}

const GREETING = "אני כאן איתך. אפשר לדבר על מה שמעסיק אותך, לחקור דפוס שחוזר, או פשוט להתחיל מהמקום שבו את נמצאת היום.";
const TOPICS = [
  ["להבין דפוס שחוזר בחיי", '<path d="M20 11a8 8 0 0 0-14-4M4 4v4h4M4 13a8 8 0 0 0 14 4M20 20v-4h-4"/>'],
  ["להכיר את הצללים שלי", '<path d="M12 7v12M12 11C9 4 2 3 3 8s5 6 9 4M12 11c3-7 10-8 9-3s-5 6-9 4M12 13c-6 0-7 7-3 6s3-4 3-6zM12 13c6 0 7 7 3 6s-3-4-3-6z"/>'],
  ["למצוא כיוון ומשמעות", '<path d="M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z"/>'],
  ["רגע של הקשבה לעצמי", '<path d="M12 6c3 3 3 8 0 12-3-4-3-9 0-12zM12 18c-5 0-8-3-9-8 4 0 8 3 9 8zM12 18c5 0 8-3 9-8-4 0-8 3-9 8z"/>'],
];
let opening = null; // Lumina's first line when the conversation grows out of the day's message
let preferredMethod = null; // set when a tool tile opened the conversation
let chaining = false; // true while consecutive passthrough steps are being skipped through

// Maps an ExperienceCommand's interaction.type to the WorldAction it must send back.
// The client never branches on scene/state names -- only on this small, stable set
// of interaction types, so it stays a generic renderer of whatever the server sends.
function actionFor(interaction) {
  switch (interaction.type) {
    case "continue":
      return { action: interaction.input_key, buildPayload: () => ({}) };
    case "ask_question":
      return { action: "ask_question", buildPayload: (value) => ({ [interaction.input_key || "question"]: value }) };
    case "choose_option":
      return { action: interaction.input_key, buildPayload: (value) => ({ option_id: value }) };
    case "talk_to_guide":
      return { action: "talk_to_guide", buildPayload: () => ({}) };
    case "follow_guide":
      return { action: "follow_guide", buildPayload: () => ({}) };
    default:
      return null;
  }
}

// One continuous conversation: Lumina's lines and the visitor's answers accumulate.
function say(text, who) {
  if (!text) return null;
  const line = document.createElement("p");
  line.className = `line line--${who}`;
  line.textContent = text;
  log.appendChild(line);
  return line;
}

// Starting points under Lumina's greeting; tapping one asks it as the question.
function showTopics() {
  const wrap = document.createElement("div");
  wrap.className = "topics";
  TOPICS.forEach(([label, icon]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${label}`;
    button.addEventListener("click", () => sendAction("ask_question", { question: label }, label));
    wrap.appendChild(button);
  });
  const moons = document.createElement("div");
  moons.className = "moons";
  moons.setAttribute("aria-hidden", "true");
  moons.textContent = "☽ ☽ ● ☾ ☾";
  log.append(wrap, moons);
}

function renderInteraction(command) {
  clearTimeout(autoAdvanceTimer);
  interactionEl.innerHTML = "";
  const interaction = command.interaction;
  const resolved = actionFor(interaction);
  if (!resolved) return;

  if (interaction.type === "choose_option") {
    const wrap = document.createElement("div");
    wrap.className = "options";
    (interaction.options || []).forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = option.label;
      button.addEventListener("click", () => sendAction(resolved.action, resolved.buildPayload(option.id), option.label));
      wrap.appendChild(button);
    });
    interactionEl.appendChild(wrap);
    return;
  }

  if (interaction.type === "ask_question") {
    const form = document.createElement("form");
    form.className = "question";
    form.innerHTML = `
      <label class="sr-only" for="questionInput">${interaction.prompt || ""}</label>
      <input id="questionInput" autocomplete="off" placeholder="${interaction.prompt || ""}">
      <button type="submit" aria-label="לשלוח"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l18-8-8 18-2.500-7.500zM10.500 13.500L21 3"/></svg></button>`;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = form.querySelector("#questionInput").value.trim();
      if (!value) return;
      sendAction(resolved.action, resolved.buildPayload(value), value);
    });
    interactionEl.appendChild(form);
    return;
  }

  // Passthrough steps advance on their own: show a quiet progress cue instead of a button
  // so they don't read as "press to continue".
  if (interaction.auto_advance_seconds) {
    const cue = document.createElement("div");
    cue.className = "advancing";
    cue.setAttribute("aria-live", "polite");
    cue.textContent = "· · ·";
    interactionEl.appendChild(cue);
    autoAdvanceTimer = setTimeout(
      () => sendAction(resolved.action, resolved.buildPayload()),
      interaction.auto_advance_seconds * 1000,
    );
    return;
  }

  // "continue", "talk_to_guide", "follow_guide" all render as a single button.
  const button = document.createElement("button");
  button.type = "button";
  button.className = "primary";
  button.textContent = interaction.prompt || "המשך";
  button.addEventListener("click", () => sendAction(resolved.action, resolved.buildPayload()));
  interactionEl.appendChild(button);

}

// The reading opens card by card: all cards lie face down, each tap turns one over and
// tells only its story. The takeaway and the way onward appear once all are open.
function renderReading(command) {
  const result = command.payload && command.payload.reading;
  if (!result || result.status !== "completed") {
    readingContent.hidden = true;
    return false;
  }

  const sections = result.sections || [];
  const cardsRoot = $("#cards");
  const story = $("#cardStory");
  const after = $("#afterReading");
  const opened = new Set();
  cardsRoot.innerHTML = "";
  story.textContent = "הקלפים מונחים לפניך. אפשר לפתוח אותם אחד אחד, בקצב שלך.";
  after.hidden = true;
  interactionEl.hidden = sections.length > 0;

  sections.forEach((section, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.style.animationDelay = `${index * 220}ms`;
    card.setAttribute("aria-label", `לפתוח: ${section.position}`);
    card.innerHTML = `
      <span class="card__inner">
        <span class="card__back" aria-hidden="true">✦</span>
        <span class="card__face" aria-hidden="true">${section.card}</span>
      </span>
      <span class="card__position">${section.position}</span>`;
    card.addEventListener("click", () => {
      card.classList.add("is-open");
      card.setAttribute("aria-label", `${section.position}: ${section.card}`);
      cardsRoot.querySelectorAll(".is-current").forEach((el) => el.classList.remove("is-current"));
      card.classList.add("is-current");
      story.textContent = section.text;
      requestAnimationFrame(() => story.scrollIntoView({ block: "nearest", behavior: memory.calm ? "auto" : "smooth" }));
      opened.add(index);
      if (opened.size === sections.length) {
        after.hidden = false;
        interactionEl.hidden = false;
      }
    });
    if (section.image) {
      const art = document.createElement("img");
      art.src = section.image;
      art.alt = "";
      const face = card.querySelector(".card__face");
      face.classList.add("card__face--art");
      face.replaceChildren(art);
    }
    cardsRoot.appendChild(card);
  });
  $("#action").textContent = result.grounded_action || "";
  $("#reflection").textContent = result.reflection_question || "";
  $("#closing").textContent = result.closing || "";
  saveInsight(result);
  $(".takeaway").hidden = !result.grounded_action && !result.reflection_question;
  readingContent.hidden = false;
  return true;
}

function renderCommand(command) {
  let offerTopics = false;
  if (command.interaction?.input_key === "question") {
    offerTopics = !opening;
    command = {
      ...command,
      guide: { ...command.guide, dialogue: opening || GREETING },
      interaction: { ...command.interaction, prompt: "כתבי ללומינה..." },
    };
    opening = null;
  }
  lastCommand = command;
  // A tool tile already answered "which way?", so don't ask again.
  const offered = command.interaction?.input_key === "choose_method" ? command.interaction.options || [] : [];
  const preset = offered.find((option) => option.id === preferredMethod);
  if (preset) {
    preferredMethod = null;
    sendAction("choose_method", { option_id: preset.id }, preset.label);
    return;
  }
  const passthrough = Boolean(command.interaction && command.interaction.auto_advance_seconds);
  // Consecutive passthrough steps collapse into one: keep the first step's text on screen
  // and skip quickly through the rest, so only one message is shown before the next real input.
  const collapsed = passthrough && chaining;
  chaining = passthrough;
  const line = collapsed ? null : say(command.guide.dialogue, "guide");
  command = collapsed
    ? { ...command, interaction: { ...command.interaction, auto_advance_seconds: 0.3 } }
    : command;
  if (offerTopics) showTopics();
  interactionEl.hidden = false;
  renderInteraction(command);
  const opened = renderReading(command);
  // A new reading starts at Lumina's words above the cards; otherwise follow the latest line.
  if (opened && line) chat.scrollTop = line.offsetTop - chat.offsetTop;
  else chat.scrollTop = offerTopics ? 0 : chat.scrollHeight;
}

async function sendAction(action, payload, answer) {
  clearTimeout(autoAdvanceTimer);
  loading.hidden = false;
  error.hidden = true;
  interactionEl.innerHTML = "";
  const echo = say(answer, "visitor");
  const topics = log.querySelectorAll(".topics button");
  topics.forEach((button) => { button.disabled = true; });
  if (payload.question) remember({ question: payload.question, insight: null });
  chat.scrollTop = chat.scrollHeight;
  try {
    const response = await fetch(`/v1/world/sessions/${sessionId}/actions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
    // Sessions live in server memory, so a restart loses them: open a new one instead of failing.
    if (response.status === 404) {
      chaining = false;
      readingContent.hidden = true;
      log.innerHTML = "";
      await start();
      error.textContent = "השיחה הקודמת נסגרה, אז פתחתי את השער מחדש.";
      error.hidden = false;
      return;
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "הפעולה לא הושלמה.");
    renderCommand(data.command);
  } catch (e) {
    echo?.remove();
    topics.forEach((button) => { button.disabled = false; });
    if (lastCommand && !lastCommand.interaction.auto_advance_seconds) renderInteraction(lastCommand);
    error.textContent = e.message;
    error.hidden = false;
  } finally {
    loading.hidden = true;
  }
}

async function post(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error("לא הצלחתי לפתוח את השער.");
  return data;
}

// The arrival scenes are walked through silently, so the conversation opens on one line: the question.
async function start() {
  loading.hidden = false;
  try {
    const data = await post("/v1/world/sessions");
    sessionId = data.session.session_id;
    let command = data.command;
    while (command.interaction.type !== "ask_question") {
      const { action, buildPayload } = actionFor(command.interaction);
      command = (await post(`/v1/world/sessions/${sessionId}/actions`, { action, payload: buildPayload() })).command;
    }
    renderCommand(command);
  } catch (e) {
    started = false;
    error.textContent = e.message;
    error.hidden = false;
  } finally {
    loading.hidden = true;
  }
}

let started = false;

function show(view) {
  $("#home").hidden = view !== "home";
  $("#day").hidden = view !== "day";
  $("#day").scrollTop = 0;
  $("#journeyPage").hidden = view !== "journey";
  $("#insightsPage").hidden = view !== "insights";
  $("#numerologyPage").hidden = view !== "numerology";
  if (view === "journey") renderJourney();
  if (view === "insights") renderInsights();
  $("#welcome").hidden = view !== "chat";
  document.querySelectorAll(".side [data-view]").forEach((el) => {
    if (el.dataset.view === view) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  if (view === "chat" && !started) {
    started = true;
    start();
  }
  if (started) {
    $("#talk span").textContent = "להמשיך את השיחה";
    $("#talk").className = "primary";
    $("#newChat").hidden = false;
  }
}

document.querySelectorAll("[data-view]").forEach((el) => el.addEventListener("click", () => show(el.dataset.view)));
document.querySelectorAll("[data-method]").forEach((el) => el.addEventListener("click", () => {
  preferredMethod = el.dataset.method;
  show("chat");
  if (lastCommand?.interaction.input_key === "choose_method") renderCommand(lastCommand);
}));
function newConversation(firstLine = null) {
  opening = firstLine;
  clearTimeout(autoAdvanceTimer);
  lastCommand = null;
  chaining = false;
  log.innerHTML = "";
  interactionEl.innerHTML = "";
  readingContent.hidden = true;
  error.hidden = true;
  started = false;
  show("chat");
}
$("#freshTalk").addEventListener("click", () => newConversation());
$("#history").addEventListener("click", () => { $("#disclaimer").textContent = "היסטוריית שיחות תיפתח בהמשך."; });
$("#newChat").addEventListener("click", () => newConversation());
$("#dayTalk").addEventListener("click", () => newConversation(window.dayOpening));
document.querySelectorAll("[data-soon]").forEach((el) => el.addEventListener("click", () => {
  $("#soon").textContent = `${el.textContent.trim()} ייפתח בהמשך.`;
}));
$("#profile").addEventListener("click", () => {
  $("#nameInput").value = memory.name || "";
  $("#profileDialog").returnValue = "";
  $("#calm").checked = Boolean(memory.calm);
  $("#settingsStatus").textContent = "";
  disarm();
  $("#profileDialog").showModal();
});
$("#profileDialog").addEventListener("close", () => {
  if ($("#profileDialog").returnValue === "save") remember({ name: $("#nameInput").value.trim() });
});
$("#calm").addEventListener("change", () => remember({ calm: $("#calm").checked }));
// Deleting takes a second tap on the same button.
const deletions = {
  clearHistory: () => {
    remember({ question: null, insight: null, insights: [] });
    $("#settingsStatus").textContent = "ההיסטוריה נמחקה.";
  },
  clearAll: () => {
    remember(null);
    location.reload();
  },
};
function disarm() {
  Object.keys(deletions).forEach((id) => {
    const button = document.getElementById(id);
    if (button.dataset.label) button.textContent = button.dataset.label;
    delete button.dataset.label;
  });
}
Object.entries(deletions).forEach(([id, run]) => document.getElementById(id).addEventListener("click", (event) => {
  const button = event.currentTarget;
  if (button.dataset.label) {
    disarm();
    run();
    return;
  }
  disarm();
  button.dataset.label = button.textContent;
  button.textContent = "ללחוץ שוב לאישור";
}));
$("#forget").addEventListener("click", () => remember({ question: null, insight: null, insights: [] }));
if (memory.insight && !memory.insights) {
  remember({ insights: [{ question: memory.question || "", reflection: memory.insight }] });
}
renderMemory();
renderStationMarks();
$("#today").textContent = new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
show("home");
