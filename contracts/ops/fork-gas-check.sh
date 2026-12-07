#!/usr/bin/env bash
# Day-1 check on a local X Layer mainnet fork (anvil --fork-url <X Layer RPC> --chain-id 196 --port 8546).
# Runs a five-seat circle through the real TapeOut processor and prints the gas of every call.
set -euo pipefail
R=${RPC:-http://127.0.0.1:8546}
U=0x779Ded0c9e1022225f8E0630b35a9b54bE713736   # USDT0 on X Layer, balances at slot 51
C=$(jq -r .circles contracts/deployments/local.json)
fund() { cast rpc anvil_impersonateAccount "$1" -r $R >/dev/null; cast rpc anvil_setBalance "$1" 0x8AC7230489E80000 -r $R >/dev/null;
  cast rpc anvil_setStorageAt $U "$(cast index address "$1" 51)" "$(cast to-uint256 1000000000)" -r $R >/dev/null; }
send() { local from=$1; shift; cast send --unlocked --from "$from" -r $R --json "$@" | jq -r '"\(.gasUsed) \(.status)"' | while read g s; do echo "$((g)) gas, status $((s))"; done; }
M=(); for i in 1 2 3 4 5; do M+=($(printf "0xa1a1%034x%02x" 0 $i)); fund ${M[$((i-1))]}; done
for m in "${M[@]}"; do send $m $U "approve(address,uint256)" $C 1000000000 >/dev/null; done
echo "create(5 seats, 10 USDT0, bond 10)  $(send ${M[0]} $C 'createCircle(address,uint128,uint128,uint64,uint8,string)' $U 10000000 10000000 86400 5 'Gas check')"
ID=$(cast call $C "circleCount()(uint256)" -r $R)
for k in 1 2 3; do echo "join seat $k  $(send ${M[$k]} $C 'join(uint256)' $ID)"; done
echo "join last seat (starts)  $(send ${M[4]} $C 'join(uint256)' $ID)"
for k in 0 1 2 3; do echo "contribute seat $k (one step)  $(send ${M[$k]} $C 'contribute(uint256)' $ID)"; done
echo "contribute seat 4 (step + close step + payout)  $(send ${M[4]} $C 'contribute(uint256)' $ID)"
# round 2: seat 2 misses, the round is closed after the due time
for k in 0 1 3 4; do send ${M[$k]} $C 'contribute(uint256)' $ID >/dev/null; done
cast rpc evm_increaseTime 86401 -r $R >/dev/null; cast rpc evm_mine -r $R >/dev/null
echo "closeRound with one miss (step + slash + payout)  $(send ${M[0]} $C 'closeRound(uint256)' $ID)"
echo "chip step, raw read: $(cast estimate $(jq -r .cpu contracts/deployments/local.json) 'step(uint256,bytes,bytes)' $(jq -r .chipId contracts/deployments/local.json) 0x000000 0x80 -r $R)"
