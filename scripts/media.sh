set -e
a=${1:?Envelope MP4 required}
b=${2:?Rose MP4 required}
mkdir -p public
ffmpeg -y -loglevel error -i "$a" -frames:v 1 -vf scale=810:1440 -quality 88 public/seal.webp
ffmpeg -y -loglevel error -ss 3.8 -i "$b" -frames:v 1 -quality 92 public/rose.webp
ffmpeg -y -loglevel error -ss 8.4 -i "$b" -frames:v 1 -quality 89 public/heart.webp
for spec in "360 640 20 25 light" "504 896 24 23 medium" "720 1280 24 25 high";do
set -- $spec
f="scale=$1:$2,setsar=1,fps=$3,format=yuv420p"
ffmpeg -y -loglevel error -i "$a" -i "$b" -filter_complex "[0:v]$f,fade=t=out:st=3.32:d=0.38[v];[1:v]$f,fade=t=in:st=0:d=0.38[w];[v][w]concat=n=2:v=1:a=0" -threads 4 -preset fast -g 8 -bf 0 -crf "$4" -movflags +faststart -an public/$5.mp4
done
