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
