// Exhaustive proof: the Alajo netlist equals the reference model on all 2^32 (state, input) pairs.
// The netlist is compiled into a bit-sliced evaluator (32 inputs per machine word) and every lane is
// compared with spec(). Work is split over worker threads by state range.
// Usage: node prove.mjs [workers]   (or ALAJO_PROVE_STATES=<n> to check the first n states only)
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { build, netlistHex, parseNetlist, checkWellFormed, N_IN, N_OUT, N_STATE } from "./alajo.mjs";
import { spec } from "./spec.mjs";
import os from "node:os";
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

function compile(els) {
  // signal 0 = 0, 1 = all ones, 2..9 inputs, then elements. LATCH output = state word.
  const lines = ["const w0 = 0, w1 = -1;"];
  for (let i = 0; i < N_IN; i++) lines.push(`const w${2 + i} = I[${i}];`);
  let sb = 0;
  els.forEach((e, k) => {
    const s = 2 + N_IN + k;
    lines.push(e.op === "nand" ? `const w${s} = ~(w${e.a} & w${e.b});` : `const w${s} = S[${sb++}];`);
  });
  sb = 0;
  els.forEach((e) => { if (e.op === "latch") lines.push(`NS[${sb++}] = w${e.d};`); });
  const last = 2 + N_IN + els.length;
  for (let i = 0; i < N_OUT; i++) lines.push(`O[${i}] = w${last - N_OUT + i};`);
  return new Function("I", "S", "NS", "O", lines.join("\n"));
}

const LANE = [0xaaaaaaaa | 0, 0xcccccccc | 0, 0xf0f0f0f0 | 0, 0xff00ff00 | 0, 0xffff0000 | 0];

function run(from, to, hex) {
  const els = parseNetlist(hex);
  const f = compile(els);
  const I = new Int32Array(N_IN), S = new Int32Array(N_STATE), NS = new Int32Array(N_STATE), O = new Int32Array(N_OUT);
  for (let i = 0; i < 5; i++) I[i] = LANE[i];
  let checked = 0;
  for (let st = from; st < to; st++) {
    for (let b = 0; b < N_STATE; b++) S[b] = (st >>> b) & 1 ? -1 : 0;
    for (let hi = 0; hi < 8; hi++) {
      for (let i = 0; i < 3; i++) I[5 + i] = (hi >>> i) & 1 ? -1 : 0;
      f(I, S, NS, O);
      for (let lane = 0; lane < 32; lane++) {
        const input = lane | (hi << 5);
        const want = spec(st, input);
        let gotS = 0, gotO = 0;
        for (let b = 0; b < N_STATE; b++) gotS |= ((NS[b] >>> lane) & 1) << b;
        for (let b = 0; b < N_OUT; b++) gotO |= ((O[b] >>> lane) & 1) << b;
        if ((gotS >>> 0) !== want.state || gotO !== want.out) {
          return { ok: false, checked, st, input, gotS: gotS >>> 0, gotO, want };
        }
      }
      checked += 32;
    }
  }
  return { ok: true, checked };
}

if (isMainThread) {
  const hex = netlistHex(build());
  checkWellFormed(parseNetlist(hex));
  const total = Number(process.env.ALAJO_PROVE_STATES || 2 ** N_STATE);
  const nW = Number(process.argv[2] || Math.max(1, os.cpus().length - 2));
  const chunk = Math.ceil(total / nW);
  const t0 = Date.now();
  const results = await Promise.all(
    Array.from({ length: nW }, (_, k) =>
      new Promise((res, rej) => {
        const w = new Worker(fileURLToPath(import.meta.url), { workerData: { from: k * chunk, to: Math.min(total, (k + 1) * chunk), hex } });
        w.on("message", res);
        w.on("error", rej);
      })
    )
  );
  const bad = results.find((r) => !r.ok);
  const checked = results.reduce((a, r) => a + r.checked, 0);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  if (bad) { console.error("MISMATCH", bad); process.exit(1); }
  if (total === 2 ** N_STATE) {
    const sha = createHash("sha256").update(Buffer.from(hex.slice(2), "hex")).digest("hex");
    const proof = { transitions: checked, states: total, inputs: 256, seconds: Number(secs), netlistSha256: sha, provedAt: new Date().toISOString() };
    writeFileSync(new URL("./proof.json", import.meta.url), JSON.stringify(proof, null, 2) + "\n");
  }
  console.log(`proved: ${checked.toLocaleString("en-US")} transitions match the model (${total.toLocaleString("en-US")} states x 256 inputs) in ${secs}s`);
} else {
  parentPort.postMessage(run(workerData.from, workerData.to, workerData.hex));
}
