// ===== Tata letak: Karakteristik DAS (A, L, S, Lc, CN) diisi di tab 3, bukan di tab 5 =====
// Dulu isian ini, kalkulator kemiringan, "Informasi dari peta: KMZ dan DEM", dan tabel CN ada di 5.1, padahal nilai yang sama
// sudah dihitung di tab 3 (Analisis DAS dari KMZ dan DEM, Tutupan lahan dan CN). Kini isian dipindah utuh (id tetap sama,
// jadi hitungan, simpan pekerjaan, Excel, laporan tidak berubah) ke kartu "Parameter DAS" di tab 3.
// Des 2026: tabel sub-DAS (#sbbox, dulu kartu Model sub-DAS di tab 6) dan hidrograf gabungannya (#sbhasil) ada di kartu yang sama; nilai DAS utuh dilipat.
// CN (Des 2026): diisi di kartu Nilai CN (3.2). Tab 5 bagian 1 hanya menampilkan ringkasan nilai yang dipakai, dengan tombol menuju kartu itu.
(function(){
'use strict';
const $i=id=>document.getElementById(id);
const p2=$i('p2'),p6=$i('p6'),iA=$i('iA');if(!p2||!p6||!iA)return;
const sec=iA.closest('section.dsec'),dg=sec&&sec.querySelector('.dg');if(!sec||!dg)return;
const card=document.createElement('div');card.className='card';card.id='dasbox';
card.innerHTML='<h2>Parameter DAS</h2><div class="sub kk">Debit banjir dihitung per sub-DAS dari nilai pada tabel ini.</div>';
const lip=(id,judul,isi)=>{const d=document.createElement('details');d.className='lip';d.id=id;d.innerHTML=`<summary>${judul}</summary><div></div>`;d.lastChild.append(...isi);return d};
const sb=$i('sbbox')||Object.assign(document.createElement('div'),{id:'sbbox'}),gr=document.createElement('details');gr.className='lip';gr.id='sbhasil';gr.hidden=true;
const note=document.createElement('div');note.className='sm mt';note.id='dasnote';note.textContent='Nilai contoh Way Apu: S = 0,00971 menggunakan perkiraan elevasi 520 / 312 / 96 m dari nilai Z ruas sungai KMZ. Ganti dengan data DAS Anda.';
// λ, kedap air, dan batas AWC berlaku untuk semua sub-DAS, jadi dipisah dari nilai DAS utuh
const dk=document.createElement('div');dk.className='dg';['iLam','iImp','iAwc'].forEach(k=>{const e=$i(k),w=e&&e.closest('.fld');if(w)dk.appendChild(w)});
const utuh=lip('dasutuh','Nilai DAS utuh (pembanding)',[dg,note]);
card.append(sb,gr,utuh,lip('dashilang','Kehilangan hujan: λ, kedap air, AWC',[dk]));
card.insertAdjacentHTML('beforeend',rinci('<b>Rumus:</b> penelusuran Muskingum (McCarthy, 1938; Chow dkk., 1988): O₂ = C₀I₂ + C₁I₁ + C₂O₁ dengan Δt = 1 jam; alur dibagi beberapa ruas bila 2KX &gt; Δt. Muskingum-Cunge (Cunge, 1969; Ponce, 1989) menghitung K = Δx/c dan X = ½[1 − Qr/(T·S₀·c·Δx)] dari penampang sungai.','<b>Nilai awal:</b> A dari peta sub-DAS; L, Lc, dan S diukur dari DEM, atau dari sungai dan batas sub-DAS bila DEM belum ada. Lr adalah jarak menyusuri sungai dari sub-DAS ke titik tinjau.','<b>Catatan:</b> hujan rencana sama di semua sub-DAS, dan aliran dasar ditambahkan sekali pada hidrograf gabungan.'));

// Isian CN dan kalkulator tabel CN menjadi panel #cnman, dipasang cn-kartu.js di kartu Nilai CN (3.2); di sini hanya tampil nilainya (#cnlihat)
const man=document.createElement('div');man.id='cnman';const kf=card.querySelector('#iCN').closest('.fld'),kc=document.createElement('span');kc.id='cnket';kc.style.display='block';kc.setAttribute('role','status');(kf.querySelector('small')||kf).appendChild(kc);// CN DAS vs CN sub-DAS; di dalam <small> karena .fld hanya punya 3 baris grid
const kl=document.createElement('div');kl.className='fld';kl.innerHTML='<span class="cnlb">Curve Number</span><b id="cnlihat" class="cnv notr"></b><small>Diisi di kartu Nilai CN</small>';kf.replaceWith(kl);man.appendChild(kf);
const sl=$i('slbox');if(sl)dg.after(sl);
const cn=$i('cnbox');if(cn){cn.classList.remove('card');cn.classList.add('slb');man.appendChild(cn)}
const ri=$i('rivinfo');if(ri)ri.remove();// salinan tabel 3.2, tidak perlu lagi
// ringkasan di tab 5 bagian 1
const sm=document.createElement('div');sm.id='das5';sm.className='das5';sec.appendChild(sm);
const st=document.createElement('style');st.textContent='.das5{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;font-size:13px}.das5 b{font-weight:700}.das5 .btn{padding:2px 10px!important;font-size:12px!important;margin:0!important}#dasbox .slb{margin-top:12px}';document.head.appendChild(st);
const v=id=>{const e=$i(id);return e&&e.value!==''?+e.value:NaN},g=(x,d)=>isFinite(x)?f(x,d):'-';
function ringkas(){const n=noJ(6,'Parameter DAS','3.3');
 const h=`<span>A <b>${g(v('iA'),2)} km²</b></span><span>L <b>${g(v('iL'),2)} km</b></span><span>S <b>${g(v('iS'),5)} m/m</b></span><span>Lc <b>${g(v('iLc'),2)} km</b></span><span>CN <b>${typeof HidroCnKartu!=='undefined'?HidroCnKartu.nilai():g(v('iCN'),1)}</b></span>${(()=>{const K=typeof lossK==='function'?lossK():null;if(!K)return '';return (K.lam!==0.2?`<span>λ <b>${g(K.lam,2)}</b></span>`:'')+(K.imp>0?`<span>kedap air <b>${g(K.imp,1)}%</b></span>`:'')+(isFinite(K.awc)?`<span>AWC <b>${g(K.awc,0)} mm</b></span>`:'')})()}<span><span>Diisi di</span> <span class="notr">${n}</span></span>`;
 if(sm.__h!==h){sm.__h=h;sm.innerHTML=h}
 const cl=$i('cnlihat'),cv=typeof HidroCnKartu!=='undefined'?HidroCnKartu.nilai():g(v('iCN'),1);if(cl&&cl.textContent!==cv)cl.textContent=cv;
 const k=typeof HidroCnSub!=='undefined'?HidroCnSub.ket():'';if(kc.__h!==k){kc.__h=k;kc.innerHTML=k}}
const sub=sec.querySelector(':scope > .sm');if(sub)sub.textContent='Dari tab 3 (DAS & hujan wilayah). Nilai di bawah digunakan semua HSS.';
// pasang kartu di tab 3; p6 dibangun ulang lewat innerHTML oleh pgRender, jadi kartu dititipkan sementara lalu dikembalikan
const titip=document.createElement('div');titip.hidden=true;document.body.appendChild(titip);titip.appendChild(man);
function pasang(){if(card.parentNode!==p6){p6.appendChild(card);try{flowFix(6)}catch(_){}}}
if(typeof window.pgRender==='function'){const asli=window.pgRender;window.pgRender=function(){titip.appendChild(card);try{return asli.apply(this,arguments)}finally{pasang()}}}
pasang();
// hitung ulang saat isian diubah (dulu ditangani pendengar #p2)
let tc=0;const run=()=>{clearTimeout(tc);tc=0;calc();ringkas()};
[card,man].forEach(w=>{w.addEventListener('input',e=>{if(e.target.closest('#cnbox,#alurbox,#sbbox,#sbhasil'))return;clearTimeout(tc);tc=setTimeout(run,180);if(['eH','eM','eD','iL'].includes(e.target.id))slCalc()});
w.addEventListener('change',e=>{if(e.target.closest('#cnbox,#alurbox,#sbbox,#sbhasil'))return;if(tc)run()})});
card.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button[data-sl]');if(b){$i('iS').value=(+b.dataset.sl).toPrecision(4);calc();slCalc();ringkas()}});
const flush=window.calcFlush;window.calcFlush=()=>{if(tc)run();if(typeof flush==='function')flush()};
const asliCalc=window.calc;if(typeof asliCalc==='function')window.calc=function(){const r=asliCalc.apply(this,arguments);try{ringkas()}catch(_){}return r};
document.addEventListener('change',e=>{if(['iA','iL','iS','iLc','iCN','iLam','iImp','iAwc'].includes(e.target.id))ringkas()});
ringkas();
})();
