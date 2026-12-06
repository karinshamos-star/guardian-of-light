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

function numberCard(title, value, number, extra = "") {
  const [word, meaning] = NUMBER_MEANING[number];
  const card = element("article", "", "panel number-card");
  card.append(element("h3", title), element("b", value, "number-card__value"), element("span", word, "chip"), element("p", meaning));
  if (extra) card.appendChild(element("small", extra));
  return card;
}

function numberSection(title, note, cards) {
  const section = element("section", "", "number-section");
  const grid = element("div", "", "number-grid");
  grid.append(...cards);
  section.append(element("h2", title), element("p", note), grid);
  return section;
}

function renderChart(chart) {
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
  $("#numberResult").replaceChildren(
    numberSection("המספרים שלך", "מתוך השם ותאריך הלידה.", [
      numberCard("שביל הגורל", shown(chart.destiny), chart.destiny.number),
      numberCard("יום הלידה", shown(chart.birth_day), chart.birth_day.number),
      numberCard("מספר השם", shown(chart.name), chart.name.number, `שם פרטי: ${shown(chart.first_name)}`),
      numberCard("מספר הכוח", `${chart.power}`, chart.power),
    ]),
    numberSection("עכשיו", `בגיל ${chart.age}, לפי התאריך של היום.`, [
      numberCard("השנה האישית", `${chart.year}`, chart.year),
      numberCard("החודש האישי", `${chart.month}`, chart.month),
      numberCard("היום האישי", `${chart.day}`, chart.day),
    ]),
    numberSection("ציר החיים", "ארבע תקופות. בכל אחת פסגה (מה שנפתח) ואתגר (מה שמתאמנים בו).", periods),
    element("p", "להשראה ולהתבוננות, לא תחזית ולא ייעוץ.", "note"),
  );
}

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
  $("#coupleResult").replaceChildren(table, element("p", "לחיצה על שורה פותחת אותה. להשראה ולשיחה, לא פסק דין על הקשר.", "note"));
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
