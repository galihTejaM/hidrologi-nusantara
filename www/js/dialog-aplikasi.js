// ===== Jendela dan notifikasi bergaya aplikasi =====
// Pengganti alert/confirm/prompt bawaan peramban: jendela bawaan berjudul "aplikasi-hidrologi.web.app says",
// tidak mengikuti tema, bahasa, maupun bentuk aplikasi. Gayanya mengikuti jendela "Hapus proyek ini?" (#hpdlg)
// dan notifikasi #hptoast yang sudah ada.
//   HidroDialog.kabar(teks)               notifikasi singkat, hilang sendiri (pengganti alert)
//   HidroDialog.tanya(teks,{ok,bahaya})   Promise<boolean> (pengganti confirm)
//   HidroDialog.isian(teks,awal,{ok})     Promise<string|null>, teks dirapikan, kosong = null (pengganti prompt)
// Batal, Esc, ketuk di luar jendela, dan tombol kembali Android (lewat riwayat, seperti layar penuh) = batal.
(function(){
'use strict';
const T=(s,v)=>window.T?window.T(s,v):s;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IK={hapus:'<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6.5 7l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-12M10 11v6M14 11v6"/>',
 tanya:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.6M12 16.8v.4"/>',
 nama:'<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M13.5 8.5l2 2"/>'};
let d=null,jalan=null,abaikan=false,antre=Promise.resolve();

function kabar(m){let t=document.getElementById('hptoast');if(!t){t=document.createElement('div');t.id='hptoast';t.setAttribute('role','status');document.body.appendChild(t)}
 t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),4500)}

function siapkan(){if(d)return d;d=document.createElement('dialog');d.id='apdlg';d.setAttribute('aria-labelledby','apdt');document.body.appendChild(d);
 d.addEventListener('submit',e=>{e.preventDefault();if(!jalan)return;const i=d.querySelector('#apdi');if(i&&!i.value.trim()){i.focus();return}selesai(i?i.value.trim():true)});
 d.addEventListener('click',e=>{if(!jalan)return;if(e.target===d||e.target.closest('[data-apd="batal"]'))selesai(null)});
 d.addEventListener('cancel',e=>{e.preventDefault();if(jalan)selesai(null)});
 d.addEventListener('input',e=>{if(e.target.id==='apdi')d.querySelector('[data-apd="ok"]').disabled=!e.target.value.trim()});
 return d}

// dari riwayat (tombol kembali Android/peramban): jendela ini yang ditutup, pendengar lain (layar penuh, peta) tidak ikut
addEventListener('popstate',e=>{if(abaikan){abaikan=false;e.stopImmediatePropagation();return}if(jalan){e.stopImmediatePropagation();selesai(null,true)}},true);

function selesai(v,dariRiwayat){const j=jalan;if(!j)return;jalan=null;try{d.close()}catch(_){d.removeAttribute('open')}
 if(!dariRiwayat&&history.state&&history.state.apd){abaikan=true;history.back();setTimeout(()=>{abaikan=false},400)}
 if(j.fokus&&j.fokus.isConnected)try{j.fokus.focus({preventScroll:true})}catch(_){}
 j.r(j.isian?(typeof v==='string'?v:null):v===true)}

function buka(o){return new Promise(r=>{siapkan();const isian=o.isian!=null,bahaya=!!o.bahaya;
 jalan={r,isian,fokus:document.activeElement};
 d.className=bahaya?'apb':'';d.setAttribute('role',isian?'dialog':'alertdialog');
 d.innerHTML=`<form method="dialog" class="hpf apf" novalidate><div class="hpic apic" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IK[isian?'nama':bahaya?'hapus':'tanya']}</svg></div>
 ${isian?`<label class="apl" for="apdi"><span id="apdt" class="apt">${esc(o.teks)}</span><input id="apdi" type="text" autocomplete="off" enterkeyhint="done" value="${esc(o.isian)}"></label>`:`<p id="apdt" class="apt">${esc(o.teks)}</p>`}
 <div class="hpb"><button type="button" class="btn hpc" data-apd="batal">${esc(T('Batal'))}</button><button type="submit" class="btn ${bahaya?'hpd':'pri'} apok" data-apd="ok"${isian&&!String(o.isian).trim()?' disabled':''}>${esc(o.ok||T(isian?'Simpan':'Lanjut'))}</button></div></form>`;
 try{d.showModal()}catch(_){d.setAttribute('open','')}
 try{history.pushState(Object.assign({},history.state,{apd:1}),'')}catch(_){}
 const i=d.querySelector('#apdi');
 // tombol yang aman lebih dulu: Batal bila menghapus; isian langsung siap diketik
 setTimeout(()=>{if(!jalan)return;if(i){i.focus();i.select()}else d.querySelector(bahaya?'[data-apd="batal"]':'[data-apd="ok"]').focus()},60)})}

// satu jendela pada satu waktu: permintaan berikutnya menunggu jendela sebelumnya selesai
function antrekan(o){const p=antre.then(()=>buka(o));antre=p.catch(()=>{});return p}
const tanya=(teks,o)=>antrekan(Object.assign({},o,{teks:String(teks)}));
const isian=(teks,awal,o)=>antrekan(Object.assign({},o,{teks:String(teks),isian:awal==null?'':String(awal)}));

window.HidroDialog={kabar,tanya,isian};
})();
