import test from 'node:test';
import assert from 'node:assert/strict';
import { cakeCatalogue, cakeFlavours, bentoPrice, cartOrder } from '../src/data/cake-catalogue.ts';
import { products } from '../src/data/products.ts';

test('confirmed cake catalogue has all 13 flavours and exact supplied prices', () => {
  assert.deepEqual(cakeCatalogue.map((cake) => cake.name), [
    'Vanilla', 'Pineapple', 'Butterscotch', 'Blueberry', 'Mango',
    'Chocolate mousse', 'Mocha coffee', 'Whipped ganache', 'Chocolate truffle',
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

test('Bento enquiries reuse flavour names without introducing unconfirmed prices', () => {
  assert.equal(cakeFlavours.length, 13);
  assert.deepEqual([400, 450, 550, 650, 700, 800].map(bentoPrice), [250, 275, 325, 375, 400, 450]);
  assert.deepEqual(cakeFlavours.map((flavour) => flavour.name), cakeCatalogue.map((cake) => cake.name));
  assert.equal(products.length, 0, 'existing category product model remains unchanged');
});

test('a cart order is added up from our own prices, never from the amounts sent with it', () => {
  const bill = (lines: string) => { const { cakes, total } = cartOrder(lines)!; return { cakes, total }; };
  assert.deepEqual(bill('• Rasmalai — 2 Pounds × 2 = ₹1\n• वनीला — 1 पाउंड × 1 = ₹400'), { cakes: 'Rasmalai, 2 Pounds × 2 + वनीला, 1 पाउंड', total: 3000 });
  assert.deepEqual(bill('• Bento Rasmalai — ½ Pound × 2 = ₹1\n• बेंटो वनीला — ½ पाउंड × 1 = ₹1'), { cakes: 'Bento Rasmalai, ½ Pound × 2 + बेंटो वनीला, ½ पाउंड', total: 1000 });
  assert.equal(cartOrder('• Bento Rasmalai — 2 Pounds × 1 = ₹5'), null);
  assert.equal(cartOrder('• Unknown — 2 Pounds × 1 = ₹5'), null); assert.equal(cartOrder('Two boxes of cookies'), null); assert.equal(cartOrder(undefined), null);
});

test('Hindi orders saved with the older spelling still match', () => {
  for (const name of ['ब्लैक फॉरेस्ट', 'ब्लैक फ़ॉरेस्ट']) assert.equal(cartOrder(`• ${name} — 1 पाउंड × 2 = ₹1,100`)?.total, 1100);
  assert.ok(cartOrder('• बेंटो चॉकलेट ट्रफल — ½ पाउंड × 1 = ₹450'));
});
