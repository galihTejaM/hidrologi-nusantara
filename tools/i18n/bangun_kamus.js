// Gabungkan tools/i18n/analisa_*.tsv (kunci<TAB>English<TAB>中文<TAB>日本語) menjadi www/data/i18n-analisa.js
const fs=require('fs'),path=require('path');const dir=__dirname,out={};let n=0,dup=[];
for(const f of fs.readdirSync(dir).filter(f=>/^analisa_.*\.tsv$/.test(f)).sort())
 for(const [i,l] of fs.readFileSync(path.join(dir,f),'utf8').split('\n').entries()){if(!l.trim()||l.startsWith('//'))continue;const c=l.split('\t');
  if(c.length!==4){console.error(f+':'+(i+1)+' kolom '+c.length+': '+l.slice(0,80));process.exitCode=1;continue}
  const k=c[0].trim();if(out[k])dup.push(k);out[k]=c.slice(1).map(s=>s.trim());n++;
  const h=s=>(s.match(/#/g)||[]).length;c.slice(1).forEach((s,j)=>{if(!/#\d/.test(s)&&h(s)&&h(s)!==h(k))console.error(f+':'+(i+1)+' jumlah # beda ['+j+']: '+k.slice(0,60))})}
fs.writeFileSync(path.join(dir,'../../www/data/i18n-analisa.js'),'// Dibuat oleh tools/i18n/bangun_kamus.js dari tools/i18n/analisa_*.tsv. Jangan diubah langsung.\nwindow.HIDRO_I18N_ANALISA='+JSON.stringify(out)+';\n');
console.log('entri',n,'unik',Object.keys(out).length,dup.length?'duplikat '+dup.length:'');
