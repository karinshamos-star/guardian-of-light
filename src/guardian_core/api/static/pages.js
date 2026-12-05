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
      marks[index]();
    });
    row.append(icon(QUESTION_ICONS[q]), element("span", question), field);
    card.appendChild(row);
  });

  const last = index === STATIONS.length - 1;
  const actions = element("div", "", "station-actions");
  const hint = element("p", "", "station-hint");
  hint.append(icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.5"/>'),
    element("span", "אפשר לחזור בכל שלב ולערוך. התשובות נשמרות רק בדפדפן הזה."));
  actions.append(
    saved,
    button(last ? "לתובנות שלי ←" : "להמשיך לתחנה הבאה ←", "primary", () => (last ? show("insights") : go(index + 1))),
  );
  card.append(actions, hint);

  marks.forEach((mark) => mark());
  root.replaceChildren(steps, card);
}

// Where an insight came from. Only sources that can really produce one are listed.
const SOURCES = {
  tarot: ["טארוט", '<rect x="8" y="4" width="11" height="16" rx="2"/><path d="M8 7L4 8l3 12 4-1"/>', "url('/static/assets/home-night.jpg') 27% center / cover"],
  numerology: ["נומרולוגיה", '<path d="M12 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm0 0a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"/>', "url('/static/assets/home-gate.jpg') center 42% / cover"],
};
const sourceOf = (insight) => insight.source || ((insight.cards || "").includes(" · ") ? "numerology" : "tarot");
const view = { search: "", source: "all", newest: true, list: false };

function select(label, options, value, onChange) {
  const wrap = element("label", label, "tool-pill");
  const field = element("select");
  options.forEach(([id, text]) => field.append(new Option(text, id)));
  field.value = value;
  field.addEventListener("change", () => onChange(field.value));
  wrap.appendChild(field);
  return wrap;
}

function insightCard(insight, redraw) {
  const [sourceName, sourceIcon, art] = SOURCES[sourceOf(insight)];
  const card = element("article", "", "insight-card");
  const picture = element("div", "", "insight-card__art");
  picture.style.background = art;
  const star = button(insight.star ? "★" : "☆", "insight-card__star", () => {
    insight.star = !insight.star;
    remember({ insights: memory.insights });
    star.textContent = insight.star ? "★" : "☆";
    star.setAttribute("aria-pressed", String(insight.star));
  });
  star.setAttribute("aria-label", "לסמן כמועדפת");
  star.setAttribute("aria-pressed", String(Boolean(insight.star)));
  const badge = element("span", "", "insight-card__source");
  badge.append(icon(sourceIcon), element("b", sourceName));
  picture.append(star, badge);

  const body = element("div", "", "insight-card__body");
  body.append(element("h2", insight.question || insight.cards || "תובנה"), element("p", `"${insight.reflection || ""}"`, "insight-card__quote"));

  const more = element("details", "", "insight-card__more");
  more.appendChild(element("summary", "•••"));
  more.firstChild.setAttribute("aria-label", "עוד על התובנה");
  if (insight.cards) more.appendChild(element("p", `בקריאה: ${insight.cards}`));
  if (insight.action) more.appendChild(element("p", `צעד קטן: ${insight.action}`));
  const remove = button("למחוק", "link", () => {
    if (remove.textContent === "למחוק") {
      remove.textContent = "ללחוץ שוב לאישור";
      return;
    }
    const rest = memory.insights.filter((other) => other !== insight);
    remember({ insights: rest, insight: rest[0]?.reflection || null });
    redraw();
  });
  more.appendChild(remove);

  const date = element("span", insight.date
    ? new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" }).format(new Date(insight.date))
    : "", "insight-card__date");
  const foot = element("footer");
  foot.append(date, more);
  body.appendChild(foot);
  card.append(picture, body);
  return card;
}

function renderInsights() {
  const root = $("#insightList");

  const banner = element("section", "", "insight-banner");
  const words = element("div");
  words.append(
    element("h2", "תובנות חדשות מחכות לך ✨"),
    element("p", "שיחה עם לומינה או קריאה בקלפים יכולות לפתוח זווית חדשה והבנה עמוקה יותר."),
    button("לשיחה עם לומינה", "primary", () => show("chat")),
  );
  banner.appendChild(words);

  const tools = element("div", "", "insight-tools");
  const search = element("input", "", "tool-pill insight-search");
  search.type = "search";
  search.placeholder = "חיפוש בתובנות שלי...";
  search.setAttribute("aria-label", search.placeholder);
  search.value = view.search;
  const count = element("p", "", "insight-count");
  count.setAttribute("role", "status");
  const grid = element("div", "", "insight-grid");

  const draw = () => {
    const all = memory.insights || [];
    const text = view.search.trim();
    const shownNow = all.filter((i) => (view.source === "all" || (view.source === "star" ? i.star : sourceOf(i) === view.source))
      && (!text || [i.question, i.reflection, i.action, i.cards].join(" ").includes(text)));
    if (!view.newest) shownNow.reverse();
    count.textContent = all.length === 1 ? "תובנה אחת נשמרה" : `${all.length} תובנות נשמרו`;
    grid.classList.toggle("is-list", view.list);
    grid.replaceChildren(...shownNow.map((insight) => insightCard(insight, draw)));
    if (!shownNow.length) {
      grid.appendChild(element("p", all.length
        ? "לא נמצאו תובנות שמתאימות לחיפוש."
        : "עוד אין כאן תובנות. אחרי כל קריאה תישמר כאן שאלה לקחת איתך.", "insight-empty"));
    }
  };

  search.addEventListener("input", () => { view.search = search.value; draw(); });
  const toggle = element("div", "", "view-toggle");
  const modes = [[false, "תצוגת כרטיסים", '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'],
    [true, "תצוגת רשימה", '<path d="M8 6h12M8 12h12M8 18h12M4 6h.5M4 12h.5M4 18h.5"/>']];
  const buttons = modes.map(([list, label, paths]) => {
    const el = button("", "", () => {
      view.list = list;
      buttons.forEach((other, i) => other.setAttribute("aria-pressed", String(modes[i][0] === list)));
      draw();
    });
    el.setAttribute("aria-label", label);
    el.setAttribute("aria-pressed", String(view.list === list));
    el.appendChild(icon(paths));
    return el;
  });
  toggle.append(...buttons);
  tools.append(
    toggle,
    select("מיון:", [["new", "חדש ביותר"], ["old", "ישן ביותר"]], view.newest ? "new" : "old", (v) => { view.newest = v === "new"; draw(); }),
    select("סינון:", [["all", "הכל"], ...Object.entries(SOURCES).map(([id, [name]]) => [id, name]), ["star", "מועדפות"]], view.source, (v) => { view.source = v; draw(); }),
    search,
  );

  draw();
  root.replaceChildren(banner, tools, count, grid);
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
    source: sections.some((section) => section.position === "שביל הגורל") ? "numerology" : "tarot",
  };
  const repeated = insights[0] && insights[0].question === entry.question && insights[0].cards === entry.cards;
  remember({ insight: entry.reflection, insights: repeated ? insights : [entry, ...insights].slice(0, 50) });
}
