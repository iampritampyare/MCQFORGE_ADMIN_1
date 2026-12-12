import Papa from "papaparse";

export const VALID_ANSWERS = ["A", "B", "C", "D"];

export const SAMPLE_CSV_CONTENT = `question,option1,option2,option3,option4,answer
What is the SI unit of electric current?,Volt,Ampere,Ohm,Watt,B
Which gas is most abundant in Earth's atmosphere?,Oxygen,Carbon Dioxide,Nitrogen,Hydrogen,C
`;

export function validateQuestionRow(q) {
  const issues = [];
  if (!q.question || !q.question.trim()) issues.push("Missing question text");
  if (!q.option1 || !q.option1.trim()) issues.push("Missing Option A");
  if (!q.option2 || !q.option2.trim()) issues.push("Missing Option B");
  if (!q.option3 || !q.option3.trim()) issues.push("Missing Option C");
  if (!q.option4 || !q.option4.trim()) issues.push("Missing Option D");
  if (!VALID_ANSWERS.includes((q.answer || "").trim().toUpperCase())) {
    issues.push("Answer must be A, B, C, or D");
  }
  return issues;
}

/**
 * Parses CSV text preserving the exact column mapping used in ADMIN/src/pages/UploadCsvForm.jsx:
 * Row 0 = header (skipped)
 * Col 0 = question, Col 1 = option1, Col 2 = option2, Col 3 = option3, Col 4 = option4, Col 5 = answer
 */
export function parseQuestionsCsv(text, { classId, subjectId, subsubjectId, chapterId }) {
  if (!text) return [];

  const parsed = Papa.parse(text, {
    header: false,
    skipEmptyLines: "greedy",
  });

  const rows = Array.isArray(parsed.data) ? parsed.data : [];
  if (rows.length <= 1) return [];

  // Skip header row (matches rows.shift() in UploadCsvForm.jsx)
  const dataRows = rows.slice(1);

  return dataRows
    .filter((cols) => Array.isArray(cols) && cols.some((cell) => String(cell ?? "").trim() !== ""))
    .map((cols) => {
      const rawAnswer = String(cols[5] ?? "").trim().toUpperCase();
      return {
        qnum: "",
        question: String(cols[0] ?? "").trim(),
        option1: String(cols[1] ?? "").trim(),
        option2: String(cols[2] ?? "").trim(),
        option3: String(cols[3] ?? "").trim(),
        option4: String(cols[4] ?? "").trim(),
        answer: rawAnswer,
        classid: classId,
        subjectid: subjectId,
        subsubjectid: subsubjectId,
        chapterid: chapterId,
        actve: "Y",
      };
    });
}
