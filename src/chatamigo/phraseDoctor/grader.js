import { gradeListedPhrase } from "../../wordOrder.js";

export const PHRASE_GRADES = {
  WRONG: "wrong",
  LESS_NATURAL: "correct-but-less-natural",
  NATURAL: "natural",
};

export function gradePhraseDoctorAnswer(answer, item) {
  const graded = gradeListedPhrase(answer, item);
  if (graded.status === "wrong" || graded.status === "empty") return { grade: PHRASE_GRADES.WRONG, raw: graded };
  if (graded.status === "equivalent") return { grade: PHRASE_GRADES.LESS_NATURAL, match: graded.match, raw: graded };
  return { grade: PHRASE_GRADES.NATURAL, match: graded.match, raw: graded };
}
