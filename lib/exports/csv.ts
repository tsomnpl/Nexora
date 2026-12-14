function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  // Protection contre l'injection de formules tableur (=, +, -, @)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r;]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvDocument(
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][],
): string {
  const bom = "\uFEFF";
  const headerLine = headers.map(escapeCsvCell).join(";");
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(";"));
  return bom + [headerLine, ...dataLines].join("\r\n");
}
