import test from 'node:test';
import assert from 'node:assert/strict';
import { cakeMessage, dateProblem, isoDate, reminderFile, whatsappLink } from '../src/lib/order.ts';
import { colours, drawCake, letterColour, luminance, shapes } from '../src/lib/cake.ts';

const order = { occasion: 'Birthday', date: '2027-02-14', shape: 'Heart', tiers: '', colour: 'Mint', name: ' Aarav ', size: '', idea: 'Rockets & stars', photo: 'No', handover: 'Pickup' };

test('message keeps every answer and fills the gaps', () => {
  const text = cakeMessage(order);
  assert.match(text, /Date: Sunday,? 14 February,? 2027/);
  assert.match(text, /Shape: Heart\nColour: Mint\nName or message: Aarav\nSize: Help me choose/);
});
test('WhatsApp link survives special characters', () => {
  const url = new URL(whatsappLink('916202207689', cakeMessage(order)));
  assert.equal(url.pathname, '/916202207689');
  assert.equal(url.searchParams.get('text'), cakeMessage(order));
});
test('dates: missing, past, full and fine', () => {
  assert.match(dateProblem('', '2027-01-01', []), /Choose/);
  assert.match(dateProblem('2026-12-31', '2027-01-01', []), /passed/);
  assert.match(dateProblem('2027-01-05', '2027-01-01', ['2027-01-05']), /fully booked/);
  assert.equal(dateProblem('2027-01-01', '2027-01-01', []), '');
  assert.equal(isoDate(new Date(2027, 0, 5, 1)), '2027-01-05');
});
test('reminder repeats yearly, two weeks early', () => {
  const file = reminderFile('2027-02-14', 'Cake, for Aarav', 'https://x.test/', new Date(0));
  assert.match(file, /DTSTART;VALUE=DATE:20280131\r\nRRULE:FREQ=YEARLY\r\nSUMMARY:Cake\\, for Aarav/);
});
test('cake drawing escapes names and handles every shape', () => {
  for (const shape of [...shapes, 'Another shape']) for (const tiers of [1, 2, 3]) {
    const svg = drawCake({ name: '<img onerror=x>', occasion: 'Other', shape, tiers, colour: '"><script>' });
    assert.ok(!svg.includes('<img') && !svg.includes('<script') && !svg.includes('NaN'));
  }
});
test('lettering is readable on every cake colour', () => {
  for (const { hex, name } of colours) {
    const [a, b] = [luminance(hex), luminance(letterColour(hex))].sort((x, y) => x - y) as [number, number];
    assert.ok((b + 0.05) / (a + 0.05) >= 3, name);
  }
});
