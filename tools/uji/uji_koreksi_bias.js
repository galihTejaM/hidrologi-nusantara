const puppeteer=require('puppeteer-core');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:'new'});const pg=await b.newPage();await pg.evaluateOnNewDocument(()=>sessionStorage.setItem('hidro-contoh','1'));await pg.goto('http://127.0.0.1:8777/index.html',{waitUntil:'load'});await pg.waitForFunction(()=>!document.getElementById('boot'));await sleep(1500);
 const out=await pg.evaluate(()=>{const res={};const T=R.T;const pick=r=>[2,5,10,25,50,100].map(t=>r.gumbel[T.indexOf(t)]);
  BC.use=false;bcCompute();refreshAll();res.raw={gum:pick(R),lp3:[2,25,100].map(t=>R.lp3[T.indexOf(t)]),Qp:[LAST.mS,LAST.mN,LAST.mI,LAST.mK].map(v=>+v.toFixed(1)),P24:+LAST.P24.toFixed(1),meth:$('#iM').value,Tk:LAST.Tk};
  res.lr=CF&&CF.lr;res.m=CF&&CF.m&&{n:CF.m.n,r:+CF.m.r.toFixed(3),pb:+CF.m.pb.toFixed(1),kge:+CF.m.kge.toFixed(3),ratio:+CF.ratio.toFixed(3)};
  for(const [m,mode,ser] of [['rasio','global','harian'],['rasio','monthly','harian'],['mae','global','harian'],['mae','global','amax'],['bin','global','harian'],['qm','global','harian']]){BC.use=true;BC.meth=m;BC.mode=mode;BC.ser=ser;bcCompute();refreshAll();const v=validity();
   res[m+'/'+mode+'/'+ser]={k:+CF.glob.toFixed(3),bins:CF.bins&&CF.bins.ks.map(x=>+x.toFixed(2)),qmTop:CF.qm&&+CF.qm.rt.toFixed(3),st:v&&v.st,gum:pick(R),Qp:[LAST.mS,LAST.mN,LAST.mI,LAST.mK].map(v=>+v.toFixed(1)),P24:+LAST.P24.toFixed(1)}}
  // lag check
  BC.use=false;bcCompute();const sel=GSALL.filter(s=>!BC.off[s.name]);res.lags=[-2,-1,0,1,2].map(l=>{const m=met(pairs(sel,l));return [l,m&&+m.r.toFixed(3),m&&m.csi.toFixed(3)]});
  // station vs GPM annual max comparison
  const p=pairs(sel,0),by={};p.t.forEach((t,i)=>{const y=yrOf(t);const e=by[y]=by[y]||{o:0,g:0,n:0};e.n++;e.o=Math.max(e.o,p.o[i]);e.g=Math.max(e.g,p.g[i])});res.amax=Object.entries(by).filter(([y,e])=>e.n>=250).map(([y,e])=>[+y,+e.o.toFixed(1),+e.g.toFixed(1)]);
  res.nst=sel.length;res.stNames=sel.map(s=>s.name);res.AW=!!AW;
  return res});
 console.log(JSON.stringify(out,null,0).replace(/\],"/g,'],\n"').replace(/\},"/g,'},\n"'));await b.close()})();
