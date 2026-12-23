export const ASSESSMENT_ITEMS = [
  { id: "past-story", skill: "Pasado narrativo", prompt: "Cuando llegué, ella ya ___ la puerta.", choices: ["cerró", "había cerrado", "cerraba"], answer: 1 },
  { id: "imperfect", skill: "Pasado narrativo", prompt: "De niño, siempre ___ al parque con mi abuelo.", choices: ["fui", "iba", "iré"], answer: 1 },
  { id: "subjunctive-desire", skill: "Subjuntivo", prompt: "Prefiero que ___ mañana.", choices: ["vienes", "vendrás", "vengas"], answer: 2 },
  { id: "subjunctive-doubt", skill: "Subjuntivo", prompt: "No creo que ___ tiempo.", choices: ["tengamos", "tenemos", "tendremos"], answer: 0 },
  { id: "por-para", skill: "Por y para", prompt: "Este regalo es ___ mi hermana.", choices: ["por", "para", "de"], answer: 1 },
  { id: "pronoun-a", skill: "Pronombres y preposiciones", prompt: "Ayer le dije ___ la dueña que llegaba el viernes.", choices: ["a", "de", "con"], answer: 0 },
  { id: "ser-estar", skill: "Ser y estar", prompt: "El mercado ___ cerca del centro.", choices: ["es", "está", "sea"], answer: 1 },
  { id: "mexican-natural", skill: "Español mexicano natural", prompt: "¿Cuál suena más natural en México para decir que algo funciona?", choices: ["¿Te late?", "¿Te aplica?", "¿Te obtiene?"], answer: 0 },
  { id: "short-production", skill: "Producción integrada", prompt: "Escribe una frase breve con «quiero que».", accepted: ["quiero que"] },
];

export function scoreAssessment(answers = {}) {
  const skillTotals = {};
  let correct = 0;
  for (const item of ASSESSMENT_ITEMS) {
    skillTotals[item.skill] = (skillTotals[item.skill] || 0) + 1;
    const answer = String(answers[item.id] ?? "").trim().toLocaleLowerCase();
    const isCorrect = item.choices ? Number(answer) === item.answer : item.accepted.some((phrase) => answer.includes(phrase));
    if (isCorrect) correct += 1;
  }
  const estimate = correct <= 4 ? "B1" : correct <= 7 ? "B1–B2" : "B2";
  const skillProfile = Object.fromEntries(Object.entries(skillTotals).map(([skill, total]) => {
    const earned = ASSESSMENT_ITEMS.filter((item) => item.skill === skill).filter((item) => {
      const answer = String(answers[item.id] ?? "").trim().toLocaleLowerCase();
      return item.choices ? Number(answer) === item.answer : item.accepted.some((phrase) => answer.includes(phrase));
    }).length;
    return [skill, { correct: earned, total, level: earned / total >= .67 ? "sólido" : earned ? "en desarrollo" : "por observar" }];
  }));
  return { estimate, correct, total: ASSESSMENT_ITEMS.length, skillProfile };
}
