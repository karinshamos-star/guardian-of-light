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

// Per station: icon, a word from Lumina and a hint inside each answer field. DRAFT wording beyond station 1.
const STATION_LOOK = [
  ['<path d="M12 5c3 3 3 8 0 12-3-4-3-9 0-12zM12 17c-5 0-8-3-9-8 4 0 8 3 9 8zM12 17c5 0 8-3 9-8-4 0-8 3-9 8zM6 20h12"/>',
    "אין צורך למצוא את המילים המושלמות. כתבי את מה שעולה בך כרגע.",
    ["ספרי מה מעסיק אותך בתקופה הזו...", "אפשר להתחיל גם מתחושה אחת קטנה...", "מה היית רוצה להרגיש או להבין אחרת?"]],
  ['<circle cx="12" cy="8" r="4"/><path d="M4 21c1-8 15-8 16 0"/>',
    "אין כאן תשובה נכונה. אפשר פשוט להסתכל עלייך בסקרנות.",
    ["רגע, אדם או פעולה שעולים לך...", "מה קורה בגוף, במחשבה, בהתנהגות...", "תכונה אחת, גם קטנה..."]],
  ['<path d="M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    "דפוס שחוזר הוא לא כישלון. הוא משהו שמבקש שיראו אותו.",
    ["מצב שמרגיש לך מוכר...", "המשפט, כמו שהוא נשמע בתוכך...", "אם עולה זיכרון, אפשר לכתוב אותו..."]],
  ['<path d="M12 7v12M12 11C9 4 2 3 3 8s5 6 9 4M12 11c3-7 10-8 9-3s-5 6-9 4M12 13c-6 0-7 7-3 6s3-4 3-6zM12 13c6 0 7 7 3 6s-3-4-3-6z"/>',
    "שינוי לא חייב להיות גדול. צעד קטן שאפשר לעשות מספיק.",
    ["תגובה אחרת שהיית רוצה לנסות...", "משהו של כמה דקות...", "אדם, מקום, הרגל..."]],
  ['<path d="M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z"/>',
    "עצרי לרגע וראי את הדרך שעשית, גם את החלקים השקטים שבה.",
    ["גם שינוי זעיר נחשב...", "הבנה, תחושה או משפט...", "תזכורת שתדבר אלייך..."]],
];
const QUESTION_ICONS = [
  '<path d="M12 21v-9M12 12C12 8 9 6 4 6c0 4 3 6 8 6zM12 12c0-4 3-6 8-6 0 4-3 6-8 6z"/>',
  '<path d="M12 20S3 15 3 9a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 6-9 11-9 11z"/>',
  '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
];

function icon(paths) {
  const el = element("span", "", "icon");
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
  return el;
}

function button(text, className, onClick) {
  const el = element("button", text, className);
  el.type = "button";
  el.addEventListener("click", onClick);
  return el;
}

let openStation = null; // the station on screen; null means "the first one not finished yet"

function renderJourney() {
  const root = $("#journeyList");
  if (openStation === null) openStation = Math.max(0, STATIONS.findIndex((_, i) => stationState(i).label !== "הושלמה"));
  const index = openStation;
  const [name, description, questions] = STATIONS[index];
  const [paths, word, hints] = STATION_LOOK[index];
  const go = (target) => {
    openStation = target;
    renderJourney();
    $("#journeyPage").scrollTop = 0;
  };

  const steps = element("nav", "", "steps");
  steps.setAttribute("aria-label", "תחנות המסע");
  const marks = STATIONS.map(([title], i) => {
    const step = button("", "step", () => go(i));
    const number = element("i");
    if (i === index) step.setAttribute("aria-current", "step");
    step.append(number, icon(STATION_LOOK[i][0]), element("b", title));
    steps.appendChild(step);
    return () => {
      const done = stationState(i).label === "הושלמה";
      step.classList.toggle("is-done", done);
      number.textContent = done ? "✓" : i + 1;
    };
  });

  const card = element("section", "", "station-card");
  const head = element("header");
  const title = element("div");
  title.append(element("h2", `${index + 1}. ${name}`), element("p", description));
  head.append(icon(paths), title, element("span", `תחנה ${index + 1} מתוך ${STATIONS.length}`, "chip"));

  const note = element("aside", "", "station-note");
  const avatar = element("img");
  avatar.src = "/static/assets/lumina-avatar.jpg";
  avatar.alt = "";
  const words = element("div");
  words.append(element("h3", "מילה מלומינה ✨"), element("p", word));
  note.append(avatar, words);
  card.append(head, note);

  const saved = element("p", "נשמר אוטומטית", "saved");
  saved.setAttribute("role", "status");
  questions.forEach((question, q) => {
    const row = element("label", "", "station-question");
    const field = element("textarea");
    field.rows = 2;
    field.maxLength = 1000;
    field.placeholder = hints[q];
    field.value = answersFor(index)[q] || "";
    field.addEventListener("input", () => {
      const answers = [...answersFor(index)];
      answers[q] = field.value;
      remember({ journey: { ...memory.journey, [index]: answers } });
      saved.textContent = "נשמר אוטומטית";
      marks[index]();
    });
    row.append(icon(QUESTION_ICONS[q]), element("span", question), field);
    card.appendChild(row);
  });

  const last = index === STATIONS.length - 1;
  const actions = element("div", "", "station-actions");
  const save = button("שמירת התשובות", "secondary", () => {
    remember({ journey: memory.journey || {} });
    saved.textContent = "התשובות נשמרו";
  });
  save.prepend(icon('<path d="M4 4h13l3 3v13H4zM8 4v5h8V4M8 20v-6h8v6"/>'));
  const hint = element("p", "", "station-hint");
  hint.append(icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.5"/>'),
    element("span", "אפשר לחזור בכל שלב ולערוך. התשובות נשמרות רק בדפדפן הזה."));
  actions.append(
    saved,
    save,
    button(last ? "לתובנות שלי ←" : "להמשיך לתחנה הבאה ←", "primary", () => (last ? show("insights") : go(index + 1))),
  );
  card.append(actions, hint);

  marks.forEach((mark) => mark());
  root.replaceChildren(steps, card);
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
