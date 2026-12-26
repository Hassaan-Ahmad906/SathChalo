const assert = require('node:assert/strict');
const { test } = require('node:test');
const ts = require('typescript'), fs = require('node:fs');
const api = {};
new Function('exports', ts.transpileModule(fs.readFileSync('src/components/calendarDates.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(api);
test('calendar parsing respects actual Gregorian leap years and rejects impossible manual dates', () => {
  for (const value of ['2027-02-29', '1900-02-29', '2026-04-31', '2026-00-10', '2026-01-00', '2101-01-01', '26/12/2026', '2026-1-1']) assert.equal(api.parseCalendarDate(value), null);
  assert.deepEqual(api.parseCalendarDate('2000-02-29'), { year: 2000, month: 2, day: 29 });
  assert.deepEqual(api.parseCalendarDate('29/02/2028', 'display'), { year: 2028, month: 2, day: 29 });
  assert.equal(api.parseCalendarDate('31/02/2028', 'display'), null);
});
test('selected civil days preserve existing display and server ISO formats without timezone shifts', () => {
  const date = { year: 2028, month: 2, day: 29 };
  assert.equal(api.calendarValue(date, 'display'), '29/02/2028');
  assert.equal(api.calendarValue(date, 'iso'), '2028-02-29');
  assert.equal(api.calendarLabel(date), 'Tuesday, 29 February 2028');
});
test('today follows Pakistan midnight across month and year boundaries, independent of PC timezone', () => {
  assert.equal(api.pakistanCalendarISO(Date.parse('2026-12-31T18:59:59Z')), '2026-12-31');
  assert.equal(api.pakistanCalendarISO(Date.parse('2026-12-31T19:00:00Z')), '2027-01-01');
  assert.equal(api.pakistanCalendarISO(Date.parse('2028-02-28T19:00:00Z')), '2028-02-29');
});
test('Monday-first calendar keeps six stable weeks and the correct leap-month day count', () => {
  const december = api.monthDays(2026, 12), leap = api.monthDays(2028, 2), normal = api.monthDays(2027, 2);
  assert.equal(december.length, 42); assert.equal(december[0], null); assert.deepEqual(december[1], { year: 2026, month: 12, day: 1 });
  assert.equal(december.filter(Boolean).length, 31); assert.equal(leap.filter(Boolean).length, 29); assert.equal(normal.filter(Boolean).length, 28);
  assert.equal(leap.filter(Boolean).at(-1).day, 29);
});
test('day and month bounds are inclusive and exclude past/out-of-window selections', () => {
  const min = '2026-12-26', max = '2027-03-25';
  assert.equal(api.dateWithinBounds({ year: 2026, month: 12, day: 26 }, min, max), true);
  assert.equal(api.dateWithinBounds({ year: 2027, month: 3, day: 25 }, min, max), true);
  assert.equal(api.dateWithinBounds({ year: 2026, month: 12, day: 25 }, min, max), false);
  assert.equal(api.dateWithinBounds({ year: 2027, month: 3, day: 26 }, min, max), false);
  assert.equal(api.monthWithinBounds(2026, 11, min, max), false); assert.equal(api.monthWithinBounds(2027, 4, min, max), false);
  assert.equal(api.monthWithinBounds(2026, 12, min, max), true); assert.equal(api.monthWithinBounds(2027, 3, min, max), true);
});
