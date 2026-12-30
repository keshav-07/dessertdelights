import test from 'node:test';
import assert from 'node:assert/strict';
import { products, cakeFlavours } from '../src/data/products.ts';

test('regular cake catalogue contains all confirmed flavours and exact prices', () => {
  assert.equal(products.length, 13);
  assert.deepEqual(products.map((p) => p.name), [
    'Vanilla', 'Pineapple', 'Butterscotch', 'Blueberry', 'Mango',
    'Chocolate mousse', 'Mocha coffee', 'Whipped ganache', 'Chocolate truffle',
    'Rasmalai', 'Black forest', 'White forest', 'Red velvet',
  ]);
  for (const product of products) {
    assert.deepEqual(product.prices.map((p) => p.size), ['1 Pound', '2 Pounds', '3 Pounds']);
    assert.ok(product.prices.every((p) => Number.isInteger(p.rupees) && p.rupees > 0));
  }
  assert.deepEqual(products.map((p) => p.prices.map((x) => x.rupees)), [
    [400, 800, 1150], [450, 900, 1300], [450, 900, 1300], [500, 1000, 1450],
    [450, 900, 1300], [550, 1100, 1600], [550, 1100, 1600], [650, 1300, 1900],
    [800, 1600, 2350], [650, 1300, 1900], [550, 1100, 1600], [600, 1200, 1750],
    [700, 1400, 2050],
  ]);
});

test('Bento flavour selector can reuse all regular flavours without implying Bento prices', () => {
  assert.equal(cakeFlavours.length, 13);
  assert.deepEqual(cakeFlavours.map((f) => f.name), products.map((p) => p.name));
});
