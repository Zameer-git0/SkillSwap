export function formatTime(dateInput) {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
}
