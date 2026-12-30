#!/bin/bash
# Assemble the six new Backline rehearsal mixes from the R13 performances.
set -eu
dir=sonoris/tour/backline
for drums in jax rook blitz; do
  for guitar in vix sable iris lux; do
    if [[ $drums != blitz && $guitar != lux ]]; then continue; fi
    kit=$drums; rhythm=$guitar; file=backline-$drums-$guitar
    if [[ $drums == jax ]]; then kit=drums; fi
    if [[ $guitar == vix ]]; then rhythm=guitars; file=backline-$drums; fi
    ffmpeg -loglevel error -y -i "$dir/$rhythm.ogg" -i "$dir/$kit.ogg" -i "$dir/bass.ogg" -i "$dir/lead.ogg" -filter_complex 'amix=inputs=4:duration=shortest:normalize=0,alimiter=level=false:latency=true' -t 80 -b:a 128k "assets/music/$file.mp3"
  done
done
