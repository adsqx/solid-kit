import { test } from "node:test";
import assert from "node:assert/strict";
import { reconcileRows, stationary } from "../src/order.ts";

function* permutations(xs) {
  if (!xs.length) yield [];
  for (const x of xs) for (const rest of permutations(xs.filter(y => x !== y))) yield [x, ...rest];
}

// Independent quadratic oracle for short, mixed or exhaustive fixtures.
function length(xs) {
  const best = [];
  for (const x of xs) {
    let n = 0;
    for (let i = 0; i < best.length; i++) if (xs[i] < x) n = Math.max(n, best[i]);
    best.push(x < 0 ? 0 : n + 1);
  }
  return Math.max(0, ...best);
}

function check(a, b) {
  const positions = b.map(x => a.indexOf(x)), longest = length(positions);
  const mask = stationary(Int32Array.from(positions));
  const kept = positions.filter((_, i) => mask[i]);
  assert.equal(kept.length, longest);
  assert.ok(kept.every((x, i) => x >= 0 && (!i || x > kept[i - 1])));
  const children = [], nodes = new Map();
  let inserts = 0;
  function element(key) {
    if (!nodes.has(key)) nodes.set(key, {
      key,
      remove() {
        const i = children.indexOf(this);
        if (i !== -1) children.splice(i, 1);
      }
    });
    return nodes.get(key);
  }
  const parent = {
    ownerDocument: { activeElement: null },
    insertBefore(node, anchor) {
      node.remove();
      const i = anchor ? children.indexOf(anchor) : children.length;
      assert.ok(i >= 0);
      children.splice(i, 0, node);
      inserts++;
    }
  };
  children.push(...a.map(element));
  reconcileRows(parent, children.slice(), b.map(element));
  assert.deepEqual(children.map(item => item.key), b);
  assert.equal(inserts, b.length - longest);
}

test("all permutations of seven rows take exactly n minus LIS placements", () => {
  const input = [0,1,2,3,4,5,6];
  for (const output of permutations(input)) check(input, output);
});
test("minimum placements hold for arbitrary insertion, deletion and reordering", () => {
  check([], []); check([1], []); check([], [5,6]);
  let seed = 193;
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0);
  function range() {
    const rows = [];
    for (let i = 0; i < 32; i++) if (rand() / 2**32 < 0.75) rows.splice(rand() % (rows.length + 1), 0, i);
    return rows;
  }
  for (let i = 0; i < 750; i++) check(range(), range());
});

import { sortRows } from "../src/sort.ts";
test("stable row projection reads each key once and leaves blanks last", () => {
  const rows = [null, 4, NaN, 4, undefined, -2].map((key, id) => ({key, id}));
  let reads = 0;
  const desc = sortRows(rows, row => { reads++; return row.key; }, true);
  assert.equal(reads, rows.length);
  assert.deepEqual(desc.map(x => x.id), [1,3,5,0,2,4]);
  assert.deepEqual(sortRows(rows, r => r.key).map(r => r.id), [5,1,3,0,2,4]);
  assert.deepEqual(rows.map(x => x.id), [0,1,2,3,4,5]);
  assert.deepEqual(sortRows(["A20","A3","A1"], x => x), ["A1","A3","A20"]);
});

test("only the surviving focused row needs a state-preserving move", () => {
  const button = {};
  const [a, b, c, d, fresh] = [1,2,3,4,5].map(key => ({
    key, contains: target => key === 3 && target === button,
  }));
  const placements = [];
  const parent = {
    ownerDocument: {activeElement: button},
    moveBefore(node, anchor) { placements.push(["move", node.key, anchor?.key]); },
    insertBefore(node, anchor) { placements.push(["insert", node.key, anchor?.key]); },
  };
  reconcileRows(parent, [a,b,c,d], [c,d,a,fresh,b]);
  assert.deepEqual(placements, [["insert",5,2], ["insert",4,1], ["move",3,4]]);
});
