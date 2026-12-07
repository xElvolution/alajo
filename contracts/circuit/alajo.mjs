// Alajo circuit: the rules of a rotating savings circle as a TapeOut sequential netlist.
//
// Encoding follows TAP-02 (TapeOut netlist format):
//   NAND  = 0x00 a:u24 b:u24   (7 bytes)
//   LATCH = 0x01 d:u24         (4 bytes), outputs the bit stored at the previous beat,
//                              stores signal d at the end of the beat.
// Signals: 0 = constant 0, 1 = constant 1, 2..9 = inputs, then one signal per element.
// The last N_OUT signals are the outputs. Bits are packed LSB first.
//
// Seats 0..7 are the payout order, locked when the circle is created.
//
// State, 24 LATCH bits (3 bytes):
//   byte 0  received[i]  seat i has already collected a pot
//   byte 1  deferred[i]  seat i has missed a round and was moved to the back of the line
//   byte 2  paid[i]      seat i has paid into the current round
//
// Input, 8 bits (1 byte):
//   bits 0..1  op    0 = contribute, 1 = close round, 2 and 3 = read only
//   bits 2..4  seat  the seat that is paying (contribute only)
//   bits 5..7  size  circle size minus one (seats 0..size are active)
//
// Output, 15 bits (2 bytes):
//   bit 0       accepted   the contribution is valid (active seat, not yet paid this round)
//   bit 1       payout     a recipient was chosen this beat
//   bits 2..4   recipient  seat that receives the pot
//   bits 5..12  slash[i]   seat i missed this round: its bond covers the share and it moves back
//   bit 13      done       every active seat has collected
//   bit 14      allPaid    every active seat has paid into the current round

export const N_SEATS = 8;
export const N_IN = 8;
export const N_OUT = 15;
export const N_STATE = 24;

export const OP = { CONTRIBUTE: 0, CLOSE: 1, READ: 2 };

class Builder {
  constructor(nIn) {
    this.nIn = nIn;
    this.els = []; // { op: 'nand', a, b } | { op: 'latch', d }
    this.cache = new Map();
    this.notOf = new Map();
  }
  sig(k) { return 2 + this.nIn + k; }
  input(i) { return 2 + i; }
  latch() { this.els.push({ op: "latch", d: -1 }); return this.sig(this.els.length - 1); }
  setLatch(sig, d) { this.els[sig - 2 - this.nIn].d = d; }
  nand(a, b) {
    if (a > b) [a, b] = [b, a];
    if (a === 0) return 1;
    if (a === 1) return this.not(b);
    if (a === b) return this.not(a);
    if (this.notOf.get(a) === b || this.notOf.get(b) === a) return 1;
    const key = a * 16777216 + b;
    const hit = this.cache.get(key);
    if (hit !== undefined) return hit;
    this.els.push({ op: "nand", a, b });
    const s = this.sig(this.els.length - 1);
    this.cache.set(key, s);
    return s;
  }
  not(a) {
    if (a === 0) return 1;
    if (a === 1) return 0;
    const back = this.notOf.get(a);
    if (back !== undefined) return back;
    const key = a * 16777216 + a;
    let s = this.cache.get(key);
    if (s === undefined) {
      this.els.push({ op: "nand", a, b: a });
      s = this.sig(this.els.length - 1);
      this.cache.set(key, s);
    }
    this.notOf.set(a, s);
    this.notOf.set(s, a);
    return s;
  }
  and(a, b) { return this.not(this.nand(a, b)); }
  or(a, b) { return this.nand(this.not(a), this.not(b)); }
  andN(xs) { return xs.reduce((acc, x) => this.and(acc, x), 1); }
  orN(xs) { return xs.reduce((acc, x) => this.or(acc, x), 0); }
  /** Appends a gate whose output is exactly x, so that x appears as a fresh last signal. */
  buffers(xs) {
    const inv = xs.map((x) => this.not(x)); // every NOT first, so the buffers are contiguous
    return inv.map((n) => { this.els.push({ op: "nand", a: n, b: n }); return this.sig(this.els.length - 1); });
  }
}

export function build() {
  const b = new Builder(N_IN);
  const inp = (i) => b.input(i);
  const op0 = inp(0), op1 = inp(1);
  const seatBits = [inp(2), inp(3), inp(4)];
  const sizeBits = [inp(5), inp(6), inp(7)];

  const received = [], deferred = [], paid = [];
  for (let i = 0; i < 8; i++) received.push(b.latch());
  for (let i = 0; i < 8; i++) deferred.push(b.latch());
  for (let i = 0; i < 8; i++) paid.push(b.latch());

  const isContribute = b.and(b.not(op0), b.not(op1));
  const isClose = b.and(op0, b.not(op1));

  const decode = (bits) => {
    const out = [];
    for (let v = 0; v < 8; v++) {
      out.push(b.andN(bits.map((s, k) => ((v >> k) & 1 ? s : b.not(s)))));
    }
    return out;
  };
  const sel = decode(seatBits);
  const sizeEq = decode(sizeBits);
  const active = new Array(8);
  active[7] = sizeEq[7];
  for (let i = 6; i >= 0; i--) active[i] = b.or(sizeEq[i], active[i + 1]);
  // seat 0 is always active
  const act = active.map((x, i) => (i === 0 ? 1 : x));

  // contribution
  const canPay = act.map((a, i) => b.and(a, b.not(paid[i])));
  const accepted = b.and(isContribute, b.orN(sel.map((s, i) => b.and(s, canPay[i]))));
  const paidAfterContribute = paid.map((p, i) => b.or(p, b.andN([isContribute, sel[i], act[i]])));

  // close: who missed
  const slash = act.map((a, i) => b.andN([isClose, a, b.not(paid[i])]));
  const deferredNext = deferred.map((d, i) => b.or(d, slash[i]));

  // payout order: first active seat that has not collected and has a clean record,
  // otherwise the first active seat that has not collected (deferred seats are at the back).
  const clean = act.map((a, i) => b.andN([a, b.not(received[i]), b.not(deferredNext[i])]));
  const back = act.map((a, i) => b.andN([a, b.not(received[i]), deferredNext[i]]));
  const cand = [...clean, ...back];
  const first = [];
  let none = 1;
  for (const c of cand) {
    first.push(b.and(c, none));
    none = b.and(none, b.not(c));
  }
  const anyCand = b.not(none);
  const payout = b.and(isClose, anyCand);
  const pick = Array.from({ length: 8 }, (_, i) => b.and(payout, b.or(first[i], first[8 + i])));
  const recipient = [0, 1, 2].map((k) => b.orN(pick.filter((_, i) => (i >> k) & 1)));

  const receivedNext = received.map((r, i) => b.or(r, pick[i]));
  const notClose = b.not(isClose);
  const paidNext = paidAfterContribute.map((p) => b.and(p, notClose));

  const done = b.andN(act.map((a, i) => b.or(b.not(a), receivedNext[i])));
  const allPaid = b.andN(act.map((a, i) => b.or(b.not(a), paidNext[i])));

  for (let i = 0; i < 8; i++) {
    b.setLatch(received[i], receivedNext[i]);
    b.setLatch(deferred[i], deferredNext[i]);
    b.setLatch(paid[i], paidNext[i]);
  }

  const outs = [accepted, payout, ...recipient, ...slash, done, allPaid];
  b.buffers(outs);
  return b.els;
}

export function stats(els = build()) {
  const nand = els.filter((e) => e.op === "nand").length;
  const latch = els.filter((e) => e.op === "latch").length;
  return { nand, latch, gates: nand + latch, signals: 2 + N_IN + els.length };
}

export function netlistHex(els = build()) {
  let h = "";
  for (const e of els) {
    if (e.op === "nand") h += "00" + e.a.toString(16).padStart(6, "0") + e.b.toString(16).padStart(6, "0");
    else h += "01" + e.d.toString(16).padStart(6, "0");
  }
  return "0x" + h;
}

/** Parses a TAP-02 netlist that holds only NAND and LATCH records. */
export function parseNetlist(hex) {
  const h = hex.replace(/^0x/, "");
  const els = [];
  let p = 0;
  while (p < h.length) {
    const op = h.slice(p, p + 2);
    if (op === "00") { els.push({ op: "nand", a: parseInt(h.slice(p + 2, p + 8), 16), b: parseInt(h.slice(p + 8, p + 14), 16) }); p += 14; }
    else if (op === "01") { els.push({ op: "latch", d: parseInt(h.slice(p + 2, p + 8), 16) }); p += 8; }
    else throw new Error("unsupported opcode " + op);
  }
  return els;
}

/** TAP-02 well-formedness for NAND and LATCH netlists. Throws on the first violation. */
export function checkWellFormed(els, nIn = N_IN, nOut = N_OUT) {
  const S = 2 + nIn + els.length;
  if (2 + nIn + nOut > S) throw new Error("too few signals for outputs");
  els.forEach((e, k) => {
    const self = 2 + nIn + k;
    if (e.op === "nand" && (e.a >= self || e.b >= self)) throw new Error("NAND: future signal at " + k);
    if (e.op === "latch" && (e.d < 0 || e.d >= S)) throw new Error("LATCH d out of range at " + k);
  });
  return true;
}

/** One beat, exactly as TAP-02 section 4. state and input are integers (bit i = bit i). */
export function beat(els, state, input, nIn = N_IN, nOut = N_OUT) {
  const w = new Uint8Array(2 + nIn + els.length);
  w[1] = 1;
  for (let i = 0; i < nIn; i++) w[2 + i] = (input >>> i) & 1;
  let sb = 0;
  for (let k = 0; k < els.length; k++) {
    const e = els[k];
    w[2 + nIn + k] = e.op === "nand" ? (w[e.a] & w[e.b]) ^ 1 : (state >>> sb++) & 1;
  }
  let next = 0;
  sb = 0;
  for (const e of els) if (e.op === "latch") { next |= w[e.d] << sb; sb++; }
  let out = 0;
  for (let i = 0; i < nOut; i++) out |= w[w.length - nOut + i] << i;
  return { state: next >>> 0, out };
}

export const packInput = (op, seat, size) => (op & 3) | ((seat & 7) << 2) | (((size - 1) & 7) << 5);
export function unpackOut(out) {
  return {
    accepted: !!(out & 1),
    payout: !!((out >> 1) & 1),
    recipient: (out >> 2) & 7,
    slash: (out >> 5) & 0xff,
    done: !!((out >> 13) & 1),
    allPaid: !!((out >> 14) & 1),
  };
}
