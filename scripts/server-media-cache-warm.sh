#!/bin/bash
# Fill the KakiNotes photo disk cache (/mnt/sdcard/kakinotes-media) by requesting,
# as an anonymous reader, every photo on every published story in the sitemap.
# Anonymous, so the app only ever caches what the public may see.
# One request at a time; pauses at >=92 C, resumes at <=85 C.
#
# Runs ON KakiHub-Server, never on the Mac. Installed there as /root/media-warm/warm.sh;
# start it detached so it survives SSH disconnects:
#   systemd-run --unit=kakinotes-media-warm --nice=10 --collect /root/media-warm/warm.sh
# Progress: /root/media-warm/warm.log. First run (2026-12-07): 908 photos, 129 stories,
# about 2 h 17 min, 505 MB. See docs/architecture.md, "Hosting (KakiHub-Server)".
BASE=http://127.0.0.1:3200
DIR=/root/media-warm
LOG=$DIR/warm.log
temp() { cat /sys/class/thermal/thermal_zone0/temp; }
cool() {
  local t; t=$(temp)
  if [ "$t" -ge 92000 ]; then
    echo "$(date +%T) paused at $((t/1000))C" >> $LOG
    while [ "$(temp)" -gt 85000 ]; do sleep 20; done
    echo "$(date +%T) resumed at $(($(temp)/1000))C" >> $LOG
  fi
}
: > $LOG
curl -s $BASE/sitemap.xml | grep -o "<loc>[^<]*/stories/[^<]*</loc>" | sed "s/<[^>]*>//g; s#https://notes.kakihub.my##" > $DIR/stories.txt
: > $DIR/ids.raw
while read -r s; do
  curl -s "$BASE$s" | grep -o "/media/[0-9a-f-]\{36\}" >> $DIR/ids.raw
  sleep 1
done < $DIR/stories.txt
curl -s $BASE/stories | grep -o "/media/[0-9a-f-]\{36\}" >> $DIR/ids.raw
sort -u $DIR/ids.raw | sed "s#/media/##" > $DIR/ids.txt
total=$(wc -l < $DIR/ids.txt)
echo "$(date +%T) $(wc -l < $DIR/stories.txt) stories, $total photos, 3 sizes each" >> $LOG
n=0; hit=0; miss=0; fail=0
while read -r id; do
  n=$((n+1))
  for q in "" "?w=640" "?w=1080"; do
    cool
    r=$(curl -s -o /dev/null -m 60 -D - "$BASE/media/$id$q" | tr -d "\r" | awk "/^HTTP/{c=\$2} tolower(\$1)==\"x-media-cache:\"{m=\$2} END{print c\" \"m}")
    case "$r" in
      "200 hit") hit=$((hit+1));;
      "200 miss") miss=$((miss+1)); sleep 1;;
      *) fail=$((fail+1)); echo "$(date +%T) $id$q -> $r" >> $LOG;;
    esac
  done
  [ $((n % 25)) -eq 0 ] && echo "$(date +%T) $n/$total photos  fetched $miss  already-cached $hit  failed $fail  $(($(temp)/1000))C  $(du -sh /mnt/sdcard/kakinotes-media | cut -f1)" >> $LOG
done < $DIR/ids.txt
echo "$(date +%T) DONE $n/$total photos  fetched $miss  already-cached $hit  failed $fail  $(du -sh /mnt/sdcard/kakinotes-media | cut -f1)" >> $LOG
