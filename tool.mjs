// Money is stored as integer kopecks until the final output.
function kopecks(value) {
  if (typeof value !== 'number' || !/^\d+(?:\.\d{1,2})?$/.test(String(value)) || value > 10_000_000) {
    throw new RangeError();
  }
  return Math.round(value * 100);
}

function date(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s) ||
      new Date(s).toISOString().slice(0, 10) !== s) throw new RangeError();
  return s;
}

export function calculate({ start, end, threshold, purchases }) {
  const target = kopecks(threshold);
  if (!target || date(start) > date(end) || !Array.isArray(purchases) || purchases.length > 10000) throw new RangeError();
  let total = 0;
  const rows = purchases.map(({ date: d, amount, returned, eligible }, i) => {
    const paid = kopecks(amount), refund = kopecks(returned);
    if (refund > paid || typeof eligible !== 'boolean') throw new RangeError();
    const status = date(d) < start || d > end ? 'outside_period' : !eligible ? 'excluded' :
      paid === refund ? 'fully_returned' : 'counted';
    const net = status === 'counted' ? paid - refund : 0;
    total += net;
    return { row: i+1, status, countedRub: net / 100 };
  });
  return { countedRub: total / 100, remainingRub: Math.max(0, target-total) / 100, rows };
}

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const file = process.argv[2] || new URL('./example.json', import.meta.url);
    const input = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    const output = calculate(input);
    console.log(typeof output === 'string' ? output : JSON.stringify(output, null, 2));
  } catch {
    console.error('Проверьте путь к JSON и формат полей по example.json.');
    process.exitCode = 1;
  }
}
