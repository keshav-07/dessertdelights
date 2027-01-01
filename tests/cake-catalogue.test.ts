import test from 'node:test';
import assert from 'node:assert/strict';
import { readWords, wordsOf } from '../src/data/cake-about.ts';
import { cakeCatalogue, cakeFlavours, cartOrder, cupcakeBoxes, priced } from '../src/data/cake-catalogue.ts';
import { products } from '../src/data/products.ts';

test('confirmed cake catalogue has all 13 flavours and exact supplied prices', () => {
  assert.deepEqual(cakeCatalogue.map((cake) => cake.name), [
    'Vanilla', 'Pineapple', 'Butterscotch', 'Blueberry', 'Mango',
    'Chocolate mousse', 'Mocha coffee', 'Chocolate fudge', 'Chocolate truffle',
    'Rasmalai', 'Black forest', 'White forest', 'Red velvet',
  ]);
  assert.deepEqual(cakeCatalogue.map((cake) => cake.prices.map((price) => price.rupees)), [
    [400, 800, 1150], [450, 900, 1300], [450, 900, 1300], [500, 1000, 1450],
    [450, 900, 1300], [550, 1100, 1600], [550, 1100, 1600], [650, 1300, 1900],
    [800, 1600, 2350], [650, 1300, 1900], [550, 1100, 1600], [600, 1200, 1750],
    [700, 1400, 2050],
  ]);
  for (const cake of cakeCatalogue) {
    assert.deepEqual(cake.prices.map((price) => price.size), ['1 Pound', '2 Pounds', '3 Pounds']);
    assert.ok(cake.prices.every((price) => Number.isInteger(price.rupees) && price.rupees > 0));
  }
});

test('every flavour has the Bento price on the owner list', () => {
  assert.equal(cakeFlavours.length, 13);
  assert.deepEqual(cakeCatalogue.map((cake) => cake.bento), [300, 300, 300, 320, 300, 350, 350, 380, 380, 400, 350, 350, 400]);
  assert.deepEqual(cakeFlavours.map((flavour) => flavour.name), cakeCatalogue.map((cake) => cake.name));
  assert.equal(products.length, 0, 'existing category product model remains unchanged');
});

test('a cart order is added up from our own prices, never from the amounts sent with it', () => {
  const bill = (lines: string) => { const { cakes, total } = cartOrder(lines)!; return { cakes, total }; };
  assert.deepEqual(bill('• Rasmalai — 2 Pounds × 2 = ₹1\n• वनीला — 1 पाउंड × 1 = ₹400'), { cakes: 'Rasmalai, 2 Pounds × 2 + वनीला, 1 पाउंड', total: 3000 });
  assert.deepEqual(bill('• Bento Rasmalai — 250-300 g × 2 = ₹1\n• बेंटो वनीला — ½ पाउंड × 1 = ₹1'), { cakes: 'Bento Rasmalai, 250-300 g × 2 + बेंटो वनीला, ½ पाउंड', total: 1100 });
  assert.equal(cartOrder('• Bento Rasmalai — 2 Pounds × 1 = ₹5'), null);
  assert.equal(cartOrder('• Unknown — 2 Pounds × 1 = ₹5'), null); assert.equal(cartOrder('Two boxes of cookies'), null); assert.equal(cartOrder(undefined), null);
});

test('cupcakes are sold by the box of 6, at the owner prices or her new ones', () => {
  assert.deepEqual(cupcakeBoxes.map((c) => c.rupees), [300, 350, 400]);
  const line = '• Assorted vanilla cupcakes — Box of 6 × 2 = ₹600\n• चॉकलेट ट्रफ़ल कपकेक — 6 का बॉक्स × 1 = ₹400';
  const got = cartOrder(line)!; assert.equal(got.total, 1000); assert.ok(got.same);
  assert.deepEqual(got.items, [{ flavour: 'Vanilla', pounds: 0, count: 2, cupcakes: 'Assorted vanilla cupcakes' }, { flavour: 'Chocolate truffle', pounds: 0, count: 1, cupcakes: 'Chocolate truffle cupcakes' }]);
  assert.equal(cartOrder(line, priced({ 'Assorted vanilla cupcakes': [320] }))!.total, 1040);
  assert.equal(cartOrder('• Assorted vanilla cupcakes — 1 Pound × 1 = ₹300'), null);
});

test('orders placed before a flavour was renamed still match', () => {
  assert.deepEqual(cartOrder('• Whipped ganache — 1 Pound × 1 = ₹650')?.items, [{ flavour: 'Chocolate fudge', pounds: 1, count: 1 }]);
  assert.equal(cartOrder('• बेंटो व्हिप्ड गनाश — ½ पाउंड × 1 = ₹380')?.total, 380);
});

test('Hindi orders saved with the older spelling still match', () => {
  for (const name of ['ब्लैक फॉरेस्ट', 'ब्लैक फ़ॉरेस्ट']) assert.equal(cartOrder(`• ${name} — 1 पाउंड × 2 = ₹1,100`)?.total, 1100);
  assert.ok(cartOrder('• बेंटो चॉकलेट ट्रफल — ½ पाउंड × 1 = ₹380'));
});

test('every cake says what it is made of, in both languages, and the owner can rewrite it', () => {
  for (const { name } of cakeCatalogue) { const w = wordsOf(name); assert.ok(w.line && w.lineHi && w.line.length <= 80 && w.lineHi.length <= 80, name); assert.ok(w.about.length <= 200 && w.aboutHi.length <= 220 && w.aboutHi, name); }
  const own = { Mango: { line: 'Mango and cream', about: 'New', lineHi: '', aboutHi: '' } };
  assert.deepEqual(readWords(wordsOf('Mango', own), true), { line: 'Mango and cream', about: 'New' }); assert.match(readWords(wordsOf('Vanilla', own), true).line, /वनीला/);
});
