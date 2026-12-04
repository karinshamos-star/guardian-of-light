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
      <button type="submit">לשלוח</button>`;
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
      requestAnimationFrame(() => story.scrollIntoView({ block: "nearest", behavior: "smooth" }));
      opened.add(index);
      if (opened.size === sections.length) {
        after.hidden = false;
        interactionEl.hidden = false;
      }
    });
    cardsRoot.appendChild(card);
  });
  $("#action").textContent = result.grounded_action || "";
  $("#reflection").textContent = result.reflection_question || "";
  $("#closing").textContent = result.closing || "";
  $(".takeaway").hidden = !result.grounded_action && !result.reflection_question;
  readingContent.hidden = false;
  return true;
}

function renderCommand(command) {
  lastCommand = command;
  const passthrough = Boolean(command.interaction && command.interaction.auto_advance_seconds);
  // Consecutive passthrough steps collapse into one: keep the first step's text on screen
  // and skip quickly through the rest, so only one message is shown before the next real input.
  const collapsed = passthrough && chaining;
  chaining = passthrough;
  const line = collapsed ? null : say(command.guide.dialogue, "guide");
  command = collapsed
    ? { ...command, interaction: { ...command.interaction, auto_advance_seconds: 0.3 } }
    : command;
  interactionEl.hidden = false;
  renderInteraction(command);
  const opened = renderReading(command);
  // A new reading starts at Lumina's words above the cards; otherwise follow the latest line.
  if (opened && line) chat.scrollTop = line.offsetTop - chat.offsetTop;
  else chat.scrollTop = chat.scrollHeight;
}

async function sendAction(action, payload, answer) {
  clearTimeout(autoAdvanceTimer);
  loading.hidden = false;
  error.hidden = true;
  interactionEl.innerHTML = "";
  const echo = say(answer, "visitor");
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
    if (lastCommand && !lastCommand.interaction.auto_advance_seconds) renderInteraction(lastCommand);
    error.textContent = e.message;
    error.hidden = false;
  } finally {
    loading.hidden = true;
  }
}

async function start() {
  loading.hidden = false;
  try {
    const response = await fetch("/v1/world/sessions", { method: "POST" });
    const data = await response.json();
    if (!response.ok) throw new Error("לא הצלחתי לפתוח את השער.");
    sessionId = data.session.session_id;
    renderCommand(data.command);
  } catch (e) {
    error.textContent = e.message;
    error.hidden = false;
  } finally {
    loading.hidden = true;
  }
}

start();
