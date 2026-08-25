export const PRIORITIES = [
  { value: "low", label: "Low", color: "#5B6272" },
  { value: "medium", label: "Medium", color: "#4FB8AC" },
  { value: "high", label: "High", color: "#D9A441" },
  { value: "critical", label: "Critical", color: "#E2626B" },
];

export const priorityMeta = (value) => PRIORITIES.find((p) => p.value === value) || PRIORITIES[1];
