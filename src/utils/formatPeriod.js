// Formats an entry's months in the page language. The start year is not repeated: the entry shows it
// large beside the text. ("2025-01", "2025-04") -> "January – April"; an end in another year keeps it.
// end: null for a single month, "present" for something still ongoing.
const formatMonth = (date, language, withYear) => {
  const [year, month] = date.split("-").map(Number);
  const monthName = new Intl.DateTimeFormat(language, { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1)),
  );
  return withYear ? `${monthName} ${year}` : monthName;
};

export const formatPeriod = (start, end, language, presentLabel) => {
  const from = formatMonth(start, language, false);
  if (!end) return from;
  const otherYear = end.slice(0, 4) !== start.slice(0, 4);
  return `${from} – ${end === "present" ? presentLabel : formatMonth(end, language, otherYear)}`;
};
