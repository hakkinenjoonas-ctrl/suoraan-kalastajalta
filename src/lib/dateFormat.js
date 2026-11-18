/**
 * Formats calendar dates for Finnish readers without changing the stored value.
 * Date-only values are handled as strings so UTC conversion can never shift the
 * displayed calendar day on a phone in a different time zone.
 */
export function formatFinnishDate(value, fallback = "") {
  const normalized = String(value || "").trim();
  if (!normalized) return fallback;

  const dateMatch = normalized.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/);
  if (dateMatch) return `${dateMatch[3]}.${dateMatch[2]}.${dateMatch[1]}`;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return normalized;
  return parsed.toLocaleDateString("fi-FI", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatFinnishDateList(values) {
  return (Array.isArray(values) ? values : [])
    .map((value) => formatFinnishDate(value))
    .filter(Boolean)
    .join(", ");
}
