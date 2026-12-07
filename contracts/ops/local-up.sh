#!/usr/bin/env bash
# Local X Layer mainnet fork with Alajo: starts anvil on 8546, tapes out the chip on a real TapeOut processor,
# deploys AlajoCircles, and seeds three circles with real transactions.
# usage: XLAYER_RPC=https://rpc.xlayer.tech contracts/ops/local-up.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
export PATH=$HOME/.foundry/bin:$PATH
RPC=http://127.0.0.1:8546
if ! cast block-number -r $RPC >/dev/null 2>&1; then
  nohup anvil --fork-url "${XLAYER_RPC:-https://rpc.xlayer.tech}" --port 8546 --chain-id 196 --host 127.0.0.1 > contracts/ops/anvil.log 2>&1 &
  for i in $(seq 1 60); do cast block-number -r $RPC >/dev/null 2>&1 && break; sleep 1; done
fi
D=0xA1A1000000000000000000000000000000000D01   # local deployer, impersonated (no key)
cast rpc anvil_impersonateAccount $D -r $RPC >/dev/null
cast rpc anvil_setBalance $D 0x56BC75E2D63100000 -r $RPC >/dev/null
( cd contracts && ALAJO_CPU=0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21 ALAJO_TREASURY=0xA1A1000000000000000000000000000000007EA5 \
  ALAJO_FEE_BPS=50 ALAJO_DEPLOY_NAME=local forge script script/Deploy.s.sol --rpc-url $RPC --unlocked --sender $D --broadcast >/dev/null )
cp contracts/deployments/local.json packages/chain/src/data/local.json
( cd apps/web && ALAJO_RPC_URL=$RPC bun scripts/seed-local.ts )
echo "local fork ready: $(jq -c . contracts/deployments/local.json)"
