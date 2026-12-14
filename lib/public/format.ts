const frDate = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const frDateShort = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatPublicDateFr(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return frDate.format(date);
}

export function formatPublicDateShortFr(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return frDateShort.format(date);
}
