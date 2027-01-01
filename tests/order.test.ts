import test from 'node:test';
import assert from 'node:assert/strict';
import { cakeMessage, dateProblem, firstDay, isoDate, isRush, reminderFile, whatsappLink } from '../src/lib/order.ts';
import { colours, colourWords, designFromHash, designToHash, drawCake, hindi, occasions, letterColour, luminance, shapes } from '../src/lib/cake.ts';

const order = { occasion: 'Birthday', date: '2027-02-14', shape: 'Heart', tiers: '', colour: 'Mint', name: ' Aarav ', size: '', idea: 'Rockets & stars', photo: 'No', handover: 'Pickup' };

test('message keeps every answer and fills the gaps', () => {
  const text = cakeMessage(order);
  assert.match(text, /Date: Sunday,? 14 February,? 2027/);
  assert.match(text, /Shape: Heart\nColour: Mint\nFlavour: Help me choose\nName or message: Aarav\nSize: Help me choose/);
  assert.match(cakeMessage({ ...order, flavour: 'Rasmalai' }), /Flavour: Rasmalai\n/);
  assert.doesNotMatch(cakeMessage({ ...order, idea: '', photo: '' }), /Idea|Photo/);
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
test('Hindi order is Hindi throughout', () => {
  const text = cakeMessage({ ...order, occasion: 'जन्मदिन', shape: 'दिल', colour: 'आसमानी', name: 'प्रिया', idea: '', photo: 'नहीं', handover: 'पिकअप' }, 'hi');
  assert.match(text, /नाम या संदेश: प्रिया/);
  assert.match(text, /फ़रवरी|फरवरी/);
  assert.doesNotMatch(text.replace('Dessert Delights', ''), /[a-z]/i);
  for (const choice of [...shapes, ...occasions, ...colours.map((c) => c.name)]) assert.ok(hindi[choice], choice);
});
test('reminder for an old date starts in the future', () => {
  const file = reminderFile('2015-06-20', 'x', 'https://x.test/', new Date(2026, 11, 27));
  assert.match(file, /DATE:20270606/);
});
test('design link survives a round trip and rejects nonsense', () => {
  const d = { name: 'प्रिया & Co', occasion: 'Annaprashan', shape: 'Heart', tiers: 3, colour: 'हल्का गुलाबी & white' };
  assert.deepEqual(designFromHash(designToHash(d)), d);
  assert.deepEqual(designFromHash('#gallery'), {});
  assert.deepEqual(designFromHash('#shape=<b>&tiers=99&occasion=x'), {});
  assert.deepEqual([colourWords('#F9B4BD', 'en'), colourWords('#f9b4bd', 'hi'), colourWords('#12ab9f', 'en'), colourWords('Sky blue', 'en')], ['Blush', 'हल्का गुलाबी', '', 'Sky blue']);
  assert.deepEqual(designFromHash(designToHash({ name: '', occasion: 'Birthday', shape: '', tiers: 0, colour: '' })), { occasion: 'Birthday' }, 'nothing chosen stays not chosen');
});
test('a cake can be asked for today until closing time, as a rush order', () => {
  assert.equal(firstDay(new Date(2026, 11, 30, 20, 59)), '2026-12-30'); assert.equal(firstDay(new Date(2026, 11, 31, 21, 0)), '2027-01-01');
  assert.equal(dateProblem('2026-12-30', '2026-12-30', []), ''); assert.match(dateProblem('2026-12-30', '2026-12-30', [], 'en', false, '2026-12-31'), /closed for today/);
  assert.deepEqual(['2026-12-30', '2026-12-31', '2027-01-01'].map((d) => [isRush(d, '2026-12-30', 'cake'), isRush(d, '2026-12-30', 'custom')]), [[true, true], [false, true], [false, false]]);
});
