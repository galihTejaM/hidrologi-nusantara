// Angka/status besar di kotak ringkas (.k b) dikecilkan otomatis bila satu kata lebih lebar dari kotak,
// misalnya "CONDITIONALLY VALID" (English) di layar HP. Batas bawah 12px; bila masih tidak muat, kata dipenggal.
(function(){if(!('ResizeObserver' in window))return;
 const fit=b=>{const w=b.clientWidth;if(!w||+b.dataset.fw===w)return;b.dataset.fw=w;b.style.fontSize='';b.style.overflowWrap='';
  let fs=parseFloat(getComputedStyle(b).fontSize),n=0;while(b.scrollWidth>b.clientWidth+1&&fs>12&&n<12){fs=Math.max(12,fs-1);b.style.fontSize=fs+'px';n++}
  if(b.scrollWidth>b.clientWidth+1)b.style.overflowWrap='anywhere'};
 const ro=new ResizeObserver(es=>es.forEach(e=>fit(e.target))),seen=new WeakSet();
 const scan=()=>document.querySelectorAll('.k b').forEach(b=>{if(seen.has(b)){if(b.dataset.ft!==b.textContent){b.dataset.ft=b.textContent;delete b.dataset.fw;fit(b)}return}seen.add(b);b.dataset.ft=b.textContent;ro.observe(b)});
 let q=0;new MutationObserver(()=>{if(!q){q=1;requestAnimationFrame(()=>{q=0;scan()})}}).observe(document.body,{childList:true,subtree:true,characterData:true});scan()})();
