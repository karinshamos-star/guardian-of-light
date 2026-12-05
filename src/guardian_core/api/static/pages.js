"use strict";
// "המסע שלי" and "התובנות שלי". Everything the visitor writes stays in this browser (see `memory`).
const STATIONS = [
  ["היכרות", "היכרות ראשונית עם העולם הפנימי שלך", [
    "מה הביא אותך לכאן עכשיו?", "איך את מרגישה בתקופה הזו, בכמה מילים?", "מה היית רוצה שישתנה, גם אם זה קטן?"]],
  ["פרופיל אישי", "היכרות עם האישיות והנטיות שלך", [
    "מה נותן לך אנרגיה, ומה לוקח אותה?", "איך את מגיבה כשמשהו לא הולך כמו שתכננת?", "איזו תכונה בך את אוהבת, גם אם לא תמיד מודה בזה?"]],
  ["דפוסים", "זיהוי דפוסים ואמונות שחוזרים בחייך", [
    "איזה מצב חוזר אצלך שוב ושוב?", "מה את אומרת לעצמך ברגעים האלה?", "איפה פגשת את המשפט הזה בפעם הראשונה?"]],
  ["שינוי", "בחירת דרכי פעולה חדשות", [
    "מה היית רוצה לעשות אחרת בפעם הבאה?", "מה הצעד הקטן ביותר שאפשרי השבוע?", "מה או מי יכול לעזור לך בזה?"]],
  ["אינטגרציה", "הטמעת התובנות בחיי היומיום", [
    "מה כבר השתנה, אפילו מעט?", "מה את רוצה לשמור איתך מהדרך?", "איך תזכירי לעצמך את זה ביום קשה?"]],
];

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

const answersFor = (index) => (memory.journey && memory.journey[index]) || [];

function stationState(index) {
  const done = STATIONS[index][2].filter((_, q) => (answersFor(index)[q] || "").trim()).length;
  const total = STATIONS[index][2].length;
  return { done, total, label: done === total ? "הושלמה" : done ? "בתהליך" : "טרם התחילה" };
}

// The stations list on the home card reflects what was really written.
function renderStationMarks() {
  document.querySelectorAll(".stations li").forEach((item, index) => {
    const { done, total } = stationState(index);
    item.classList.toggle("is-done", done === total);
    item.classList.toggle("is-active", done > 0 && done < total);
    item.querySelector("i").textContent = done === total ? "✓" : index + 1;
  });
}

function renderJourney() {
  const root = $("#journeyList");
  root.innerHTML = "";
  const current = STATIONS.findIndex((_, i) => stationState(i).label !== "הושלמה");
  STATIONS.forEach(([name, description, questions], index) => {
    const station = element("details", "", "panel station");
    station.open = index === current;
    const summary = element("summary");
    const title = element("h2", `${index + 1}. ${name}`);
    const state = element("span", "", "chip");
    const describeState = () => {
      const { done, total, label } = stationState(index);
      state.textContent = `${label} · ${done} מתוך ${total}`;
    };
    describeState();
    summary.append(title, state, element("p", description));
    station.appendChild(summary);
    questions.forEach((question, q) => {
      const label = element("label", question);
      const field = element("textarea");
      field.rows = 2;
      field.maxLength = 1000;
      field.value = answersFor(index)[q] || "";
      field.addEventListener("input", () => {
        const answers = [...answersFor(index)];
        answers[q] = field.value;
        remember({ journey: { ...memory.journey, [index]: answers } });
        describeState();
      });
      label.appendChild(field);
      station.appendChild(label);
    });
    root.appendChild(station);
  });
}

function renderInsights() {
  const root = $("#insightList");
  root.innerHTML = "";
  const insights = memory.insights || [];
  if (!insights.length) {
    const empty = element("section", "", "panel");
    const button = element("button", "לשיחה עם לומינה", "primary");
    button.type = "button";
    button.addEventListener("click", () => show("chat"));
    empty.append(element("h2", "עוד אין כאן תובנות"), element("p", "אחרי כל קריאה יישמרו כאן השאלה שלך, מה כדאי לקחת איתך והצעד הקטן."), button);
    root.appendChild(empty);
    return;
  }
  insights.forEach((insight, index) => {
    const card = element("article", "", "panel");
    if (insight.date) card.appendChild(element("small", new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" }).format(new Date(insight.date))));
    if (insight.question) card.appendChild(element("h2", `"${insight.question}"`));
    if (insight.cards) card.appendChild(element("p", `הקלפים: ${insight.cards}`));
    if (insight.reflection) card.appendChild(element("p", `שאלה לקחת איתך: ${insight.reflection}`));
    if (insight.action) card.appendChild(element("p", `צעד קטן: ${insight.action}`));
    const remove = element("button", "למחוק", "link");
    remove.type = "button";
    remove.addEventListener("click", () => {
      if (remove.textContent === "למחוק") {
        remove.textContent = "ללחוץ שוב לאישור";
        return;
      }
      const rest = insights.filter((_, i) => i !== index);
      remember({ insights: rest, insight: rest[0]?.reflection || null });
      renderInsights();
    });
    card.appendChild(remove);
    root.appendChild(card);
  });
}

// Lumina's card texts end with "question, then small step", so that is what gets kept from a reading.
function saveInsight(result) {
  const sections = result.sections || [];
  const paragraphs = (sections[sections.length - 1]?.text || "").trim().split("\n\n");
  const reflection = result.reflection_question || paragraphs[paragraphs.length - 2];
  if (!reflection) return;
  const insights = memory.insights || [];
  const entry = {
    date: Date.now(),
    question: memory.question || "",
    reflection,
    action: result.grounded_action || paragraphs[paragraphs.length - 1],
    cards: sections.map((section) => section.card).join(", "),
  };
  const repeated = insights[0] && insights[0].question === entry.question && insights[0].cards === entry.cards;
  remember({ insight: entry.reflection, insights: repeated ? insights : [entry, ...insights].slice(0, 50) });
}
