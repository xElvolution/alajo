// Plain-language reference model of the Alajo rules, written independently of the netlist.
// The exhaustive proof checks that the taped-out circuit equals this model on every
// (state, input) pair: 2^24 states x 2^8 inputs = 4,294,967,296 transitions.

export function spec(state, input) {
  const received = state & 0xff, deferred = (state >> 8) & 0xff, paid = (state >> 16) & 0xff;
  const op = input & 3, seat = (input >> 2) & 7, size = ((input >> 5) & 7) + 1;
  const active = (1 << size) - 1;

  let accepted = 0, payout = 0, recipient = 0, slash = 0;
  let nReceived = received, nDeferred = deferred, nPaid = paid;

  if (op === 0) {
    const bit = 1 << seat;
    if (bit & active && !(paid & bit)) { accepted = 1; nPaid = paid | bit; }
  } else if (op === 1) {
    slash = active & ~paid & 0xff;
    nDeferred = deferred | slash;
    const waiting = active & ~received & 0xff;
    const cleanQ = waiting & ~nDeferred & 0xff;
    const backQ = waiting & nDeferred;
    const q = cleanQ || backQ;
    if (q) {
      payout = 1;
      recipient = 31 - Math.clz32(q & -q);
      nReceived = received | (1 << recipient);
    }
    nPaid = 0;
  }
  const done = (nReceived & active) === active ? 1 : 0;
  const allPaid = (nPaid & active) === active ? 1 : 0;
  const out = accepted | (payout << 1) | (recipient << 2) | (slash << 5) | (done << 13) | (allPaid << 14);
  return { state: (nReceived | (nDeferred << 8) | (nPaid << 16)) >>> 0, out };
}
