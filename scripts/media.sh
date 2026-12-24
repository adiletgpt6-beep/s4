#!/bin/bash
# The two films, their first pictures and the light sounds, in the sizes which src/lib/early.ts and
# src/lib/supplies.ts choose from. Needs FFmpeg (libx264, libopus) and Python with Pillow (AVIF).
#
#   git show 0d7f079:public/high.mp4 > story.mp4     # envelope and love story in one film, 720 x 1280
#   bash scripts/media.sh envelope.mp4 story.mp4     # envelope.mp4: the original clip, 1080 x 1920
#
# About ten minutes on four cores; PRESET=ultrafast for a quick trial.
set -e
envelope=${1:?the clip of the envelope}
story=${2:?the film with the love story}
work=$(mktemp -d)
out=${OUT:-public}
mkdir -p "$out/film" "$out/lean"
even="setsar=1,format=yuv420p"
quiet="ffmpeg -y -loglevel error"

# The opening: the envelope, and from 3.7 s on the first second of the story (START in useOpening.ts).
$quiet -i "$envelope" -ss 3.7 -t 1 -i "$story" -filter_complex \
  "[0:v]setpts=PTS-STARTPTS,fps=30,trim=0:3.7,setpts=PTS-STARTPTS,scale=1080:1920,fade=t=out:st=3.32:d=0.38,$even[a];
   [1:v]setpts=PTS-STARTPTS,fps=30,scale=1080:1920:flags=lanczos,$even[b];[a][b]concat=n=2:v=1:a=0" \
  -c:v libx264 -preset ultrafast -qp 4 "$work/open.mp4"
# The story goes on where the opening has stopped (STORY in useStory.ts).
$quiet -i "$story" -vf "trim=start_frame=109,setpts=PTS-STARTPTS,$even" -c:v libx264 -preset ultrafast -qp 0 "$work/story.mp4"

# No more than four reference frames: every phone can decode that. The story is turned back and
# forth by a finger, so it has a key frame every eight pictures.
film() { # name number width height quality rate, then what is special about it
  $quiet -i "$work/$1.mp4" -an -vf "fps=$6,scale=$3:$4:flags=lanczos,$even" -c:v libx264 -profile:v high \
    -preset "${PRESET:-veryslow}" -refs 4 -crf "$5" "${@:7}" -movflags +faststart "$out/film/$1-$2.mp4"
}
open="-g 300 -bf 3 -t 4.6"
tale="-g 8 -bf 0 -frames:v 169"
film open 1 396 704 32 30 $open &
film open 2 540 960 28 30 $open &
film open 3 720 1280 27 30 $open &
wait
film open 4 1080 1920 28 30 $open &
film story 1 396 704 32 24 $tale &
film story 2 540 960 30 24 $tale &
film story 3 720 1280 29 24 $tale &
wait

$quiet -i "$envelope" -frames:v 1 "$work/seal.png"
$quiet -i "$work/story.mp4" -frames:v 1 "$work/story.png"
[ "$out" != public ] || python3 "$(dirname "$0")/images.py" "$work/seal.png" "$work/story.png"

# The song for slow networks. Its loop points are the same as in song.m4a (Music.tsx).
$quiet -i public/song.m4a -c:a libopus -b:a 40k "$out/lean/song.opus"
rm -r "$work"
