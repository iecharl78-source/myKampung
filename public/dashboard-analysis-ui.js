// Papar analisis komuniti pada papan pemuka (contoh awal). Bar satu warna; nombor sentiasa dipaparkan di sebelah bar.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n||0).toLocaleString('ms-MY');
const rm=cents=>'RM '+(Number(cents||0)/100).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const tile=(label,value,detail)=>`<article class="analysis-tile"><span>${esc(label)}</span><strong>${esc(value)}</strong>${detail?`<small>${esc(detail)}</small>`:''}</article>`;

// Senarai bar mendatar: rows=[{label,value,detail}]; skala berkongsi nilai maksimum.
function bars(title,caption,rows){
 const max=Math.max(1,...rows.map(r=>r.value));
 const body=rows.length?rows.map(r=>`<li class="analysis-row" title="${esc(r.label)}: ${esc(num(r.value))}${r.detail?' — '+esc(r.detail):''}"><span class="analysis-label">${esc(r.label)}</span><span class="analysis-track" aria-hidden="true"><span class="analysis-bar" data-pct="${r.value?Math.max(2,Math.round(r.value/max*100)):0}"></span></span><span class="analysis-value"><b>${num(r.value)}</b>${r.detail?`<small>${esc(r.detail)}</small>`:''}</span></li>`).join(''):'<li class="hint">Tiada data.</li>';
 return `<section class="analysis-block"><h3>${esc(title)}</h3><p class="hint">${esc(caption)}</p><ol class="analysis-bars">${body}</ol></section>`;
}
const split=r=>`${num(r.heads)} ahli utama · ${num(r.family)} keluarga`;

export function renderAnalysis(container,a){
 if(!a){container.hidden=true;container.replaceChildren();return;}
 const total=a.people.heads+a.people.family,share=total?Math.round(a.aid.people/total*100):0;
 container.innerHTML=`<div class="analysis-head"><div><h2 id="home-analysis-title">Analisis komuniti</h2><p class="hint">Contoh awal ringkasan data · isi rumah aktif sahaja · orang yang telah meninggal dunia tidak dikira · data pada ${esc(a.asOf)}</p></div></div>
 <div class="analysis-tiles">
  ${tile('Jumlah penduduk',num(total),`${num(a.people.heads)} ahli utama · ${num(a.people.family)} keluarga`)}
  ${tile('Isi rumah aktif',num(a.households))}
  ${tile('Isi rumah menerima bantuan',num(a.aid.households),`${num(a.aid.records)} rekod bantuan direkodkan`)}
  ${tile('Individu menerima bantuan',num(a.aid.people),`kira-kira ${share}% penduduk · tidak termasuk bantuan isi rumah`)}
  ${tile('Jumlah nilai bantuan',rm(a.aid.totalCents),`Tahun ${a.aid.year}: ${rm(a.aid.yearCents)} · ${num(a.aid.yearHouseholds)} isi rumah`)}
  ${tile('Menerima bantuan agensi lain',num(a.aid.agencyHouseholds)+' isi rumah',a.aid.agencyMonthlyCents?`${rm(a.aid.agencyMonthlyCents)} sebulan`:'Amaun belum diisi')}
 </div>
 <div class="analysis-grid">
  ${bars('Penduduk mengikut umur','Ahli utama dan ahli keluarga, mengikut kumpulan umur.',a.age.map(r=>({label:r.label,value:r.heads+r.family,detail:split(r)})))}
  ${bars('Penduduk mengikut negeri','Ahli keluarga yang tinggal berasingan dikira mengikut negeri kediaman sendiri.',a.states.map(r=>({label:r.state,value:r.heads+r.family,detail:split(r)})))}
  ${bars('Isi rumah mengikut status Asnaf','Berdasarkan penilaian jawatankuasa pada profil isi rumah.',[['disahkan','Asnaf disahkan'],['siasat','Dalam siasatan'],['bukan','Bukan asnaf'],['belum','Belum dinilai']].map(([k,label])=>({label,value:a.asnaf[k]})))}
 </div>`;
 // CSP tidak membenarkan atribut style sebaris; lebar bar ditetapkan melalui CSSOM.
 for(const bar of container.querySelectorAll('.analysis-bar'))bar.style.width=bar.dataset.pct+'%';
 container.hidden=false;
}
