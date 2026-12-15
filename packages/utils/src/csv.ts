const FORMULA_PREFIXES = ['=', '+', '-', '@', '\t', '\r'];

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = FORMULA_PREFIXES.some((prefix) => raw.startsWith(prefix)) ? `'${raw}` : raw;
  if (safe.includes('"') || safe.includes(',') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function toCsv<T extends Record<string, unknown>>(
  rows: readonly T[],
  columns?: readonly (keyof T)[],
): string {
  if (rows.length === 0) {
    return columns ? columns.map((c) => escapeCsvCell(String(c))).join(',') : '';
  }
  const keys = columns ?? (Object.keys(rows[0]!) as (keyof T)[]);
  const header = keys.map((k) => escapeCsvCell(String(k))).join(',');
  const lines = rows.map((row) => keys.map((k) => escapeCsvCell(row[k])).join(','));
  return [header, ...lines].join('\n');
}
