set -u
i=0
while IFS= read -r js; do i=$((i+1)); echo "== $js"
 (cd /tmp/pt && timeout 90 node xdata.js "$js" /tmp/xl/D$i.json >/dev/null) || { echo gagal ambil; continue; }
 (cd /tmp/xl && node bangun.js D$i.json v$i.xlsx >/dev/null && rm -f out/v$i.xlsx && timeout 180 soffice --headless --calc --convert-to xlsx --outdir out v$i.xlsx >/dev/null 2>&1 && python3 ringkas.py out/v$i.xlsx)
done
