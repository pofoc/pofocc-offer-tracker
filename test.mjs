import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculate } from './tool.mjs';

const example = JSON.parse(readFileSync(new URL('./example.json', import.meta.url), 'utf8'));

test('date, exclusions and refund', () => {
  const report = calculate(example);
  assert.equal(report.countedRub, 4500);
  assert.equal(report.remainingRub, 500);
  assert.equal(report.rows[3].status, 'outside_period');
});
test('both endpoints included, no negative remainder', () => {
  const purchase = {amount:3000, returned:0, eligible:true};
  const purchases = [example.start, example.end].map(date => ({...purchase,date}));
  assert.equal(calculate({...example,purchases}).remainingRub,0);
});
test('invalid dates, eligibility and returns', () => {
  assert.throws(() => calculate({...example,start:'2026-02-29'}));
  for (const bad of [{eligible:'false'},{returned:5000}]) {
    assert.throws(() => calculate({...example,purchases:[{...example.purchases[0],...bad}]}));
  }
});
