#!/usr/bin/env bash
# all.sh <weights.bin> <streams> <row> <bench> <answers> [<older answers>] — README.md step 4 with other weights of the resonance network: their answers to every stream, then every
# candidate of every rule against its limits. The rules are run with the page's constants: where a line says "NOT in the page", put the choice there and run it again.
#   <streams> voice-rules/sets.py's, with posts; <row> readers.py's (fresh, turns, video), with posts from the first run on; <bench> net-bench folder with steady.json and .i16
#   <answers> a folder of these weights' own; <older answers>: that of other weights, for what does not depend on them (PITCH=<pitch weights> where there is none)
#   NOW=<now_sets.py's folder, with the posts of voice-rules/posts.mjs for choice-vowels>: also the rules of the value of now; without it they are left out
set -euo pipefail
cd "$(dirname "$0")/../.."
net=$1 out=$2 row=$3 bench=$4 raws=$5 older=${6:-} pitch=${PITCH:-public/pitch-net/pitch-c5.bin} dir=scripts/resonance-line
both() { nice -n 10 node --import ./scripts/session-oracle/lib/register.mjs "$dir/$1" --net="$net" --part=0/2 "${@:2}" & a=$!; nice -n 10 node --import ./scripts/session-oracle/lib/register.mjs "$dir/$1" --net="$net" --part=1/2 "${@:2}" & b=$!; wait $a; wait $b; }
mkdir -p "$raws/steady"; if [ -n "$older" ]; then cp -n "$older"/steady/*.posts.json "$raws/steady/"; cp -n "$older"/*.shipped.json "$raws/"; fi
both shipped.mjs --out="$out" --raws="$raws" --sets=reading,styles,creak,same,two,teacher
both raws.mjs --out="$out" --raws="$raws" --sets=reading,styles,creak,quiet,same,two,teacher,whisper
both steady.mjs --out="$row" --raws="$raws" --sets=fresh,turns,video --pitch="$pitch"
both steady.mjs --bench="$bench" --set=steady --raws="$raws/steady" --pitch="$pitch"
for r in old broken whisper held catching; do echo; echo "== $r"; node $dir/rules.mjs --net="$net" --rule=$r --out="$out" --raws="$raws" --steady="$raws/steady"; done
echo; echo "== creak"; node $dir/creak.mjs --net="$net" --out="$out" --raws="$raws"
row() { echo; echo "== $1"; node $dir/row.mjs --net="$net" --rule=$1 --out="$out" --raws="$raws" --steady="$raws/steady" --row="$row"; }
row return
if [ -n "${NOW:-}" ]; then
  both steady.mjs --out="$NOW" --raws="$raws" --sets=choice-words,choice-vowels --pitch="$pitch"
  both shipped.mjs --out="$NOW" --raws="$raws" --sets=choice-vowels
  for r in says held; do echo; echo "== $r"; node $dir/now.mjs --net="$net" --rule=$r --sets="$NOW" --name=choice --raws="$raws" --own="$raws" --out="$out" --row="$row" --steady="$raws/steady"; done
fi
for r in dim unread step start words talk; do row $r; done
