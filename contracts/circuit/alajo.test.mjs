// node --test contracts/circuit/alajo.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { build, netlistHex, parseNetlist, checkWellFormed, beat, stats, packInput, unpackOut, OP } from "./alajo.mjs";
import { spec } from "./spec.mjs";

const els = build();
const hex = netlistHex(els);

test("netlist is well formed and round trips", () => {
  checkWellFormed(els);
  assert.equal(netlistHex(parseNetlist(hex)), hex);
});

test("size: 465 NAND + 24 LATCH", () => {
  assert.deepEqual(stats(els), { nand: 465, latch: 24, gates: 489, signals: 499 });
});

test("netlist bytes match the exhaustively proved netlist", () => {
  const proof = JSON.parse(readFileSync(new URL("./proof.json", import.meta.url)));
  const sha = createHash("sha256").update(Buffer.from(hex.slice(2), "hex")).digest("hex");
  assert.equal(sha, proof.netlistSha256);
  assert.equal(proof.transitions, 2 ** 32);
});

test("published netlist file matches the generator", () => {
  const sheet = JSON.parse(readFileSync(new URL("./alajo.netlist.json", import.meta.url)));
  assert.equal(sheet.hex, hex);
});

const run = (state, op, seat, size) => {
  const r = beat(els, state, packInput(op, seat, size));
  assert.deepEqual(r, spec(state, packInput(op, seat, size)));
  return { state: r.state, out: unpackOut(r.out) };
};

test("story: five seats, a miss in round 2 moves seat 3 behind everyone clean", () => {
  let s = 0;
  const order = [];
  const roundWith = (missing) => {
    for (let i = 0; i < 5; i++) if (!missing.includes(i)) { const r = run(s, OP.CONTRIBUTE, i, 5); assert.ok(r.out.accepted); s = r.state; }
    const c = run(s, OP.CLOSE, 0, 5);
    s = c.state;
    order.push(c.out.recipient);
    return c.out;
  };
  roundWith([]);
  const r2 = roundWith([2]);
  assert.equal(r2.slash, 0b00100);
  roundWith([]); roundWith([]);
  const last = roundWith([]);
  assert.deepEqual(order, [0, 1, 3, 4, 2]);
  assert.ok(last.done);
});

test("paying twice in one round is refused", () => {
  const a = run(0, OP.CONTRIBUTE, 1, 4);
  assert.ok(a.out.accepted);
  const b = run(a.state, OP.CONTRIBUTE, 1, 4);
  assert.equal(b.out.accepted, false);
  assert.equal(b.state, a.state);
});

test("a seat outside the circle cannot pay", () => {
  const r = run(0, OP.CONTRIBUTE, 5, 4);
  assert.equal(r.out.accepted, false);
  assert.equal(r.state, 0);
});

test("read never changes state", () => {
  for (let s = 0; s < 1 << 24; s += 99991) assert.equal(run(s, OP.READ, 3, 8).state, s);
});

test("sampled check: 4,096 states x 256 inputs against the model", () => {
  for (let k = 0; k < 4096; k++) {
    const s = (Math.imul(k, 2654435761) >>> 8) & 0xffffff;
    for (let i = 0; i < 256; i++) assert.deepEqual(beat(els, s, i), spec(s, i));
  }
});
