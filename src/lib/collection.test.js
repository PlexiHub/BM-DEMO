import test from 'node:test';
import assert from 'node:assert/strict';
import {
  darkenHex,
  isValidHexColor,
  paginateItems,
  sortItems,
} from './collection.js';

const sampleRows = [
  { id: '1', name: 'Zoya', fee: 2500 },
  { id: '2', name: 'Ayan', fee: 2200 },
  { id: '3', name: 'Meherin', fee: 3000 },
  { id: '4', name: 'Farhan', fee: 2000 },
  { id: '5', name: 'Raiyan', fee: 2600 },
];

test('sortItems sorts strings and numbers ascending and descending', () => {
  const accessors = {
    name_asc: { getValue: (x) => x.name, direction: 'asc', type: 'string' },
    fee_desc: { getValue: (x) => x.fee, direction: 'desc', type: 'number' },
  };

  const byName = sortItems(sampleRows, 'name_asc', accessors);
  assert.deepEqual(
    byName.map((r) => r.name),
    ['Ayan', 'Farhan', 'Meherin', 'Raiyan', 'Zoya']
  );

  const byFee = sortItems(sampleRows, 'fee_desc', accessors);
  assert.deepEqual(
    byFee.map((r) => r.fee),
    [3000, 2600, 2500, 2200, 2000]
  );
});

test('paginateItems slices accurately and clamps out-of-range page numbers', () => {
  const p1 = paginateItems(sampleRows, 1, 2);
  assert.equal(p1.data.length, 2);
  assert.equal(p1.totalPages, 3);
  assert.equal(p1.startIndex, 1);
  assert.equal(p1.endIndex, 2);
  assert.equal(p1.hasPrev, false);
  assert.equal(p1.hasNext, true);

  const pOverflow = paginateItems(sampleRows, 99, 2);
  assert.equal(pOverflow.page, 3);
  assert.equal(pOverflow.data.length, 1);
  assert.equal(pOverflow.startIndex, 5);
  assert.equal(pOverflow.endIndex, 5);
  assert.equal(pOverflow.hasNext, false);

  const empty = paginateItems([], 1, 6);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.startIndex, 0);
  assert.equal(empty.endIndex, 0);
});

test('hex color validator and darkener return valid hex colors', () => {
  assert.equal(isValidHexColor('#0C7C7B'), true);
  assert.equal(isValidHexColor('#123'), false);
  const darker = darkenHex('#0C7C7B', 0.2);
  assert.equal(isValidHexColor(darker), true);
  assert.notEqual(darker, '#0C7C7B');
});
