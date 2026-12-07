#!/usr/bin/env bash
# X Layer mainnet deploy for Alajo: mints the 465 NAND + 24 LATCH components on the TapeOut processor, tapes out the
# Alajo chip and deploys AlajoCircles as a UUPS implementation behind an ERC1967 proxy (the app uses the proxy).
# Ownership goes to ALAJO_OWNER (default ALAJO_TREASURY) inside initialize; the deploying key never owns it.
# Upgrades are owner only and wait out a public 48 hour timelock (proposeUpgrade, then upgradeToAndCall). The key is read from the environment by the forge script and is never echoed,
# written to disk or passed on a command line.
#
#   export ALAJO_DEPLOYER_KEY=...        # funded with >= 0.01 OKB (measured need: contracts/ops/mainnet-estimate.json)
#   export ALAJO_TREASURY=0x...          # receives the 0.5% circle fee
#   export ALAJO_OWNER=0x...             # optional, defaults to ALAJO_TREASURY
#   contracts/ops/deploy-mainnet.sh                # simulation only against mainnet state, nothing is sent
#   ALAJO_MAINNET_YES=1 contracts/ops/deploy-mainnet.sh   # broadcasts for real
set -euo pipefail
set +x
cd "$(dirname "$0")/../.."
export PATH=$HOME/.foundry/bin:$PATH
RPC="${XLAYER_RPC:-https://rpc.xlayer.tech}"
: "${ALAJO_DEPLOYER_KEY:?set ALAJO_DEPLOYER_KEY in the environment}"
: "${ALAJO_TREASURY:?set ALAJO_TREASURY in the environment}"
export ALAJO_DEPLOYER_KEY ALAJO_TREASURY
export ALAJO_OWNER="${ALAJO_OWNER:-$ALAJO_TREASURY}"
export ALAJO_CPU="${ALAJO_CPU:-0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21}"
export ALAJO_FEE_BPS="${ALAJO_FEE_BPS:-50}"
export ALAJO_DEPLOY_NAME="${ALAJO_DEPLOY_NAME:-xlayer}"
chain=$(cast chain-id -r "$RPC")
[ "$chain" = "196" ] || { echo "expected X Layer mainnet (196), RPC reports $chain"; exit 1; }
args=(script script/Deploy.s.sol --rpc-url "$RPC" --slow)
if [ "${ALAJO_MAINNET_YES:-}" = "1" ]; then
  args+=(--broadcast)
  echo "broadcasting to X Layer mainnet"
else
  echo "simulation only (set ALAJO_MAINNET_YES=1 to broadcast)"
fi
( cd contracts && forge "${args[@]}" )
if [ "${ALAJO_MAINNET_YES:-}" = "1" ]; then
  d="contracts/deployments/$ALAJO_DEPLOY_NAME.json"
  echo "deployed: $(jq -c . "$d")"
  echo "proxy (app address): $(jq -r .proxy "$d")"
  echo "implementation:      $(jq -r .implementation "$d")"
  echo "chipId:              $(jq -r .chipId "$d")"
  echo "owner:               $(jq -r .owner "$d")"
  echo "on chain: owner=$(cast call "$(jq -r .proxy "$d")" 'owner()(address)' -r "$RPC") impl=$(cast call "$(jq -r .proxy "$d")" 'implementation()(address)' -r "$RPC")"
  echo "web env: NEXT_PUBLIC_ALAJO_NETWORK=xlayer NEXT_PUBLIC_ALAJO_CIRCLES=$(jq -r .circles "$d") NEXT_PUBLIC_ALAJO_CHIP_ID=$(jq -r .chipId "$d") NEXT_PUBLIC_ALAJO_TREASURY=$(jq -r .treasury "$d")"
fi
