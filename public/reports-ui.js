import { malaysiaStates } from './address.js';

export function setupReports({api,showPanel,notice}) {
  const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let current=null,generation=0,showAll=false;const defaultHint=$('#report-form > .hint').textContent;
  // Lajur utama pada skrin supaya jadual muat tanpa skrol mendatar; cetakan dan CSV kekal semua lajur.
  const keyColumns={members:['id','name','status','phone','age','zoneCode','district','occupation','familyCount','aidCount'],family:['memberId','householdName','status','name','relationship','age','employmentStatus','educationLevel'],aid:['id','receivedDate','householdName','recipientName','title','provider','amount','quantity','unit'],asnaf:['id','name','zoneCode','asnafLabel','asnafCategories','householdConditions','guideLabel','averageIncome','reason'],acknowledgements:['id','householdName','title','receivedDate','amount','ackStatus','acknowledgedDate','evidence','followUp'],zones:['zoneCode','zoneName','householdCount','residentCount','asnafCount','needsReviewCount','unassessedCount','aidCount','aidAmount']};
  function resultsTable(report){
    const keys=new Set((keyColumns[report.filters.type]||[]).filter(k=>report.columns.some(c=>c.key===k))),compactable=keys.size>0&&report.columns.length>keys.size;
    const cls=c=>compactable&&!keys.has(c.key)?' class="report-col-extra"':'';
    const bar=compactable?`<div class="report-columns-bar"><span id="report-columns-note"></span><button type="button" class="secondary" id="report-columns-toggle"></button></div>`:'';
    return {html:bar+`<div class="table-wrap${compactable&&!showAll?' report-compact':''}" id="report-table-wrap"><table><thead><tr>${report.columns.map(c=>`<th${cls(c)}>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${report.rows.map(row=>`<tr>${report.columns.map(c=>`<td${cls(c)}>${esc(row[c.key])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,compactable,shown:keys.size,total:report.columns.length};
  }
  function syncColumns(info){
    const wrap=$('#report-table-wrap'),button=$('#report-columns-toggle');if(!wrap||!button)return;wrap.classList.toggle('report-compact',!showAll);
    button.textContent=showAll?'Papar lajur utama sahaja':`Papar semua lajur (${info.total})`;
    $('#report-columns-note').textContent=showAll?`Memaparkan semua ${info.total} lajur. Tatal ke kanan untuk melihat lajur lain.`:`Memaparkan ${info.shown} lajur utama daripada ${info.total}. Cetakan dan CSV mengandungi semua lajur.`;
    button.onclick=()=>{showAll=!showAll;syncColumns(info);};
  }
  $('#report-state').innerHTML='<option value="">Semua negeri</option>'+malaysiaStates.map(state=>`<option>${state}</option>`).join('');
  function clear() {generation++;current=null;$('#report-title').textContent='';$('#report-stamp').textContent='';$('#report-applied').textContent='';$('#report-results').replaceChildren();$('#report-summary').textContent='';$('#report-print').disabled=true;$('#report-export').disabled=true;}
  function filters() {return new URLSearchParams(new FormData($('#report-form')));}
  function updateType() {
    const zones=$('#report-form').elements.type.value==='zones',ack=$('#report-form').elements.type.value==='acknowledgements',aid=['aid','acknowledgements','zones'].includes($('#report-form').elements.type.value),asnaf=$('#report-form').elements.type.value==='asnaf';const state=$('#report-form').elements.asnafState;state.disabled=!asnaf;state.closest('label').hidden=!asnaf;if(!asnaf)state.value='all';
    for(const key of ['ackState','ackEvidence']){const input=$('#report-form').elements[key];input.disabled=!ack;input.closest('label').hidden=!ack;if(!ack)input.value='all';}
    $('#report-form > .hint').textContent=zones?'Ringkasan berdasarkan zon dan isi rumah semasa. Tarikh/kategori hanya menapis bantuan; bilangan isi rumah, penghuni dan status Asnaf (penilaian jawatankuasa) kekal berdasarkan rekod semasa. Status kediaman belum diketahui dikira berasingan.':ack?'Tarikh merujuk tarikh bantuan diterima. Penapis bukti hanya menilai pengakuan yang sepadan dengan butiran bantuan semasa; bukti terdahulu tidak dianggap bukti semasa.':asnaf?'Status Asnaf ialah penilaian jawatankuasa pada profil isi rumah. Lajur panduan had per kapita dikira menggunakan had semasa dan rekod rasmi; pendapatan kosong memerlukan semakan.':defaultHint;$('#report-form').elements.q.placeholder=zones?'Kod atau nama zon':ack?'Nama, bantuan, pemberi atau status pengakuan':asnaf?'Nama, telefon, alamat atau status Asnaf':'Nama, telefon, bantuan atau pemberi';
    for(const key of ['from','to','category']) {const input=$('#report-form').elements[key];input.disabled=!aid;input.closest('label').hidden=!aid;if(!aid)input.value='';}
    clear();
  }
  $('#report-form').elements.type.onchange=updateType;
  $('#report-form').addEventListener('input',clear);
  $('#nav-reports').onclick=()=>{showPanel('reports-panel');};
  $('#report-form').onsubmit=async event=>{
    event.preventDefault();clear();$('#report-error').textContent='';const params=filters(),ticket=generation;
    try {
      const report=await api('/api/reports?'+params);if(ticket!==generation)return;current={report,params};
      $('#report-title').textContent=report.title;
      $('#report-stamp').textContent='Dijana: '+new Date(report.generatedAt).toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'});
      const f=report.filters;
      $('#report-applied').textContent=`Status isi rumah: ${{active:'Aktif',inactive:'Tidak aktif',all:'Semua'}[f.status]} · Negeri: ${f.state||'Semua'} · Daerah: ${f.district||'Semua'} · Zon: ${f.zoneCode||'Semua'} · Carian: ${f.q||'Tiada'}${f.type==='asnaf'?` · Status Asnaf: ${{all:'Semua',disahkan:'Asnaf disahkan',siasat:'Asnaf dalam siasatan',bukan:'Bukan asnaf',belum:'Belum dinilai'}[f.asnafState]} · Had per kapita: kurang daripada RM${(report.asnaf.thresholdCents/100).toFixed(2)}`:''}${['aid','acknowledgements','zones'].includes(f.type)?` · Tarikh: ${f.from||'Awal'} hingga ${f.to||'Terkini'} · Kategori: ${f.category||'Semua'}`:''}${report.acknowledgements?` · Pengakuan: ${{all:'Semua',none:'Belum ada',current:'Direkodkan',stale:'Perlu baharu'}[f.ackState]} · Bukti semasa: ${{all:'Semua',with:'Ada lampiran',without:'Belum dilampirkan'}[f.ackEvidence]}`:''}`;
      $('#report-summary').textContent=`${report.total} ${report.zones?'kumpulan zon':'rekod'} · ${report.householdCount} isi rumah${report.zones?` · Penghuni diketahui tinggal bersama: ${report.zones.totals.residentCount} · Kediaman belum diketahui: ${report.zones.totals.unknownResidenceCount} · Asnaf disahkan: ${report.zones.totals.asnafCount} · Dalam siasatan: ${report.zones.totals.needsReviewCount} · Belum dinilai: ${report.zones.totals.unassessedCount} · Isi rumah belum berzon: ${report.zones.unassignedHouseholds} · ${report.zones.totals.aidCount} rekod bantuan`:''}${report.asnaf?` · Asnaf disahkan: ${report.asnaf.counts.disahkan} · Dalam siasatan: ${report.asnaf.counts.siasat} · Bukan asnaf: ${report.asnaf.counts.bukan} · Belum dinilai: ${report.asnaf.counts.belum}`:''}${report.acknowledgements?` · Belum ada pengakuan: ${report.acknowledgements.counts.none} · Direkodkan: ${report.acknowledgements.counts.current} · Perlu baharu: ${report.acknowledgements.counts.stale} · Pengakuan semasa tanpa bukti: ${report.acknowledgements.missingEvidence}`:''}${report.totalCents===null?'':` · Jumlah nilai RM ${(report.totalCents/100).toFixed(2)} (kuantiti barang tidak dijumlahkan)`}`;
      const table=resultsTable(report);
      $('#report-results').innerHTML=(report.total>report.rows.length?`<p class="warning">Paparan dan cetakan terhad kepada ${report.previewLimit} rekod pertama daripada ${report.total}. Eksport CSV untuk semua rekod sepadan.</p>`:'')+(report.rows.length?table.html:'<p class="empty">Tiada rekod sepadan dengan penapis ini.</p>');if(report.rows.length&&table.compactable)syncColumns(table);
    }catch(error){if(ticket===generation)$('#report-error').textContent=error.message;}
  };
  $('#report-form').addEventListener('form-idle',()=>{$('#report-export').disabled=!current;$('#report-print').disabled=!current;});
  $('#report-print').onclick=()=>{if(current){document.body.classList.add('printing-report');try{window.print();}finally{document.body.classList.remove('printing-report');}}};
  $('#report-export').onclick=async()=>{
    if(!current)return;const snapshot=current,params=new URLSearchParams(snapshot.params);params.set('format','csv');if(snapshot.report.asnaf)params.set('asnafSettingsUpdatedAt',snapshot.report.asnaf.settingsUpdatedAt);if(snapshot.report.acknowledgements)params.set('ackVersion',snapshot.report.acknowledgements.version);if(snapshot.report.zones)params.set('zoneVersion',snapshot.report.zones.version);const button=$('#report-export');button.disabled=true;button.textContent='Sedang mengeksport…';
    try {
      const response=await fetch('/api/reports?'+params);
      if(!response.ok){const result=await response.json();if(response.status===401)await api('/api/session');throw Error(result.error||'Eksport gagal.');}
      const blob=await response.blob();if(current!==snapshot)return;const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`myKampung-${params.get('type')}.csv`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);notice('CSV disediakan. Simpan fail yang mengandungi maklumat peribadi di lokasi selamat.');
    }catch(error){if(current===snapshot)notice(error.message);}finally{button.textContent='Muat turun CSV';button.disabled=!current;}
  };
  document.addEventListener('open-zone-report',()=>{if($('#nav-reports').hidden)return;$('#report-form').reset();$('#report-form').elements.type.value='zones';updateType();showPanel('reports-panel');});
  updateType();return {reset(){clear();$('#report-form').reset();updateType();$('#report-error').textContent='';$('#report-title').textContent='';$('#report-stamp').textContent='';$('#report-applied').textContent='';}};
}
