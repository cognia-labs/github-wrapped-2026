#!/bin/sh
# Subset both fonts to the characters the page uses. Rerun after changing any copy.
# Expects .cache/fonts/smiley/SmileySans-Oblique.ttf and .cache/fonts/noto/NotoSansSC.ttf; see the README for their sources.
set -e
sub() { uvx --from 'fonttools[woff]' pyftsubset "$1" --text-file=.cache/chars.txt --unicodes=U+20-7E --flavor=woff2 --layout-features='*' --output-file="$2" "$3"; }
# "Smiley" is a reserved font name, so the modified file keeps its copyright and licence but not that name.
cat public/index.html public/*.js > .cache/chars.txt
mkdir -p public/fonts
sub .cache/fonts/smiley/SmileySans-Oblique.ttf public/fonts/smiley.woff2 --name-IDs=0,13,14 &
sub .cache/fonts/noto/NotoSansSC.ttf public/fonts/noto.woff2 --name-IDs=0,1,2,4,6,13,14 &
wait; ls -la public/fonts
# The fonts are cached for a week, so their address changes with their content.
for f in smiley noto; do
  v=$(shasum public/fonts/$f.woff2 | cut -c1-8)
  F=$f V=$v perl -pi -e 's#/fonts/$ENV{F}\.woff2(\?v=[0-9a-f]+)?#/fonts/$ENV{F}.woff2?v=$ENV{V}#g' public/style.css public/index.html
done
