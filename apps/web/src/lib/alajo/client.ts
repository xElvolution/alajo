import { createPublicClient, createWalletClient, custom, encodeFunctionData, http, parseAbiItem, type Address, type Hex, type PublicClient } from "viem";
import { alajoCirclesAbi, circuitsAbi, erc20Abi } from "@alajo/chain/abi";
import { decodeState, hasBit, projectOrder, type ChipState } from "./chip";
import { DEPLOYMENT, IS_LOCAL, RPC_PATH } from "./network";

// ------------------------------------------------------------------ types

const ZERO = "0x0000000000000000000000000000000000000000" as Address;

export type Phase = "open" | "running" | "finished";
const PHASES: Phase[] = ["open", "running", "finished"];

export type SeatView = {
  seat: number;
  member: Address;
  /** who posted the bond for this seat, when it is a backed seat */
  backer: Address | null;
  bondLeft: bigint;
  received: bigint;
  missed: number;
  bondWithdrawn: boolean;
  /** from the chip state */
  collected: boolean;
  deferred: boolean;
  paidThisRound: boolean;
  isMe: boolean;
  /** the connected wallet backs this seat */
  backedByMe: boolean;
};

export type CircleView = {
  id: bigint;
  name: string;
  token: Address;
  creator: Address;
  contribution: bigint;
  bond: bigint;
  period: number;
  roundDue: number; // unix seconds, 0 when not running
  pot: bigint; // collected so far this round
  fullPot: bigint; // contribution x size, what one round pays before fee
  size: number;
  joined: number;
  round: number; // rounds closed so far
  phase: Phase;
  stateHex: Hex;
  state: ChipState;
  seats: SeatView[];
  /** seats still to collect, in order, if everyone pays (run on the chip's netlist) */
  order: number[];
  /** seat that collects when the current round closes, if everyone pays */
  nextRecipient: number | null;
  me: null | {
    seat: number;
    /** rounds from now until my payout; 0 = this round; null = already collected */
    roundsUntilMine: number | null;
    paidThisRound: boolean;
  };
};

export type ActivityItem =
  | { kind: "joined"; block: bigint; tx: Hex; seat: number; member: Address }
  | { kind: "started"; block: bigint; tx: Hex }
  | { kind: "contributed"; block: bigint; tx: Hex; seat: number; member: Address; round: number; amount: bigint }
  | { kind: "slashed"; block: bigint; tx: Hex; seat: number; member: Address; round: number; amount: bigint }
  | { kind: "paidOut"; block: bigint; tx: Hex; seat: number; member: Address; round: number; amount: bigint; fee: bigint }
  | { kind: "roundClosed"; block: bigint; tx: Hex; round: number; outputs: number }
  | { kind: "finished"; block: bigint; tx: Hex }
  | { kind: "bondWithdrawn"; block: bigint; tx: Hex; seat: number; member: Address; amount: bigint }
  | { kind: "backed"; block: bigint; tx: Hex; seat: number; member: Address; backer: Address; amount: bigint }
  | { kind: "paidFor"; block: bigint; tx: Hex; seat: number; member: Address; payer: Address; round: number }
  | { kind: "bondReturned"; block: bigint; tx: Hex; seat: number; to: Address; amount: bigint };

export type Wallet = { address: Address; kind: "local" | "injected" };

// ------------------------------------------------------------------ clients

const USDT0: Address = "0x779Ded0c9e1022225f8E0630b35a9b54bE713736";

function dep() {
  if (!DEPLOYMENT) throw new Error("Not live yet");
  return DEPLOYMENT;
}

const chain = {
  id: 196,
  name: "X Layer",
  nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.xlayer.tech"] } },
} as const;

let pc: PublicClient | null = null;
export function publicClient(): PublicClient {
  if (pc) return pc;
  const url = typeof window === "undefined" ? process.env.ALAJO_RPC_URL || (IS_LOCAL ? "http://127.0.0.1:8546" : "https://rpc.xlayer.tech") : RPC_PATH;
  pc = createPublicClient({ chain, transport: http(url, { batch: true }), pollingInterval: 1000 }) as PublicClient;
  return pc;
}

// ------------------------------------------------------------------ reads

export async function circleCount(): Promise<number> {
  if (!DEPLOYMENT) return 0; // before launch there are no circles to count
  const n = await publicClient().readContract({ address: dep().circles, abi: alajoCirclesAbi, functionName: "circleCount" });
  return Number(n);
}

export async function readCircle(id: bigint, me?: Address | null): Promise<CircleView> {
  if (!DEPLOYMENT) throw new Error("Circle not found");
  const c = dep();
  const client = publicClient();
  const [raw, seatsRaw] = await Promise.all([
    client.readContract({ address: c.circles, abi: alajoCirclesAbi, functionName: "getCircle", args: [id] }),
    client.readContract({ address: c.circles, abi: alajoCirclesAbi, functionName: "getSeats", args: [id] }),
  ]);
  if (raw.size === 0) throw new Error("Circle not found");
  const state = decodeState(raw.state);
  const size = Number(raw.size);
  const meLower = me?.toLowerCase();
  const seats: SeatView[] = seatsRaw.slice(0, Number(raw.joined)).map((s, i) => ({
    seat: i,
    member: s.member,
    backer: s.backer === ZERO ? null : s.backer,
    bondLeft: s.bondLeft,
    received: s.received,
    missed: Number(s.missed),
    bondWithdrawn: s.bondWithdrawn,
    collected: hasBit(state.received, i),
    deferred: hasBit(state.deferred, i),
    paidThisRound: hasBit(state.paid, i),
    isMe: !!meLower && s.member.toLowerCase() === meLower,
    backedByMe: !!meLower && s.backer !== ZERO && s.backer.toLowerCase() === meLower,
  }));
  const phase = PHASES[Number(raw.phase)];
  const order = phase === "finished" ? [] : projectOrder(state, size);
  const mine = seats.find((s) => s.isMe);
  return {
    id,
    name: raw.name,
    token: raw.token,
    creator: raw.creator,
    contribution: raw.contribution,
    bond: raw.bond,
    period: Number(raw.period),
    roundDue: Number(raw.roundDue),
    pot: raw.pot,
    fullPot: raw.contribution * BigInt(size),
    size,
    joined: Number(raw.joined),
    round: Number(raw.round),
    phase,
    stateHex: raw.state,
    state,
    seats,
    order,
    nextRecipient: phase === "running" && order.length ? order[0] : null,
    me: mine
      ? { seat: mine.seat, roundsUntilMine: mine.collected ? null : Math.max(0, order.indexOf(mine.seat)), paidThisRound: mine.paidThisRound }
      : null,
  };
}

export async function listCircles(me?: Address | null): Promise<CircleView[]> {
  const n = await circleCount();
  const ids = Array.from({ length: n }, (_, i) => BigInt(i + 1));
  return Promise.all(ids.map((id) => readCircle(id, me)));
}

/** The backer a member has agreed to in an open circle, or null. */
export async function backerNamed(id: bigint, member: Address): Promise<Address | null> {
  if (!DEPLOYMENT) return null;
  const b = await publicClient().readContract({ address: dep().circles, abi: alajoCirclesAbi, functionName: "backerNamed", args: [id, member] });
  return b === ZERO ? null : b;
}

export async function tokenBalance(owner: Address): Promise<bigint> {
  return publicClient().readContract({ address: DEPLOYMENT?.token ?? USDT0, abi: erc20Abi, functionName: "balanceOf", args: [owner] });
}
export async function tokenAllowance(owner: Address): Promise<bigint> {
  return publicClient().readContract({ address: dep().token, abi: erc20Abi, functionName: "allowance", args: [owner, dep().circles] });
}
export async function nativeBalance(owner: Address): Promise<bigint> {
  return publicClient().getBalance({ address: owner });
}
/** Chain time, not wall clock: the local fork can be ahead of real time. */
export async function chainNow(): Promise<number> {
  const b = await publicClient().getBlock();
  return Number(b.timestamp);
}

const EV = {
  joined: parseAbiItem("event Joined(uint256 indexed id, address indexed member, uint8 seat)"),
  started: parseAbiItem("event Started(uint256 indexed id, uint64 roundDue)"),
  contributed: parseAbiItem("event Contributed(uint256 indexed id, address indexed member, uint8 seat, uint8 round, uint128 amount, bytes3 state)"),
  slashed: parseAbiItem("event Slashed(uint256 indexed id, address indexed member, uint8 seat, uint8 round, uint128 amount)"),
  paidOut: parseAbiItem("event PaidOut(uint256 indexed id, address indexed member, uint8 seat, uint8 round, uint128 amount, uint128 fee)"),
  roundClosed: parseAbiItem("event RoundClosed(uint256 indexed id, uint8 round, bytes3 state, uint16 outputs, uint64 nextDue)"),
  finished: parseAbiItem("event Finished(uint256 indexed id)"),
  bondWithdrawn: parseAbiItem("event BondWithdrawn(uint256 indexed id, address indexed member, uint8 seat, uint128 amount)"),
  backed: parseAbiItem("event Backed(uint256 indexed id, address indexed backer, address indexed member, uint8 seat, uint128 bond)"),
  paidFor: parseAbiItem("event PaidFor(uint256 indexed id, address indexed payer, address indexed member, uint8 seat, uint8 round)"),
  bondReturned: parseAbiItem("event BondReturned(uint256 indexed id, address indexed to, uint8 seat, uint128 amount)"),
};

/** Every on-chain event of one circle, oldest first. */
export async function activity(id: bigint): Promise<ActivityItem[]> {
  if (!DEPLOYMENT) return [];
  const c = dep();
  const client = publicClient();
  const fromBlock = BigInt((await import("@alajo/chain/data/local.json")).block ?? 0);
  const get = <E extends (typeof EV)[keyof typeof EV]>(event: E) =>
    client.getLogs({ address: c.circles, event, args: { id } as never, fromBlock });
  const [j, s, co, sl, po, rc, fi, bw, bk, pf, br] = await Promise.all([
    get(EV.joined), get(EV.started), get(EV.contributed), get(EV.slashed), get(EV.paidOut), get(EV.roundClosed), get(EV.finished), get(EV.bondWithdrawn),
    get(EV.backed), get(EV.paidFor), get(EV.bondReturned),
  ]);
  type L = { blockNumber: bigint | null; logIndex: number | null; transactionHash: Hex | null; args: Record<string, unknown> };
  const base = (l: L) => ({ block: l.blockNumber ?? 0n, tx: (l.transactionHash ?? "0x") as Hex, _i: l.logIndex ?? 0 });
  const items: (ActivityItem & { _i: number })[] = [
    ...(j as unknown as L[]).map((l) => ({ ...base(l), kind: "joined" as const, seat: Number(l.args.seat), member: l.args.member as Address })),
    ...(s as unknown as L[]).map((l) => ({ ...base(l), kind: "started" as const })),
    ...(co as unknown as L[]).map((l) => ({ ...base(l), kind: "contributed" as const, seat: Number(l.args.seat), member: l.args.member as Address, round: Number(l.args.round), amount: l.args.amount as bigint })),
    ...(sl as unknown as L[]).map((l) => ({ ...base(l), kind: "slashed" as const, seat: Number(l.args.seat), member: l.args.member as Address, round: Number(l.args.round), amount: l.args.amount as bigint })),
    ...(po as unknown as L[]).map((l) => ({ ...base(l), kind: "paidOut" as const, seat: Number(l.args.seat), member: l.args.member as Address, round: Number(l.args.round), amount: l.args.amount as bigint, fee: l.args.fee as bigint })),
    ...(rc as unknown as L[]).map((l) => ({ ...base(l), kind: "roundClosed" as const, round: Number(l.args.round), outputs: Number(l.args.outputs) })),
    ...(fi as unknown as L[]).map((l) => ({ ...base(l), kind: "finished" as const })),
    ...(bw as unknown as L[]).map((l) => ({ ...base(l), kind: "bondWithdrawn" as const, seat: Number(l.args.seat), member: l.args.member as Address, amount: l.args.amount as bigint })),
    ...(bk as unknown as L[]).map((l) => ({ ...base(l), kind: "backed" as const, seat: Number(l.args.seat), member: l.args.member as Address, backer: l.args.backer as Address, amount: l.args.bond as bigint })),
    ...(pf as unknown as L[]).map((l) => ({ ...base(l), kind: "paidFor" as const, seat: Number(l.args.seat), member: l.args.member as Address, payer: l.args.payer as Address, round: Number(l.args.round) })),
    ...(br as unknown as L[]).map((l) => ({ ...base(l), kind: "bondReturned" as const, seat: Number(l.args.seat), to: l.args.to as Address, amount: l.args.amount as bigint })),
  ];
  items.sort((a, b) => (a.block === b.block ? a._i - b._i : a.block < b.block ? -1 : 1));
  return items.map(({ _i, ...rest }) => { void _i; return rest as ActivityItem; });
}

// ------------------------------------------------------------------ writes

type Call = { to: Address; data: Hex };

async function send(wallet: Wallet, call: Call): Promise<Hex> {
  if (wallet.kind === "local") {
    const res = await fetch(RPC_PATH, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_sendTransaction", params: [{ from: wallet.address, to: call.to, data: call.data }] }),
    });
    const j = await res.json();
    if (j.error) throw Object.assign(new Error(j.error.message || "send failed"), { errorName: j.error.errorName });
    return j.result as Hex;
  }
  const eth = (globalThis as { ethereum?: unknown }).ethereum;
  if (!eth) throw new Error("no wallet");
  const wc = createWalletClient({ chain, transport: custom(eth as never) });
  return wc.sendTransaction({ account: wallet.address, to: call.to, data: call.data, chain });
}

/** Simulates first (so a revert gives a named error before the wallet opens), then sends and waits. */
async function run(wallet: Wallet, fn: string, args: readonly unknown[], to?: Address, abi: readonly unknown[] = alajoCirclesAbi): Promise<{ hash: Hex; gasUsed: bigint; block: bigint }> {
  const target = to ?? dep().circles;
  await publicClient().simulateContract({ address: target, abi: abi as never, functionName: fn as never, args: args as never, account: wallet.address });
  const data = (encodeFunctionData as (p: unknown) => Hex)({ abi, functionName: fn, args });
  const hash = await send(wallet, { to: target, data });
  const r = await publicClient().waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error("Transaction reverted");
  return { hash, gasUsed: r.gasUsed, block: r.blockNumber };
}

/** Approves the circles contract for `amount` USDT0 if the current allowance is lower. */
export async function ensureAllowance(wallet: Wallet, amount: bigint) {
  const have = await tokenAllowance(wallet.address);
  if (have >= amount) return null;
  return run(wallet, "approve", [dep().circles, amount], dep().token, erc20Abi);
}

export async function createCircle(wallet: Wallet, p: { contribution: bigint; bond: bigint; periodSecs: number; size: number; name: string }) {
  await ensureAllowance(wallet, p.bond);
  const res = await run(wallet, "createCircle", [dep().token, p.contribution, p.bond, BigInt(p.periodSecs), p.size, p.name]);
  const id = BigInt(await circleCount());
  return { ...res, id };
}

export async function joinCircle(wallet: Wallet, id: bigint, bond: bigint) {
  await ensureAllowance(wallet, bond);
  return run(wallet, "join", [id]);
}

export async function contribute(wallet: Wallet, id: bigint, amount: bigint) {
  await ensureAllowance(wallet, amount);
  return run(wallet, "contribute", [id]);
}

export async function closeRound(wallet: Wallet, id: bigint) {
  return run(wallet, "closeRound", [id]);
}

/** Returns what is left of a seat's bond to whoever posted it (the backer for a backed seat). */
export async function withdrawBond(wallet: Wallet, id: bigint, seat: number) {
  return run(wallet, "withdrawBond", [id, seat]);
}

/** The member agrees to be backed by `backer` (or clears it with null). No money moves. */
export async function nameBacker(wallet: Wallet, id: bigint, backer: Address | null) {
  return run(wallet, "nameBacker", [id, backer ?? ZERO]);
}

/** The named backer takes the next seat for `member` and posts the bond. */
export async function joinFor(wallet: Wallet, id: bigint, member: Address, bond: bigint) {
  await ensureAllowance(wallet, bond);
  return run(wallet, "joinFor", [id, member]);
}

/** Pays this round's share for `member` from the connected wallet. */
export async function contributeFor(wallet: Wallet, id: bigint, member: Address, amount: bigint) {
  await ensureAllowance(wallet, amount);
  return run(wallet, "contributeFor", [id, member]);
}

export const explorerTx = (hash: string) => (IS_LOCAL ? null : `${dep().explorer}/tx/${hash}`);

// ------------------------------------------------------------------ the chip, read live from the processor

export async function chipInfo() {
  const c = dep();
  const [info, owner] = await Promise.all([
    publicClient().readContract({ address: c.cpu, abi: circuitsAbi, functionName: "circuitInfo", args: [c.chipId] }),
    publicClient().readContract({ address: c.cpu, abi: circuitsAbi, functionName: "ownerOf", args: [c.chipId] }),
  ]);
  return { nIn: Number(info[0]), nOut: Number(info[1]), nState: Number(info[2]), gates: Number(info[3]), owner, cpu: c.cpu, chipId: c.chipId };
}

/** One beat of the real chip via eth_call: (state, input) -> (newState, outputs). Free, changes nothing. */
export async function chipStep(stateHex: Hex, input: number): Promise<{ state: Hex; outputs: number }> {
  const c = dep();
  const [ns, out] = await publicClient().readContract({
    address: c.cpu, abi: circuitsAbi, functionName: "step", args: [c.chipId, stateHex, `0x${input.toString(16).padStart(2, "0")}` as Hex],
  });
  const o = out.replace(/^0x/, "");
  return { state: ns as Hex, outputs: parseInt(o.slice(0, 2) || "0", 16) | (parseInt(o.slice(2, 4) || "0", 16) << 8) };
}
