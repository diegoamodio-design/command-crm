export type NumericInput =
  | number
  | string
  | { toNumber: () => number }
  | { toString: () => string }
  | null
  | undefined;

export function toNumber(value: NumericInput): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if ("toNumber" in value && typeof value.toNumber === "function") {
    const parsed = value.toNumber();
    return Number.isFinite(parsed) ? parsed : 0;
  }
  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : 0;
}

export function sumMoney(values: NumericInput[]): number {
  return values.reduce<number>((sum, value) => sum + toNumber(value), 0);
}

export function parseNonNegativeMoney(value: unknown, label: string, fallback = "0") {
  const raw = value === undefined || value === null || value === ""
    ? fallback
    : String(value).trim().replace(/,/g, "");

  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    return { error: `${label} must be a non-negative currency amount with up to 2 decimals` };
  }

  return { value: raw };
}
