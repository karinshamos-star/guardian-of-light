"use strict";
// "המספרים שלי". The name and birth date are sent once for the calculation and are not stored anywhere.
// DRAFT wording, waiting for approval.
const NUMBER_MEANING = {
  1: ["התחלה", "יש בך רצון ליזום ולעשות בדרך שלך. כדאי לשים לב מתי העצמאות הופכת להיות לבד."],
  2: ["הקשבה", "את קולטת את האחרים בעדינות. שימי לב שגם הקול שלך נשמע."],
  3: ["ביטוי", "משהו בך רוצה להיאמר וליצור. אפשר לתת לו מקום גם לפני שהוא מושלם."],
  4: ["יציבות", "את יודעת לבנות צעד אחר צעד. שאלי מתי הסדר תומך בך ומתי הוא סוגר."],
  5: ["תנועה", "שינוי וסקרנות מעירים אותך. כדאי לבחור מה נשאר יציב בזמן שאת זזה."],
  6: ["אהבה", "אכפת לך, ואת מטפחת. שימי לב שגם את נמצאת ברשימה."],
  7: ["עומק", "את צריכה שקט כדי להבין. אפשר להתכנס בלי להתרחק."],
  8: ["מימוש", "יש בך כוח להוביל ולהשיג. שאלי מה הצלחה אומרת בשבילך."],
  9: ["השלמה", "יש בך חמלה וראייה רחבה. לפעמים הצעד הוא לשחרר."],
};
// Challenge numbers: what a period may ask you to practise.
const CHALLENGE_MEANING = {
  0: "אין נושא אחד בולט. הבחירה במה לעבוד נשארת אצלך.",
  1: "לעמוד על דעתך בלי להילחם.",
  2: "להרגיש בלי להיעלם בתוך האחרים.",
  3: "לבטא את עצמך בלי לפזר את הכוח.",
  4: "להתמיד בלי להתקשח.",
  5: "להשתנות בלי לברוח.",
  6: "לתת בלי לשאת באחריות על הכול.",
  7: "לבטוח, ולא רק לנתח.",
  8: "להחזיק כוח וכסף בלי שהם יחזיקו בך.",
};

const shown = ({ compound, number }) => (compound === number ? `${number}` : `${compound}/${number}`);

const ICONS = {
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-8 15-8 16 0"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  edit: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  lotus: '<path d="M12 5c3 3 3 8 0 12-3-4-3-9 0-12zM12 17c-5 0-8-3-9-8 4 0 8 3 9 8zM12 17c5 0 8-3 9-8-4 0-8 3-9 8z"/>',
  power: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  sprout: '<path d="M12 21v-9M12 12C12 8 9 6 4 6c0 4 3 6 8 6zM12 12c0-4 3-6 8-6 0 4-3 6-8 6z"/>',
  moon: '<path d="M20 15A9 9 0 1 1 10 3a7 7 0 0 0 10 12z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
};
// What each core number is, in a line. DRAFT wording, waiting for approval.
const CORE_ABOUT = {
  destiny: "הכיוון שחוזר ומופיע לאורך החיים.",
  birth_day: "הצד שבא לידי ביטוי בחיי היומיום.",
  name: "האופן שבו את מופיעה בעולם.",
  power: "מה שמחבר בין השם לשביל הגורל.",
};
// A phrase for each number when it is a period of time. DRAFT wording.
const TIME_MEANING = {
  1: "זמן של התחלות ויוזמה.", 2: "זמן של הקשבה ושיתוף.", 3: "זמן לביטוי, יצירה ושמחה.",
  4: "זמן לבנות ולסדר.", 5: "זמן של תנועה ושינוי.", 6: "זמן של בית, קרבה ואחריות.",
  7: "זמן של שקט, עומק ולמידה.", 8: "זמן של כוח, מימוש ותוצאות.", 9: "זמן של סיכום, שחרור והשלמה.",
};

function iconTitle(paths, text, tag = "h3") {
  const head = element(tag, "", "icon-title");
  head.append(element("span", text), icon(paths));
  return head;
}

function coreCard(title, iconPaths, value, number, about) {
  const [word, meaning] = NUMBER_MEANING[number];
  const card = element("article", "", "panel number-card sprig");
  const more = element("details", "", "number-card__more");
  more.append(element("summary", `${word}: מה זה אומר עליי`), element("p", meaning));
  card.append(iconTitle(iconPaths, title), element("b", value, "number-card__value"), element("hr"), element("p", about), more);
  return card;
}

function timeCard(title, iconPaths, number) {
  const card = element("article", "", "panel number-card sprig");
  card.append(iconTitle(iconPaths, title), element("b", `${number}`, "number-card__value"), element("hr"), element("p", TIME_MEANING[number]));
  return card;
}

function periodsSection(chart) {
  const periods = chart.periods.map((period) => {
    const range = period.to_age === null ? `מגיל ${period.from_age}` : `גילאי ${period.from_age} עד ${period.to_age}`;
    const card = element("article", "", period.current ? "panel period is-current" : "panel period");
    const [word, meaning] = NUMBER_MEANING[period.pinnacle.number];
    card.append(
      element("h3", range),
      element("span", period.current ? "את כאן" : word, "chip"),
      element("p", `פסגה ${shown(period.pinnacle)}: ${meaning}`),
      element("p", `אתגר ${period.challenge}: ${CHALLENGE_MEANING[period.challenge]}`),
    );
    return card;
  });
  const section = element("section", "", "number-section");
  const grid = element("div", "", "number-grid");
  grid.append(...periods);
  section.append(element("h2", "ציר החיים"), element("p", "ארבע תקופות. בכל אחת פסגה (מה שנפתח) ואתגר (מה שמתאמנים בו)."), grid);
  return section;
}

function renderChart(chart) {
  const [word, meaning] = NUMBER_MEANING[chart.destiny.number];
  const hero = element("section", "", "destiny-hero sprig");
  const circle = element("b", `${chart.destiny.number}`, "destiny-hero__circle");
  const text = element("div");
  const title = element("h2", "", "destiny-hero__title");
  title.append(element("span", "שביל הגורל ✦"), element("span", shown(chart.destiny), "chip"));
  text.append(title, element("p", `${CORE_ABOUT.destiny} ${word}: ${meaning}`));
  hero.append(circle, text);

  const core = element("div", "", "core-grid");
  core.append(
    coreCard("יום הלידה", ICONS.calendar, shown(chart.birth_day), chart.birth_day.number, CORE_ABOUT.birth_day),
    coreCard("מספר השם", ICONS.lotus, shown(chart.name), chart.name.number, CORE_ABOUT.name),
    coreCard("מספר הכוח", ICONS.power, `${chart.power}`, chart.power, CORE_ABOUT.power),
  );

  const now = element("section", "", "number-section now");
  const divider = element("h2", "", "divider");
  divider.append(element("span", "עכשיו ✦"));
  const cycle = element("div", "", "core-grid");
  cycle.append(
    timeCard("השנה האישית", ICONS.sprout, chart.year),
    timeCard("החודש האישי", ICONS.moon, chart.month),
    timeCard("היום האישי", ICONS.sun, chart.day),
  );
  now.append(divider, element("p", `המחזור האישי שלך בגיל ${chart.age}, לפי התאריך של היום.`), cycle);

  $("#numberResult").replaceChildren(hero, core, now, periodsSection(chart),
    element("p", "להשראה ולהתבוננות, לא תחזית ולא ייעוץ.", "note"), closeRow(closePerson));
}

function closeRow(action) {
  const row = element("div", "", "close-row");
  const button = element("button", "סגירת המקטע", "secondary close-section");
  button.type = "button";
  button.addEventListener("click", action);
  row.appendChild(button);
  return row;
}

function closePerson() {
  $("#numberResult").replaceChildren();
  $("#personBar").hidden = true;
  $("#numberForm").reset();
  $("#numberStatus").textContent = "";
  $("#numberForm").hidden = false;
  $("#numerologyPage").scrollTo?.({ top: 0, behavior: "smooth" });
}

function closeCouple() {
  $("#coupleResult").replaceChildren();
  $("#coupleForm").reset();
  $("#coupleStatus").textContent = "";
  $("#coupleForm").scrollIntoView({ block: "center", behavior: "smooth" });
}

function showPerson(name, date) {
  $("#barName").replaceChildren(icon(ICONS.person), element("span", name));
  $("#barDate").replaceChildren(icon(ICONS.calendar),
    element("span", new Intl.DateTimeFormat("he-IL", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(date)).replaceAll("/", ".")));
  const edit = $("#editDetails");
  edit.replaceChildren(element("span", "עריכת פרטים"), icon(ICONS.edit));
  $("#personBar").hidden = false;
  $("#numberForm").hidden = true;
}

$("#editDetails").addEventListener("click", () => {
  $("#numberForm").hidden = false;
  $("#personBar").hidden = true;
  $("#firstName").focus();
});

$("#numberForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = $("#numberStatus");
  status.textContent = "";
  try {
    const response = await fetch("/v1/numerology", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: $("#firstName").value.trim(),
        last_name: $("#lastName").value.trim(),
        birth_date: $("#birthDate").value,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "כדאי לבדוק את הפרטים.");
    renderChart(data);
    showPerson(`${$("#firstName").value.trim()} ${$("#lastName").value.trim()}`.trim(), $("#birthDate").value);
  } catch (e) {
    $("#numberResult").replaceChildren();
    status.textContent = e.message;
  }
});

// Couple view. DRAFT wording, waiting for approval. It offers things to talk about, never a verdict.
const COUPLE_ROW = {
  first_name: ["שם פרטי", "איך כל אחד פוגש את העולם ביומיום."],
  birth_day: ["יום לידה", "נטיות טבעיות שמביאים לקשר."],
  destiny: ["שביל גורל", "הכיוון שכל אחד הולך אליו."],
  vowels: ["אהו\"י", "מה שמניע מבפנים, גם כשלא אומרים אותו."],
  consonants: ["עיצורים", "מה שרואים כלפי חוץ."],
  full_name: ["שם מלא", "הביטוי השלם של כל אחד."],
  year: ["שנה אישית", "הנושא שמעסיק כל אחד בתקופה הזו."],
};
const TOGETHER_MEANING = {
  1: ["כאן יש אנרגיה של התחלה ויוזמה.", "מי מוביל כרגע, והאם יש מקום לשניכם?"],
  2: ["כאן יש מקום להקשבה ולשותפות.", "מתי הרגשתם לאחרונה שבאמת שמעו אתכם?"],
  3: ["כאן יש שיחה, יצירה ושמחה.", "מה כיף לכם לעשות יחד, ומתי זה קרה בפעם האחרונה?"],
  4: ["כאן יש הזמנה לבנות בסיס.", "מה נותן לכם יציבות, ומה מרגיש נוקשה?"],
  5: ["כאן יש תנועה ושינוי.", "כמה חופש כל אחד צריך כדי להרגיש קרוב?"],
  6: ["כאן יש חום, בית ואחריות.", "איך כל אחד מקבל אהבה בצורה הכי טובה?"],
  7: ["כאן יש עומק ושקט.", "על מה עוד לא דיברתם עד הסוף?"],
  8: ["כאן יש כוח ומימוש.", "איך אתם מחליטים יחד על כסף, זמן ושליטה?"],
  9: ["כאן יש חמלה וסגירת מעגלים.", "מה אפשר כבר לשחרר ביניכם?"],
};

function renderCouple(rows, names) {
  const head = element("div", "", "couple-row couple-head");
  head.append(element("span", "נתון"), element("span", names[0]), element("span", names[1]), element("span", "יחד"));
  const table = element("div", "", "panel couple-table");
  table.appendChild(head);
  rows.forEach((row) => {
    const [title, about] = COUPLE_ROW[row.key];
    const [together, question] = TOGETHER_MEANING[row.together.number];
    const item = element("details");
    const summary = element("summary", "", "couple-row");
    summary.append(element("b", title), element("span", `${row.first}`), element("span", `${row.second}`), element("strong", shown(row.together)));
    item.append(summary, element("p", `${about} ${together}`), element("p", `שאלה לשיחה: ${question}`));
    table.appendChild(item);
  });
  $("#coupleResult").replaceChildren(table, element("p", "לחיצה על שורה פותחת אותה. להשראה ולשיחה, לא פסק דין על הקשר.", "note"), closeRow(closeCouple));
}

$("#coupleForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const people = [...event.target.querySelectorAll("fieldset")].map((set) =>
    Object.fromEntries([...set.querySelectorAll("input")].map((input) => [input.name, input.value.trim()])));
  const status = $("#coupleStatus");
  status.textContent = "";
  try {
    const response = await fetch("/v1/numerology/couple", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ first: people[0], second: people[1] }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "כדאי לבדוק את הפרטים.");
    renderCouple(data.rows, people.map((person) => person.first_name));
  } catch (e) {
    $("#coupleResult").replaceChildren();
    status.textContent = e.message;
  }
});
