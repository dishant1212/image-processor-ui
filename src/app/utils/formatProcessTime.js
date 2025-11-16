export function formatProcessTime(value, decimals = 2) {
  if (value == null) return '—'; // null or undefined

  // Normalize strings like "4022.62 ms" or "4022.62"
  let num;
  if (typeof value === 'string') {
    // match the first number in the string
    const m = value.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
    num = m ? parseFloat(m[0]) : NaN;
  } else {
    num = Number(value);
  }

  if (!Number.isFinite(num)) return '—';

  // Decide whether value is ms or already seconds.
  // If original string had 'ms' mark, treat as milliseconds.
  const isMs =
    (typeof value === 'string' && /\bms\b/i.test(value)) || num > 1000;
  const seconds = isMs ? num / 1000 : num;

  return `${seconds.toFixed(decimals)} sec`;
}
