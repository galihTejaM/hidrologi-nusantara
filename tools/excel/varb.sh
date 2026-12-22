i=0
while IFS= read -r js; do i=$((i+1)); echo "== $js"
 (cd /tmp/pt && timeout 120 node xdata.js '{}' /tmp/xl/B$i.json "$js" | cut -c1-60)
 (cd /tmp/xl && node bangun.js B$i.json b$i.xlsx >/dev/null && rm -f out/b$i.xlsx && timeout 300 soffice --headless --calc --convert-to xlsx --outdir out b$i.xlsx >/dev/null 2>&1 && python3 ringkas.py out/b$i.xlsx && python3 cekuji.py out/b$i.xlsx B$i.json 2>/dev/null | head -1 && python3 cekda.py out/b$i.xlsx B$i.json)
done
