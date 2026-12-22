// ===== Tanda centang pada tombol saran yang sudah dipakai =====
(function(){const st=document.createElement('style');st.textContent=`.btn.applied{border-color:var(--c3)!important;color:var(--c3)!important;font-weight:600}
.btn.applied::before,.appl::before{content:"✓";display:inline-block;width:16px;height:16px;line-height:16px;text-align:center;border-radius:50%;background:var(--c3);color:#fff;font-size:10px;font-weight:700;margin-right:6px;vertical-align:1px}
.btn.applied::after{content:" · sudah dipakai";font-weight:400;opacity:.85}
.appl{display:inline-flex;align-items:center;color:var(--c3);font-weight:600;font-size:12px;white-space:nowrap}`;document.head.appendChild(st)})();
const APL={kv:null};
function aplEq(a,b,t){a=+a;b=+b;return isFinite(a)&&isFinite(b)&&Math.abs(a-b)<=(t||1e-6)*Math.max(1,Math.abs(b))}
function aplVal(id){const e=document.getElementById(id);return e?e.value:''}
const APLR=[
 ['#bclight',()=>typeof BC!=='undefined'&&CF&&CF.light&&BC.meth==='bin'&&!BC.fix&&BC.z0&&aplEq((BC.edges||[])[0],CF.light.tau)],
 ['button[data-hhfix]',()=>typeof BC!=='undefined'&&BC.meth==='mae'&&BC.ser==='amax'&&!BC.fix],
 ['[data-cn="0"]',()=>typeof CNV!=='undefined'&&CNV&&aplEq(aplVal('iCN'),Math.round(CNV.cn*10)/10)],
 ['[data-cn="1"]',()=>typeof CNV!=='undefined'&&CNV&&aplEq(aplVal('iCN'),Math.round(CNV.cn*10)/10)&&(!(CNV.a>0)||aplEq(aplVal('iA'),Math.round(CNV.a*100)/100))],
 ['[data-ct]',b=>{const [a,c,d]=b.dataset.ct.split(',');return [[a,'iCt'],[c,'iCp'],[d,'iF']].every(([v,id])=>v===undefined||v===''||aplEq(aplVal(id),v))}],
 ['#cnsend',()=>{const R=typeof CNC!=='undefined'?CNC:null;if(!R||!R.both)return false;const v=R.slope?R.tot.cns:R.tot.cn;return aplEq(aplVal('iCN'),+v.toFixed(1))}],
 ['button[data-sl]',b=>aplEq(aplVal('iS'),(+b.dataset.sl).toPrecision(4),1e-9)],
 ['#tpuse',()=>typeof HR!=='undefined'&&HR.curve&&aplVal('iHy')==='emp'&&+aplVal('iTd')===Math.max(1,Math.min(24,HR.Dmed))],
 ['#rivsend,#rivsend2',()=>{const N=typeof RIV!=='undefined'?RIV:null;if(!N)return false;const S=isFinite(N.Ste)?N.Ste:N.Sa,ok=(id,v,d)=>!isFinite(v)||aplEq(aplVal(id),+v.toFixed(d),1e-9);
  return ok('iA',N.A,2)&&ok('iL',N.L,2)&&ok('iLc',N.Lc,2)&&(!(isFinite(S)&&S>0)||aplEq(aplVal('iS'),S.toPrecision(4),1e-9))}],
 ['[data-mruse]',b=>aplVal('iM')===b.dataset.mruse],
 ['[data-tduse]',b=>+aplVal('iTd')===+b.dataset.tduse&&!['tani','scs2'].includes(aplVal('iHy'))]];
function aplSync(){APLR.forEach(([sel,fn])=>document.querySelectorAll(sel).forEach(b=>{let on=false;try{on=!!fn(b)}catch(_){}if(b.classList.contains('applied')!==on){b.classList.toggle('applied',on);b.setAttribute('aria-pressed',on?'true':'false');if(on)b.title='Saran ini sudah dipakai';else b.removeAttribute('title')}}));
 const kr=document.getElementById('kvres'),ok=APL.kv&&aplEq(aplVal('iCN'),+APL.kv.cn.toFixed(3),1e-4),ex=document.getElementById('kvapl');
 if(kr&&ok&&!ex)kr.insertAdjacentHTML('afterbegin',`<div class="ok" id="kvapl">Parameter terkalibrasi sudah dipakai di parameter tab 5 (CN ${f(APL.kv.cn,1)}${APL.kv.hss==='K'?'':APL.kv.hss==='S'?', tc diisi manual':', Ct terkalibrasi'}).</div>`);else if(ex&&!ok)ex.remove()}
let APLT=0;function aplRe(){clearTimeout(APLT);APLT=setTimeout(aplSync,30)}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#kvuse')&&typeof KV!=='undefined'&&KV.cn!=null)APL.kv={cn:KV.cn,hss:KV.hss}},true);
['click','change','input'].forEach(ev=>document.addEventListener(ev,aplRe));
new MutationObserver(aplRe).observe(document.body,{childList:true,subtree:true});aplRe();
