import netlist from "@alajo/chain/data/alajo.netlist.json";

/**
 * Decoding of the Alajo chip's state and outputs, and a TAP-02 evaluator of the exact netlist that is taped out.
 * The evaluator is used for previews (projected payout order). Every money decision is made on chain by `step`.
 *
 * State  (3 bytes): received bitmap, deferred bitmap, paid bitmap. Seat i = bit i.
 * Input  (1 byte) : op | seat << 2 | (size - 1) << 5. op 0 contribute, 1 close, 2 read.
 * Output (2 bytes): accepted, payout, recipient(3), slash(8), done, allPaid.
 */
export const CHIP = {
  name: netlist.name,
  nIn: netlist.nIn,
  nOut: netlist.nOut,
  nState: netlist.nState,
  nand: netlist.nand,
  latch: netlist.latch,
  bytes: netlist.bytes,
} as const;

export type ChipState = { received: number; deferred: number; paid: number };
export type ChipOutputs = { accepted: boolean; payout: boolean; recipient: number; slash: number; done: boolean; allPaid: boolean };

export const OP = { CONTRIBUTE: 0, CLOSE: 1, READ: 2 } as const;

const bit = (mask: number, i: number) => ((mask >> i) & 1) === 1;
export const hasBit = bit;

/** bytes3 hex ("0x010000") -> bitmaps */
export function decodeState(hex: string): ChipState {
  const h = hex.replace(/^0x/, "").padEnd(6, "0");
  return { received: parseInt(h.slice(0, 2), 16), deferred: parseInt(h.slice(2, 4), 16), paid: parseInt(h.slice(4, 6), 16) };
}
export function encodeState(s: ChipState): number {
  return (s.received & 0xff) | ((s.deferred & 0xff) << 8) | ((s.paid & 0xff) << 16);
}
export function stateFromInt(v: number): ChipState {
  return { received: v & 0xff, deferred: (v >> 8) & 0xff, paid: (v >> 16) & 0xff };
}
export function decodeOutputs(v: number): ChipOutputs {
  return {
    accepted: bit(v, 0),
    payout: bit(v, 1),
    recipient: (v >> 2) & 7,
    slash: (v >> 5) & 0xff,
    done: bit(v, 13),
    allPaid: bit(v, 14),
  };
}
export const packInput = (op: number, seat: number, size: number) => (op & 3) | ((seat & 7) << 2) | (((size - 1) & 7) << 5);

type El = { nand: true; a: number; b: number } | { nand: false; d: number };
let parsed: El[] | null = null;
function elements(): El[] {
  if (parsed) return parsed;
  const h = netlist.hex.replace(/^0x/, "");
  const out: El[] = [];
  for (let p = 0; p < h.length; ) {
    if (h.startsWith("00", p)) { out.push({ nand: true, a: parseInt(h.slice(p + 2, p + 8), 16), b: parseInt(h.slice(p + 8, p + 14), 16) }); p += 14; }
    else { out.push({ nand: false, d: parseInt(h.slice(p + 2, p + 8), 16) }); p += 8; }
  }
  return (parsed = out);
}

/** One beat of the taped-out netlist (TAP-02 section 4). Same result as `step` on chain. */
export function beat(state: number, input: number): { state: number; out: number } {
  const els = elements();
  const nIn = CHIP.nIn, nOut = CHIP.nOut;
  const w = new Uint8Array(2 + nIn + els.length);
  w[1] = 1;
  for (let i = 0; i < nIn; i++) w[2 + i] = (input >>> i) & 1;
  let sb = 0;
  for (let k = 0; k < els.length; k++) {
    const e = els[k];
    w[2 + nIn + k] = e.nand ? (w[e.a] & w[e.b]) ^ 1 : (state >>> sb++) & 1;
  }
  let next = 0;
  sb = 0;
  for (const e of els) if (!e.nand) { next |= w[e.d] << sb; sb++; }
  let out = 0;
  for (let i = 0; i < nOut; i++) out |= w[w.length - nOut + i] << i;
  return { state: next >>> 0, out };
}

/**
 * Seats in the order they will collect from here, if every seat pays every remaining round.
 * Runs the netlist forward on a copy of the live state.
 */
export function projectOrder(state: ChipState, size: number): number[] {
  let st = encodeState(state);
  const order: number[] = [];
  for (let r = 0; r < size; r++) {
    for (let seat = 0; seat < size; seat++) st = beat(st, packInput(OP.CONTRIBUTE, seat, size)).state;
    const res = beat(st, packInput(OP.CLOSE, 0, size));
    st = res.state;
    const o = decodeOutputs(res.out);
    if (!o.payout) break;
    order.push(o.recipient);
  }
  return order;
}

/** What the chip would answer if `seat` paid now (pure preview, the chain decides). */
export function previewContribute(state: ChipState, seat: number, size: number): ChipOutputs {
  return decodeOutputs(beat(encodeState(state), packInput(OP.CONTRIBUTE, seat, size)).out);
}

/** What the chip would answer if the round closed now (pure preview). */
export function previewClose(state: ChipState, size: number): ChipOutputs {
  return decodeOutputs(beat(encodeState(state), packInput(OP.CLOSE, 0, size)).out);
}

/**
 * Preview of the user's payment: what the chip answers, and if it is the last payment of the round,
 * who the same transaction pays. Pure read of the netlist; the chain makes the real decision.
 */
export function previewPayment(state: ChipState, seat: number, size: number): { accepted: boolean; closes: boolean; recipient: number | null; slash: number } {
  const a = beat(encodeState(state), packInput(OP.CONTRIBUTE, seat, size));
  const o = decodeOutputs(a.out);
  if (!o.accepted || !o.allPaid) return { accepted: o.accepted, closes: false, recipient: null, slash: 0 };
  const c = decodeOutputs(beat(a.state, packInput(OP.CLOSE, 0, size)).out);
  return { accepted: true, closes: true, recipient: c.payout ? c.recipient : null, slash: c.slash };
}
