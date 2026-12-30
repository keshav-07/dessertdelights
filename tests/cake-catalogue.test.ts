import test from 'node:test';
import assert from 'node:assert/strict';
import { cakeCatalogue, cakeFlavours, bentoPrice } from '../src/data/cake-catalogue.ts';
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
