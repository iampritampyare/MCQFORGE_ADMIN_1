export const CLASS_OPTIONS = [
  { id: "01", label: "10th", fullName: "Class 10th" },
  { id: "02", label: "9th", fullName: "Class 9th" },
  { id: "03", label: "8th", fullName: "Class 8th" },
];

export const CLASS_MAP = {
  "01": "10th",
  "02": "9th",
  "03": "8th",
};

export function getClassLabel(classId) {
  return CLASS_MAP[classId] || classId || "Unknown";
}
