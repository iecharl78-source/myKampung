// Antara muka agihan bantuan: senarai agihan, pilih penerima, kelulusan JK, rekod penerimaan dan cetakan.
import {todayInMalaysia} from './age.js';
import {renderInviteCard,imagesReady} from './aid-card-ui.js';
import {createPager} from './table-pager.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rm=value=>value===null||value===undefined?'—':'RM '+Number(value).toFixed(2);
// Panduan kiraan had per kapita (bukan keputusan Asnaf).
const guideLabels={asnaf:'Bawah had',not_asnaf:'Atas had',incomplete:'Belum lengkap'};
const statusStates={draft:'',submitted:'pending',approved:'approved',completed:'approved',cancelled:'rejected'};
const date=value=>value?value.split('-').reverse().join('/'):'—';
const columns=['Ketua keluarga','No KP','No HP','Umur','Pekerjaan','Pendapatan isi rumah','Per kapita','Bil anak','Anak sekolah','Status Asnaf','Keadaan','Borang','OKU','Agensi lain','Bil terima bantuan','Tarikh akhir terima'];
const lockIcon='<svg class="lock-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const statusPill=c=>`<span class="status-pill" data-state="${statusStates[c.status]}" ${c.locked?'title="Agihan selesai dan dikunci"':''}>${c.locked?lockIcon+' ':''}${esc(c.statusLabel)}</span>`;
const docKinds={delivery:'Delivery Order / dokumen terima barang',signed:'Senarai penerima bertandatangan'};
const longDate=value=>{if(!value)return '—';const d=new Date(value+'T00:00:00');return `${date(value)} (${d.toLocaleDateString('ms-MY',{weekday:'long'})})`;};
function fileData(file){return new Promise((resolve,reject)=>{if(!file||!file.size||file.size>5*1024*1024)return reject(Error('Sila pilih dokumen PDF, JPG atau PNG (maksimum 5 MB).'));const reader=new FileReader();reader.onload=()=>resolve({fileName:file.name,mimeType:file.type,base64:String(reader.result).split(',')[1]});reader.onerror=()=>reject(Error('Dokumen tidak dapat dibaca. Sila pilih fail semula.'));reader.readAsDataURL(file);});}
const commaList=value=>(value||'').split(',').filter(Boolean).join(', ');
// Kandungan profil isi rumah: cells() untuk cetakan JK (semua lajur), compactCells() untuk skrin (lajur dikumpulkan, tanpa skrol mendatar).
function parts(r){
 const asnaf=`<b>${esc(r.asnafStatus||'Belum dinilai')}</b>${r.asnafCategories?`<br><small>${esc(commaList(r.asnafCategories))}</small>`:''}`;
 const amounts=String(r.externalAidAmounts||'').split(',').filter(Boolean).map(p=>{const i=p.lastIndexOf(':');return esc(p.slice(0,i))+' '+rm(p.slice(i+1));});
 const agency=amounts.length?amounts.join('<br>')+'<br><small>Jumlah '+rm(r.externalAidMonthly)+'/bulan</small>':commaList(r.externalAid)?esc(commaList(r.externalAid))+(r.externalAidMonthly?`<br><small>${rm(r.externalAidMonthly)}/bulan</small>`:''):(r.externalAidMonthly?rm(r.externalAidMonthly)+'/bulan':'—');
 const income=r.incomeComplete?rm(r.householdIncome):r.householdIncome>0?rm(r.householdIncome)+' <small>(belum lengkap)</small>':'<small>Belum diisi</small>';
 const conditions=(r.conditions.length||r.conditionsNote)?r.conditions.map(c=>`<span class="badge" title="${esc(c.name)}">${esc(c.code)}</span>`).join(' ')+(r.conditionsNote?`<br><small>Lain-lain: ${esc(r.conditionsNote)}</small>`:''):'—';
 const form=r.formReceivedDate?`✓ ${date(r.formReceivedDate)}`:'<small>Belum</small>';
 return {asnaf,agency,income,conditions,form};
}
function cells(r){
 const p=parts(r);
 return [`<b>${esc(r.name)}</b> <small>#${r.memberId}</small>`,esc(r.identificationNumber||'—'),esc(r.phone),r.age??'—',esc(r.occupation||'—'),p.income,`${rm(r.perCapita)}<br><small>${guideLabels[r.incomeGuide]||''}</small>`,r.childrenCount,r.schoolChildren,p.asnaf,p.conditions,p.form,r.disabilityCount||'—',p.agency,r.aidCount,date(r.lastAidDate)].map(v=>`<td>${v}</td>`).join('');
}
const compactColumns=['Ketua keluarga','Umur / pekerjaan','Pendapatan','Anak','Status Asnaf / keadaan','Borang / OKU','Agensi lain','Bantuan diterima'];
function compactCells(r){
 const p=parts(r);
 return [`<b>${esc(r.name)}</b> <small>#${r.memberId}</small><br><small>${esc(r.identificationNumber||'Tiada No. KP')}<br>${esc(r.phone||'—')}</small>`,`${r.age??'—'}${r.age==null?'':' tahun'}<br><small>${esc(r.occupation||'—')}</small>`,`${p.income}<br><small>Per kapita ${rm(r.perCapita)}${guideLabels[r.incomeGuide]?' · '+guideLabels[r.incomeGuide]:''}</small>`,`${r.childrenCount} anak<br><small>${r.schoolChildren} bersekolah</small>`,`${p.asnaf}${p.conditions==='—'?'':'<br>'+p.conditions}`,`${p.form}<br><small>OKU: ${r.disabilityCount||'—'}</small>`,p.agency,`${r.aidCount} kali<br><small>Akhir: ${date(r.lastAidDate)}</small>`].map(v=>`<td>${v}</td>`).join('');
}
// Kumpulkan baris mengikut zon (data pelayan sudah disusun mengikut zon).
// Penerima ganti dikumpulkan di bawah zon penerima asal (slotZoneCode) supaya No. Bilangan kekal berurutan.
function grouped(rows,width,row){
 let html='',zone=null;const zoneOf=r=>r.slotZoneCode??r.zoneCode,nameOf=r=>r.slotZoneCode!==undefined?r.slotZoneName:r.zoneName;
 for(const r of rows){if(zoneOf(r)!==zone){zone=zoneOf(r);const count=rows.filter(x=>zoneOf(x)===zone).length;html+=`<tr class="zone-group"><th colspan="${width}">${zone?`Zon ${esc(zone)}${nameOf(r)?' · '+esc(nameOf(r)):''}`:'Belum ditetapkan zon'} (${count})</th></tr>`;}html+=row(r);}
 return html;
}

export function setupAidCampaigns({api,getUser,notice,onAidChanged=()=>{}}){
 const $=selector=>document.querySelector(selector);
 let campaigns=[],types=[],providers=[],zones=[],current=null,candidates=[],editing=null,profileMember=null,generation=0;
 const available=()=>{const user=getUser();return user?.role==='admin'||(user?.role==='petugas'&&Boolean(user.modules?.aid&&user.modules?.members));};
 const admin=()=>getUser()?.role==='admin',listPager=createPager(()=>renderList());
 async function loadZones(){zones=(await api('/api/housing/catalog')).zones;}

 async function load(aidTypes=types,aidProviders=providers){
  types=aidTypes;providers=aidProviders;$('#campaign-section').hidden=!available();if(!available())return;
  const ticket=++generation,result=await api('/api/aid-campaigns');if(ticket!==generation)return;campaigns=result;renderList();
 }
 function renderList(){
  const filter=$('#campaign-filter').value,rows=campaigns.filter(c=>filter==='all'||(filter==='open'?['draft','submitted','approved'].includes(c.status):c.status===filter));
  $('#campaign-list').innerHTML=rows.length?`<div class="table-wrap"><table><thead><tr><th>AGIHAN</th><th>TARIKH AGIHAN</th><th>ZON / SYARAT</th><th>PENERIMA</th><th>STATUS</th><th></th></tr></thead><tbody>${listPager.slice(rows).map(c=>`<tr><td><b>${esc(c.title)}</b><br><small>${esc(c.typeTitle)} · ${esc(c.provider)}${c.distributionType?' · '+esc(c.distributionType):''}</small>${c.status==='cancelled'&&c.inactiveReason?`<br><small class="campaign-inactive-reason">Sebab: ${esc(c.inactiveReason)}</small>`:''}</td><td>${date(c.startDate)}<br><small>Akhir tuntutan ${date(c.endDate)}</small></td><td>${esc(c.zoneCode||'Semua zon')}<br><small>${esc(c.selectionRule)}</small></td><td>${c.participantCount}${c.maxRecipients?' / '+c.maxRecipients:''}${c.receivedCount?`<br><small>${c.receivedCount} telah terima</small>`:''}${c.forfeitedCount?`<br><small>${c.forfeitedCount} diganti</small>`:''}</td><td>${statusPill(c)}</td><td class="campaign-row-actions"><button type="button" class="quiet campaign-open" data-id="${c.id}">Buka</button>${admin()&&['draft','submitted','approved'].includes(c.status)&&!c.receivedCount?`<button type="button" class="quiet campaign-row-status" data-id="${c.id}" data-action="cancel">Nyahaktif</button>`:''}${admin()&&c.status==='cancelled'?`<button type="button" class="secondary campaign-row-status" data-id="${c.id}" data-action="reactivate">Aktifkan semula</button>`:''}</td></tr>`).join('')}</tbody></table></div>${listPager.footer(rows.length,'agihan')}`:'<p class="hint">Tiada agihan untuk status ini.</p>';listPager.bind($('#campaign-list'));
  document.querySelectorAll('.campaign-open').forEach(b=>b.onclick=()=>openDetail(Number(b.dataset.id)).catch(e=>notice(e.message)));
  document.querySelectorAll('.campaign-row-status').forEach(b=>b.onclick=()=>changeActive(campaigns.find(c=>c.id===Number(b.dataset.id)),b.dataset.action).catch(e=>notice(e.message)));
 }

 // Pemberi aktif daripada katalog, serta nilai sedia ada (contoh: pemberi jenis bantuan yang belum dipadankan).
 function providerSelect(current=''){const select=$('#campaign-form').elements.provider,known=providers.some(p=>p.name===current);select.innerHTML='<option value="">Pilih pemberi</option>'+providers.filter(p=>(p.isActive&&p.showInAid!==0)||p.name===current).map(p=>`<option value="${esc(p.name)}">${esc(p.name)}${p.isActive?'':' (tidak aktif)'}</option>`).join('')+(current&&!known?`<option value="${esc(current)}">${esc(current)} (nama lama)</option>`:'');select.value=current;}
 async function openEditor(row=null){
  editing=row;const form=$('#campaign-form');form.reset();$('#campaign-form-error').textContent='';
  try{await loadZones();}catch(e){notice(e.message);return;}
  $('#campaign-editor-title').textContent=row?'Kemas kini agihan':'Agihan baharu';
  $('#campaign-type-hint').hidden=!admin();
  form.elements.aidTypeId.innerHTML='<option value="">Pilih jenis bantuan</option>'+types.filter(t=>t.isActive===1||t.id===row?.aidTypeId).map(t=>`<option value="${t.id}">${esc(t.title)}${t.provider?' · '+esc(t.provider):''}${t.isActive?'':' (tidak aktif)'}</option>`).join('');
  form.elements.zoneCode.innerHTML='<option value="">Semua zon</option>'+zones.filter(z=>z.isActive||z.code===row?.zoneCode).map(z=>`<option value="${esc(z.code)}">${esc(z.code)} · ${esc(z.name)}${z.isActive?'':' (tidak aktif)'}</option>`).join('');
  providerSelect(row?.provider||'');
  if(row){for(const key of ['title','cardTitle','distributionType','selectionRule','zoneCode','location','eventTime','arrivalDate','startDate','endDate','quantity','unit','notes'])form.elements[key].value=row[key]??'';form.elements.aidTypeId.value=String(row.aidTypeId);form.elements.maxRecipients.value=row.maxRecipients??'';form.elements.amount.value=row.amountCents===null?'':(row.amountCents/100).toFixed(2);}
  else{const today=todayInMalaysia(),week=new Date(Date.parse(today)+6*86400000).toISOString().slice(0,10);form.elements.startDate.value=today;form.elements.endDate.value=week;}
  $('#campaign-editor').showModal();
 }
 // Jenis bantuan menetapkan nilai lalai agihan baharu.
 $('#campaign-form').elements.aidTypeId.addEventListener('change',()=>{
  const form=$('#campaign-form'),type=types.find(t=>t.id===Number(form.elements.aidTypeId.value));if(!type||editing)return;
  providerSelect(type.provider||'');form.elements.distributionType.value=type.distributionType||'';form.elements.selectionRule.value=type.selectionRule||'Biasa';form.elements.maxRecipients.value=type.maxRecipients??'';if(!form.elements.title.value)form.elements.title.value=type.title;
  if(type.category==='Makanan'&&!form.elements.unit.value)form.elements.unit.value='pek';
 });
 $('#campaign-add').onclick=()=>openEditor();
 $('#campaign-filter').addEventListener('input',()=>{listPager.reset();renderList();});
 $('#campaign-editor-close').onclick=$('#campaign-editor-cancel').onclick=()=>$('#campaign-editor').close();
 $('#campaign-form').onsubmit=async event=>{
  event.preventDefault();const data=Object.fromEntries(new FormData(event.target));data.aidTypeId=Number(data.aidTypeId);if(editing)data.expectedUpdatedAt=editing.updatedAt;$('#campaign-form-error').textContent='';
  try{const result=await api(editing?`/api/aid-campaigns/${editing.id}`:'/api/aid-campaigns',editing?'PUT':'POST',data);const id=editing?.id||result.id;$('#campaign-editor').close();await load();notice('Agihan berjaya disimpan.');await openDetail(id);}
  catch(error){$('#campaign-form-error').textContent=error.message;}
 };

 async function refreshDetail(){current=await api(`/api/aid-campaigns/${current.campaign.id}`);renderDetail();}
 async function openDetail(id){
  current=await api(`/api/aid-campaigns/${id}`);candidates=[];$('#campaign-error').textContent='';$('#campaign-approve-form').hidden=true;$('#campaign-replace-form').hidden=true;replacing=null;
  selectTab('participants');renderDetail();if(!$('#campaign-dialog').open)$('#campaign-dialog').showModal();
 }
 function renderDetail(){
  const c=current.campaign,draft=c.status==='draft';
  $('#campaign-title').textContent=c.title;
  const value=[c.amountCents===null?'':rm(c.amountCents/100),c.quantity===null?'':`${c.quantity} ${c.unit}`].filter(Boolean).join(' + ');
  $('#campaign-info').innerHTML=`<div class="campaign-info-grid"><p><b>Status</b><br>${statusPill(c)}</p><p><b>Jenis bantuan</b><br>${esc(c.typeTitle)} · ${esc(c.category)}</p><p><b>Pemberi / agensi</b><br>${esc(c.provider)}</p><p><b>Tempoh penerima</b><br>${esc(c.distributionType||'—')}</p><p><b>Syarat pemilihan</b><br>${esc(c.selectionRule)}</p><p><b>Zon</b><br>${esc(c.zoneCode||'Semua zon')}</p><p><b>Tarikh masuk bantuan</b><br>${date(c.arrivalDate)}</p><p><b>Tarikh agihan</b><br>${date(c.startDate)}</p><p><b>Tarikh akhir tuntutan</b><br>${date(c.endDate)} <small>(dalaman)</small></p><p><b>Lokasi</b><br>${esc(c.location||'—')}</p><p><b>Masa agihan</b><br>${esc(c.eventTime||'—')}</p><p><b>Tajuk pada kad</b><br>${esc(c.cardTitle||'Sama dengan nama agihan')}</p><p><b>Setiap penerima</b><br>${esc(value)}</p><p><b>Penerima</b><br>${c.participantCount}${c.maxRecipients?' / '+c.maxRecipients:''} dipilih · ${c.receivedCount} telah terima${c.forfeitedCount?` · ${c.forfeitedCount} diganti`:''}</p>${c.approvedAt?`<p class="wide"><b>Kelulusan JK</b><br>${esc(c.approvalNote)} · ${esc(c.approvedBy)} · ${new Date(c.approvedAt).toLocaleDateString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})}</p>`:''}${c.notes?`<p class="wide"><b>Catatan</b><br>${esc(c.notes)}</p>`:''}${c.status==='cancelled'?`<p class="wide"><b>Tidak aktif</b><br>${esc(c.inactiveReason||'—')}${c.inactiveBy?' · '+esc(c.inactiveBy):''}${c.inactiveAt?' · '+new Date(c.inactiveAt).toLocaleDateString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'}):''}</p>`:''}</div>${c.locked?`<p class="campaign-locked">${lockIcon} Agihan selesai dan <b>dikunci</b>. Maklumat agihan dan senarai penerima tidak boleh diubah; dokumen masih boleh ditambah.</p>`:''}`;
  renderDocuments();
  const actions=[];
  if(draft)actions.push(['edit','Kemas kini','secondary'],['submit','Hantar untuk kelulusan JK','primary']);
  if(admin()&&c.status==='submitted')actions.push(['approve','Luluskan (JK)','primary']);
  if(admin()&&c.status==='approved')actions.push(['complete','Tandakan selesai','primary']);
  if(admin()&&['submitted','approved'].includes(c.status)&&!c.receivedCount)actions.push(['return','Kembalikan ke Draf','secondary']);
  if(admin()&&['draft','submitted','approved'].includes(c.status)&&!c.receivedCount)actions.push(['cancel','Nyahaktif agihan','quiet']);
  if(admin()&&c.status==='cancelled')actions.push(['reactivate','Aktifkan semula','primary']);
  actions.push(['print','Cetak senarai penuh (JK)','secondary'],['print-sign','Cetak senarai tandatangan','secondary'],['print-cards','Cetak kad jemputan (A5)','secondary']);
  $('#campaign-actions').innerHTML=actions.map(([key,label,cls])=>`<button type="button" class="${cls} campaign-action" data-action="${key}">${label}</button>`).join('')+(c.status==='submitted'&&!admin()?'<p class="hint">Menunggu kelulusan JK oleh pentadbir. Senarai dikunci.</p>':'');
  document.querySelectorAll('.campaign-action').forEach(b=>b.onclick=()=>action(b.dataset.action));
  $('#campaign-tab-candidates').hidden=!draft;if(!draft)selectTab('participants');
  $('#campaign-tab-participants').textContent=`Penerima dipilih (${current.participants.length})`;
  const receiving=c.status==='approved';$('#campaign-receive-bar').hidden=!receiving;
  if(receiving){const input=$('#campaign-receive-date');input.max=todayInMalaysia();if(!input.value)input.value=todayInMalaysia();}
  const width=compactColumns.length+4,overdue=receiving&&todayInMalaysia()>c.endDate,canReplace=receiving&&admin();
  const pending=receiving?current.participants.filter(r=>!r.aidId).length:0;
  $('#campaign-participants').innerHTML=(overdue&&pending?`<p class="warning">Tarikh akhir tuntutan (${date(c.endDate)}) telah berlalu: ${pending} penerima belum hadir. ${admin()?'Tekan <b>Ganti</b> untuk memberi bantuan kepada isi rumah lain.':'Hanya pentadbir boleh mengganti penerima.'}</p>`:'')+(current.participants.length?`<div class="table-wrap"><table class="campaign-table"><thead><tr><th>${receiving?'<input type="checkbox" id="campaign-check-all" aria-label="Tanda semua">':''}</th><th>BIL</th><th>PENERIMA</th>${compactColumns.map(h=>`<th>${h.toUpperCase()}</th>`).join('')}<th></th></tr></thead><tbody>${grouped(current.participants,width,r=>`<tr><td>${receiving&&!r.aidId?`<input type="checkbox" class="campaign-check" value="${r.memberId}" aria-label="Tanda ${esc(r.name)}">`:''}</td><td>${r.number}</td><td>${recipientCell(r,c)}${r.replacesName?`<br><span class="badge badge-replace">Ganti untuk ${esc(r.replacesName)}</span>`:''}</td>${compactCells(r)}<td>${r.aidId?'<span class="badge">Telah terima</span>':overdue?'<span class="badge badge-overdue">Belum hadir – lepas tarikh akhir</span>':''}${r.reasons.length?`<small class="campaign-reason">${esc(r.reasons.join('; '))}</small>`:''}${draft?`<button type="button" class="quiet campaign-remove" data-id="${r.memberId}">Buang</button>`:''}${canReplace&&!r.aidId?`<button type="button" class="secondary campaign-replace" data-id="${r.memberId}">Ganti</button>`:''}${!draft&&!r.aidId?`<button type="button" class="quiet campaign-card" data-id="${r.memberId}">Cetak kad</button>`:''}</td></tr>`)}</tbody></table></div>`:`<p class="hint">Belum ada penerima. ${draft?'Buka tab Pilih penerima atau tambah dari profil ahli.':''}</p>`)+forfeitedSection();
  document.querySelectorAll('.campaign-replace').forEach(b=>b.onclick=()=>openReplace(Number(b.dataset.id)).catch(e=>{$('#campaign-error').textContent=e.message;}));
  document.querySelectorAll('.campaign-card').forEach(b=>b.onclick=()=>printCards(current.participants.filter(r=>r.memberId===Number(b.dataset.id))).catch(e=>{$('#campaign-error').textContent=e.message;}));
  document.querySelectorAll('.campaign-remove').forEach(b=>b.onclick=async()=>{try{await api(`/api/aid-campaigns/${c.id}/participants/${b.dataset.id}/remove`,'POST',{});const cand=candidates.find(x=>x.memberId===Number(b.dataset.id));if(cand)cand.included=false;await refreshDetail();renderCandidates();await load();}catch(e){$('#campaign-error').textContent=e.message;}});
  document.querySelectorAll('.campaign-recipient').forEach(sel=>sel.onchange=async()=>{$('#campaign-error').textContent='';try{await api(`/api/aid-campaigns/${c.id}/participants/${sel.dataset.id}/recipient`,'POST',{personKey:sel.value});await refreshDetail();notice('Penerima dikemas kini.');}catch(e){$('#campaign-error').textContent=e.message;await refreshDetail();}});
  const all=$('#campaign-check-all');if(all)all.onchange=()=>document.querySelectorAll('.campaign-check').forEach(x=>x.checked=all.checked);
 }
 // Penerima sebenar dalam isi rumah: ketua atau ahli keluarga; boleh ditukar sehingga penerimaan direkodkan.
 function recipientCell(r,c){
  const editable=['draft','submitted','approved'].includes(c.status)&&!r.aidId&&r.recipientChoices.length>1;
  const info=`<small>${esc(r.recipientRelationship)}${r.recipientIdentificationNumber?' · '+esc(r.recipientIdentificationNumber):''}</small>`;
  return editable?`<select class="campaign-recipient" data-id="${r.memberId}" aria-label="Penerima bagi isi rumah ${esc(r.name)}">${r.recipientChoices.map(p=>`<option value="${esc(p.personKey)}" ${p.personKey===r.recipientKey?'selected':''}>${esc(p.name)} (${esc(p.relationship||'Keluarga')})</option>`).join('')}</select>${info}`:`<b>${esc(r.recipientName)}</b><br>${info}`;
 }
 // Penggantian selepas kelulusan JK: penerima asal yang gugur, sebab, penerima ganti dan pentadbir yang mengganti.
 function replacementRows(){const f=current.forfeited||[];return f.map(r=>({from:r.recipientName,fromId:r.memberId,reason:r.forfeitReason,to:r.replacedByName||'—',toId:r.replacedByMemberId,by:r.forfeitedBy,at:r.forfeitedAt?new Date(r.forfeitedAt).toLocaleDateString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'}):''}));}
 function forfeitedSection(){const rows=replacementRows();if(!rows.length)return '';return `<section class="campaign-replacements"><h3>Penggantian selepas kelulusan JK (${rows.length})</h3><div class="table-wrap"><table><thead><tr><th>PENERIMA ASAL (GUGUR)</th><th>SEBAB</th><th>PENERIMA GANTI</th><th>OLEH / TARIKH</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.from)} <small>#${r.fromId}</small></td><td>${esc(r.reason)}</td><td>${esc(r.to)}${r.toId?` <small>#${r.toId}</small>`:''}</td><td>${esc(r.by)}<br><small>${esc(r.at)}</small></td></tr>`).join('')}</tbody></table></div></section>`;}
 function replacementTable(){const rows=replacementRows();return rows.length?`<h2>Penggantian selepas kelulusan JK</h2><table><thead><tr><th>PENERIMA ASAL (GUGUR)</th><th>SEBAB</th><th>PENERIMA GANTI</th><th>OLEH / TARIKH</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.from)}</td><td>${esc(r.reason)}</td><td>${esc(r.to)}</td><td>${esc(r.by)} · ${esc(r.at)}</td></tr>`).join('')}</tbody></table>`:'';}
 let replacing=null,replaceOptions=[],replaceAll=[];
 async function openReplace(memberId){
  const r=current.participants.find(p=>p.memberId===memberId),c=current.campaign,form=$('#campaign-replace-form');if(!r)return;
  replacing=r;form.reset();$('#campaign-error').textContent='';$('#campaign-replace-title').textContent=`Ganti penerima No. ${r.number}: ${r.recipientName}`;
  form.elements.reason.value=todayInMalaysia()>c.endDate?`Tidak hadir hingga tarikh akhir tuntutan (${date(c.endDate)})`:'';
  form.elements.memberId.innerHTML='<option value="">Memuatkan isi rumah layak…</option>';form.elements.personKey.innerHTML='';$('#campaign-replace-count').textContent='';$('#campaign-replace-submit').disabled=true;form.hidden=false;form.scrollIntoView({block:'nearest'});
  replaceAll=(await api(`/api/aid-campaigns/${c.id}/candidates`)).rows;replaceOptions=replaceAll.filter(x=>!x.included&&!x.reasons.length);
  // Pilihan penapis dibina daripada isi rumah yang layak sahaja, supaya setiap pilihan memberi sekurang-kurangnya satu padanan.
  const zones=new Map(),asnaf=new Set(),conds=new Map();for(const x of replaceOptions){zones.set(x.zoneCode,x.zoneName);asnaf.add(x.asnafStatus||'');for(const k of x.conditions)conds.set(k.code,k.name);}
  const opts=(all,list)=>`<option value="">${all}</option>`+list.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('');
  form.elements.zone.innerHTML=opts('Semua zon',[...zones].sort((a,b)=>a[0].localeCompare(b[0])).map(([k,n])=>[k||'-',k?`Zon ${k}${n?' · '+n:''}`:'Tiada zon']));
  form.elements.asnaf.innerHTML=opts('Semua status',[...asnaf].sort().map(s=>[s||'-',s||'Belum dinilai']));
  form.elements.condition.innerHTML=opts('Semua keadaan',[...conds].sort((a,b)=>a[1].localeCompare(b[1],'ms')).map(([k,n])=>[k,`${k} · ${n}`]));
  form.elements.condition.disabled=!conds.size;
  renderReplaceOptions();form.elements.search.focus();
 }
 // Mesej apabila tiada pilihan: terangkan sama ada semua sudah dipilih, tidak layak, atau ditapis keluar.
 function emptyReplaceMessage(){
  const included=replaceAll.filter(x=>x.included).length,ineligible=replaceAll.filter(x=>!x.included&&x.reasons.length);
  if(replaceOptions.length)return `Tiada padanan untuk penapis ini (${replaceOptions.length} isi rumah layak keseluruhan). Kosongkan penapis untuk melihat semua.`;
  if(!replaceAll.length)return 'Tiada isi rumah aktif dalam sistem. Daftar isi rumah dahulu dalam Ahli & isi rumah.';
  const reasons=new Map();for(const x of ineligible)for(const r of x.reasons)reasons.set(r,(reasons.get(r)||0)+1);
  const top=[...reasons].sort((a,b)=>b[1]-a[1]).slice(0,2).map(([r,n])=>`${r}: ${n}`).join('; ');
  return `Tiada isi rumah boleh dijadikan pengganti. Daripada ${replaceAll.length} isi rumah aktif, ${included} sudah dalam senarai agihan ini${ineligible.length?` dan ${ineligible.length} tidak layak (${top})`:''}. Daftar isi rumah baharu atau kemas kini penilaian Status Asnaf, kemudian tekan Ganti semula.`;
 }
 function renderReplaceOptions(){
  const form=$('#campaign-replace-form'),f=form.elements,q=f.search.value.trim().toLocaleLowerCase('ms'),zone=f.zone.value,asnaf=f.asnaf.value,cond=f.condition.value,noAid=f.noAid.checked;
  const rows=replaceOptions.filter(x=>(!q||[x.name,x.identificationNumber,x.phone].join(' ').toLocaleLowerCase('ms').includes(q))&&(!zone||(x.zoneCode||'-')===zone)&&(!asnaf||(x.asnafStatus||'-')===asnaf)&&(!cond||x.conditions.some(k=>k.code===cond))&&(!noAid||!x.aidCount))
   .sort((a,b)=>a.aidCount-b.aidCount||(a.perCapita??Infinity)-(b.perCapita??Infinity)||a.name.localeCompare(b.name,'ms'));
  f.memberId.innerHTML=rows.length?`<option value="">Pilih isi rumah (${rows.length} layak)</option>`+rows.map(x=>`<option value="${x.memberId}">${esc(x.name)} · ${esc(x.identificationNumber||'tiada No. KP')} · Zon ${esc(x.zoneCode||'—')} · ${esc(x.asnafStatus||'Belum dinilai')} · ${x.aidCount} kali terima</option>`).join(''):'<option value="">Tiada isi rumah untuk dipilih</option>';
  f.memberId.disabled=!rows.length;f.personKey.innerHTML='<option value="">Ketua isi rumah</option>';f.personKey.disabled=true;
  $('#campaign-replace-count').textContent=rows.length?`${rows.length} daripada ${replaceOptions.length} isi rumah layak dipaparkan, disusun daripada yang paling kurang menerima bantuan.`:emptyReplaceMessage();
  $('#campaign-replace-count').classList.toggle('warning',!rows.length);$('#campaign-replace-submit').disabled=true;
 }
 for(const name of ['search','zone','asnaf','condition','noAid'])$('#campaign-replace-form').elements[name].addEventListener(name==='search'?'input':'change',renderReplaceOptions);
 // Penerima dalam isi rumah ganti: ketua atau ahli keluarga (dimuatkan daripada profil ahli).
 $('#campaign-replace-form').elements.memberId.addEventListener('change',()=>{const form=$('#campaign-replace-form'),choice=replaceOptions.find(x=>x.memberId===Number(form.elements.memberId.value));$('#campaign-replace-submit').disabled=!choice;form.elements.personKey.disabled=!choice;form.elements.personKey.innerHTML=(choice?.recipientChoices||[{personKey:'',name:'Ketua isi rumah',relationship:''}]).map(p=>`<option value="${esc(p.personKey)}">${esc(p.name)}${p.relationship?' ('+esc(p.relationship)+')':''}</option>`).join('');});
 $('#campaign-replace-cancel').onclick=()=>{$('#campaign-replace-form').hidden=true;replacing=null;};
 $('#campaign-replace-form').onsubmit=async event=>{
  event.preventDefault();const form=event.target;$('#campaign-error').textContent='';if(!replacing)return;
  const memberId=Number(form.elements.memberId.value),choice=replaceOptions.find(x=>x.memberId===memberId);if(!choice){$('#campaign-error').textContent='Sila pilih isi rumah ganti.';return;}
  if(!window.confirm(`Gantikan ${replacing.recipientName} dengan ${choice.name}? ${replacing.recipientName} akan ditanda Gugur dan tidak boleh menerima bantuan agihan ini.`))return;
  try{await api(`/api/aid-campaigns/${current.campaign.id}/participants/${replacing.memberId}/replace`,'POST',{memberId,personKey:form.elements.personKey.value,reason:form.elements.reason.value});form.hidden=true;const number=replacing.number;replacing=null;await refreshDetail();await load();notice(`Penerima No. ${number} diganti. Cetak kad untuk penerima ganti jika perlu.`);}catch(e){$('#campaign-error').textContent=e.message;}
 };
 function renderDocuments(){
  const c=current.campaign,docs=current.documents||[],box=$('#campaign-documents'),canRemove=!['completed','cancelled'].includes(c.status),signedOk=['approved','completed'].includes(c.status);
  box.innerHTML=`<h3>Dokumen agihan</h3><p class="hint">Muat naik Delivery Order / dokumen terima barang (jika ada) semasa bantuan diterima, dan senarai nama bertandatangan penerima selepas agihan. PDF, JPG atau PNG, maksimum 5 MB setiap fail.</p>${docs.length?`<ul class="campaign-doc-list">${docs.map(d=>`<li><span><b>${esc(docKinds[d.kind])}</b><br><small>${esc(d.fileName)} · ${esc(d.uploadedBy)} · ${new Date(d.uploadedAt).toLocaleDateString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})}</small></span><span class="campaign-doc-actions"><a class="secondary button-link" href="/api/aid-campaigns/${c.id}/documents/${d.id}" download>Muat turun</a>${canRemove?`<button type="button" class="quiet campaign-doc-remove" data-id="${d.id}">Buang</button>`:''}</span></li>`).join('')}</ul>`:'<p class="hint">Belum ada dokumen.</p>'}${c.status==='cancelled'?'':`<form id="campaign-doc-form" class="campaign-doc-form" method="post"><label>Jenis dokumen<select name="kind"><option value="delivery">${docKinds.delivery}</option><option value="signed" ${signedOk?'':'disabled'}>${docKinds.signed}${signedOk?'':' (selepas kelulusan JK)'}</option></select></label><label>Fail<input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" required></label><button type="submit" class="secondary">Muat naik</button></form>`}`;
  if(signedOk&&!docs.some(d=>d.kind==='signed')&&$('#campaign-doc-form'))$('#campaign-doc-form').elements.kind.value='signed';
  const form=$('#campaign-doc-form');if(form)form.onsubmit=async e=>{e.preventDefault();$('#campaign-error').textContent='';const button=form.querySelector('button');button.disabled=true;try{await api(`/api/aid-campaigns/${c.id}/documents`,'POST',{kind:form.elements.kind.value,file:await fileData(form.elements.file.files[0])});await refreshDetail();notice('Dokumen agihan dimuat naik.');}catch(err){$('#campaign-error').textContent=err.message;button.disabled=false;}};
  box.querySelectorAll('.campaign-doc-remove').forEach(b=>b.onclick=async()=>{if(!window.confirm('Buang dokumen ini daripada agihan?'))return;try{await api(`/api/aid-campaigns/${c.id}/documents/${b.dataset.id}/remove`,'POST',{});await refreshDetail();notice('Dokumen dibuang.');}catch(err){$('#campaign-error').textContent=err.message;}});
 }
 function selectTab(tab){
  for(const name of ['participants','candidates']){$('#campaign-tab-'+name).setAttribute('aria-selected',String(name===tab));$(`#campaign-${name}-panel`).hidden=name!==tab;}
  if(tab==='candidates'&&!candidates.length)loadCandidates().catch(e=>{$('#campaign-candidates').textContent=e.message;});
 }
 $('#campaign-tab-participants').onclick=()=>selectTab('participants');
 $('#campaign-tab-candidates').onclick=()=>selectTab('candidates');
 async function loadCandidates(){
  $('#campaign-candidates').textContent='Memuatkan senarai isi rumah…';
  candidates=(await api(`/api/aid-campaigns/${current.campaign.id}/candidates`)).rows;
  const zoneSelect=$('#campaign-candidate-zone'),selected=zoneSelect.value,codes=[...new Set(candidates.map(r=>r.zoneCode))];
  const box=$('#campaign-candidate-conditions'),chosen=new Set([...box.querySelectorAll('input:checked')].map(b=>b.value)),conditions=new Map(candidates.flatMap(r=>r.conditions.map(c=>[c.code,c.name])));if(candidates.some(r=>r.conditionsNote))conditions.set('__other','Lain-lain (dinyatakan)');
  box.innerHTML=conditions.size?[...conditions].sort().map(([code,name])=>`<label class="check-line"><input type="checkbox" value="${esc(code)}" ${chosen.has(code)?'checked':''}> ${code==='__other'?'':esc(code)+' · '}${esc(name)}</label>`).join(''):'<p class="hint">Tiada keadaan direkodkan pada isi rumah.</p>';
  zoneSelect.innerHTML='<option value="">Semua zon</option>'+codes.map(code=>`<option value="${code?esc(code):'__none'}">${code?esc(code):'Belum ditetapkan zon'}</option>`).join('');
  if(selected&&[...zoneSelect.options].some(o=>o.value===selected))zoneSelect.value=selected;else if(current.campaign.zoneCode&&codes.includes(current.campaign.zoneCode))zoneSelect.value=current.campaign.zoneCode;
  renderCandidates();
 }
 function renderCandidates(){
  if(!current||$('#campaign-candidates-panel').hidden&&!candidates.length)return;
  const q=$('#campaign-candidate-search').value.trim().toLocaleLowerCase('ms'),zone=$('#campaign-candidate-zone').value,eligible=$('#campaign-candidate-eligible').checked,fresh=$('#campaign-candidate-new').checked,picked=[...document.querySelectorAll('#campaign-candidate-conditions input:checked')].map(b=>b.value),form=$('#campaign-candidate-form').value;
  const rows=candidates.filter(r=>(!q||[r.name,r.identificationNumber,r.phone].join(' ').toLocaleLowerCase('ms').includes(q))&&(!zone||(zone==='__none'?r.zoneCode==='':r.zoneCode===zone))&&(!eligible||!r.reasons.length)&&(!fresh||!r.included)&&(!picked.length||picked.some(code=>code==='__other'?Boolean(r.conditionsNote):r.conditions.some(c=>c.code===code)))&&(!form||(form==='yes')===Boolean(r.formReceivedDate)));
  const c=current.campaign,full=c.maxRecipients!==null&&current.participants.length>=c.maxRecipients,width=compactColumns.length+1;
  $('#campaign-candidates').innerHTML=(full?`<p class="warning">Had ${c.maxRecipients} penerima telah dicapai. Buang penerima lain untuk menambah.</p>`:'')+(rows.length?`<div class="table-wrap"><table class="campaign-table"><thead><tr>${compactColumns.map(h=>`<th>${h.toUpperCase()}</th>`).join('')}<th></th></tr></thead><tbody>${grouped(rows,width,r=>`<tr>${compactCells(r)}<td>${r.included?'<span class="badge">Dipilih</span>':r.reasons.length?`<small class="campaign-reason">${esc(r.reasons.join('; '))}</small>`:`<button type="button" class="secondary campaign-candidate-add" data-id="${r.memberId}" ${full?'disabled':''}>Tambah</button>`}</td></tr>`)}</tbody></table></div><p class="table-footer">${rows.length} isi rumah dipaparkan daripada ${candidates.length}</p>`:'<p class="hint">Tiada isi rumah sepadan dengan penapis.</p>');
  document.querySelectorAll('.campaign-candidate-add').forEach(b=>b.onclick=async()=>{b.disabled=true;$('#campaign-error').textContent='';try{await api(`/api/aid-campaigns/${c.id}/participants`,'POST',{memberId:Number(b.dataset.id)});candidates.find(x=>x.memberId===Number(b.dataset.id)).included=true;await refreshDetail();renderCandidates();await load();}catch(e){b.disabled=false;$('#campaign-error').textContent=e.message;}});
 }
 for(const id of ['campaign-candidate-search','campaign-candidate-zone','campaign-candidate-conditions','campaign-candidate-form','campaign-candidate-eligible','campaign-candidate-new'])$('#'+id).addEventListener('input',renderCandidates);

 async function action(kind){
  const c=current.campaign;$('#campaign-error').textContent='';
  if(kind==='edit')return openEditor(c);
  if(kind==='print')return print();
  if(kind==='print-sign')return printSignList();
  if(kind==='print-cards')return printCards(current.participants).catch(e=>{$('#campaign-error').textContent=e.message;});
  if(kind==='cancel'||kind==='reactivate')return changeActive(c,kind,true);
  if(kind==='approve'){const form=$('#campaign-approve-form');form.reset();form.hidden=false;form.elements.note.focus();return;}
  const prompts={submit:'Hantar senarai penerima untuk kelulusan JK? Senarai akan dikunci.',complete:'Tandakan agihan ini selesai? Penerima yang belum ditanda tidak lagi boleh direkodkan.',return:'Kembalikan agihan ke Draf? Kelulusan JK (jika ada) akan dikosongkan.'};
  if(!window.confirm(prompts[kind]))return;
  try{await api(`/api/aid-campaigns/${c.id}/status`,'POST',{action:kind,expectedUpdatedAt:c.updatedAt});await refreshDetail();await load();notice('Status agihan dikemas kini.');}catch(e){$('#campaign-error').textContent=e.message;}
 }
 // Nyahaktif (dengan sebab) atau aktifkan semula ke Draf; boleh dari senarai atau maklumat agihan.
 async function changeActive(c,kind,fromDetail=false){
  if(!c)return;let note='';
  if(kind==='cancel'){note=window.prompt(`Nyahaktif agihan "${c.title}"?\nSenarai penerima kekal untuk rujukan dan agihan boleh diaktifkan semula kemudian.\n\nSebab nyahaktif (wajib):`,'Dicipta tersilap');if(note===null)return;if(!note.trim()){notice('Sila isi sebab nyahaktif.');return;}}
  else if(!window.confirm(`Aktifkan semula agihan "${c.title}"? Agihan kembali ke status Draf dan perlu dihantar untuk kelulusan JK semula.`))return;
  try{await api(`/api/aid-campaigns/${c.id}/status`,'POST',{action:kind,note,expectedUpdatedAt:c.updatedAt});if(fromDetail)await refreshDetail();await load();notice(kind==='cancel'?'Agihan dinyahaktifkan. Pilih Status agihan: Tidak aktif untuk melihat atau mengaktifkannya semula.':'Agihan diaktifkan semula sebagai Draf.');}
  catch(e){if(fromDetail)$('#campaign-error').textContent=e.message;else notice(e.message);}
 }
 $('#campaign-approve-cancel').onclick=()=>{$('#campaign-approve-form').hidden=true;};
 $('#campaign-approve-form').onsubmit=async event=>{
  event.preventDefault();$('#campaign-error').textContent='';
  try{await api(`/api/aid-campaigns/${current.campaign.id}/status`,'POST',{action:'approve',note:event.target.elements.note.value,expectedUpdatedAt:current.campaign.updatedAt});event.target.hidden=true;await refreshDetail();await load();notice('Agihan diluluskan JK.');}catch(e){$('#campaign-error').textContent=e.message;}
 };
 $('#campaign-receive').onclick=async()=>{
  const ids=[...document.querySelectorAll('.campaign-check:checked')].map(x=>Number(x.value));$('#campaign-error').textContent='';
  if(!ids.length){$('#campaign-error').textContent='Sila tanda penerima yang telah menerima bantuan.';return;}
  try{const result=await api(`/api/aid-campaigns/${current.campaign.id}/receive`,'POST',{memberIds:ids,receivedDate:$('#campaign-receive-date').value});await refreshDetail();await load();onAidChanged();notice(`${result.recorded} penerimaan direkodkan dalam senarai bantuan diterima.`);}catch(e){$('#campaign-error').textContent=e.message;}
 };
 $('#campaign-close').onclick=()=>$('#campaign-dialog').close();

 function print(){
  const c=current.campaign,width=columns.length+2;
  $('#campaign-print').innerHTML=`<h1>${esc(c.title)}</h1><p>${esc(c.typeTitle)} · ${esc(c.provider)} · Syarat ${esc(c.selectionRule)} · Zon ${esc(c.zoneCode||'semua')} · Jangkaan agihan ${date(c.startDate)} – ${date(c.endDate)}${c.arrivalDate?' · Tarikh masuk bantuan '+date(c.arrivalDate):''}${c.location?' · '+esc(c.location):''}</p><p>Status: ${esc(c.statusLabel)} · ${current.participants.length}${c.maxRecipients?' / '+c.maxRecipients:''} penerima${c.approvedAt?` · Kelulusan JK: ${esc(c.approvalNote)}`:''}</p><table><thead><tr><th>BIL</th>${columns.map(h=>`<th>${h.toUpperCase()}</th>`).join('')}<th>TANDATANGAN</th></tr></thead><tbody>${grouped(current.participants,width,r=>`<tr><td>${r.number}</td>${cells(r)}<td>${r.replacesName?`<small>Ganti untuk ${esc(r.replacesName)}</small>`:''}</td></tr>`)}</tbody></table>${replacementTable()}<div class="campaign-signatures"><p>Disediakan oleh:<br><br>………………………………</p><p>Disahkan JK:<br><br>………………………………</p></div><p class="hint">Dicetak ${new Date().toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})}. Mengandungi maklumat peribadi — simpan dengan selamat.</p>`;
  printNow();
 }
 function printNow(){
  $('#campaign-print').hidden=false;document.body.classList.add('printing-campaign');
  try{window.print();}finally{document.body.classList.remove('printing-campaign');$('#campaign-print').hidden=true;$('#campaign-print').replaceChildren();}
 }
 const zoneText=r=>r.zoneCode?`${r.zoneCode}${r.zoneName?' · '+r.zoneName:''}`:'—';
 // Senarai tandatangan: hanya nama penerima sebenar (ketua atau ahli keluarga). Nombor sama dengan No. Bilangan pada kad jemputan.
 function printSignList(){
  const c=current.campaign;if(!current.participants.length){$('#campaign-error').textContent='Belum ada penerima untuk dicetak.';return;}
  $('#campaign-print').innerHTML=`<div class="print-sign"><h1>Senarai penerima: ${esc(c.title)}</h1><p>${esc(c.provider)} · ${longDate(c.startDate)}${c.eventTime?' · '+esc(c.eventTime):''}${c.location?' · '+esc(c.location):''}</p><table><thead><tr><th>BIL</th><th>NAMA PENERIMA</th><th>NO. KP</th><th>NO. HP</th><th>ZON</th><th>TANDATANGAN</th></tr></thead><tbody>${current.participants.map(r=>`<tr><td>${r.number}</td><td>${esc(r.recipientName)}${r.recipientKind==='keluarga'?`<br><small>${esc(r.recipientRelationship)} kepada ${esc(r.name)}</small>`:''}${r.replacesName?`<br><small>Ganti untuk ${esc(r.replacesName)}</small>`:''}</td><td>${esc(r.recipientIdentificationNumber||'—')}</td><td>${esc(r.recipientPhone||'—')}</td><td>${esc(zoneText(r))}</td><td></td></tr>`).join('')}</tbody></table>${replacementTable()}<div class="campaign-signatures"><p>Disediakan oleh:<br><br>………………………………</p><p>Disahkan oleh:<br><br>………………………………</p></div><p class="hint">Dicetak ${new Date().toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})}. Mengandungi maklumat peribadi — simpan dengan selamat.</p></div>`;
  printNow();
 }
 // Kad jemputan A5: satu kad bagi setiap penerima, satu halaman A5 setiap kad.
  // Kad hanya memaparkan Tarikh agihan; Tarikh akhir tuntutan kekal dalaman. Kepala surat dan teks daripada Tetapan kad jemputan.
 async function printCards(list){
  const c=current.campaign;if(!list.length){$('#campaign-error').textContent='Belum ada penerima untuk dicetak.';return;}
  const card=await api('/api/aid-card-settings');
  $('#campaign-print').innerHTML=list.map(r=>renderInviteCard(card,c,r)).join('');
  await imagesReady($('#campaign-print'));
  printNow();
 }

 async function openForMember(member){
  profileMember=member;$('#campaign-member-error').textContent='';$('#campaign-member-summary').textContent=`Isi rumah: ${member.name} (#${member.id}). Hanya agihan berstatus Draf boleh menerima penerima baharu; kelayakan disemak mengikut syarat agihan.`;
  $('#campaign-member-list').textContent='Memuatkan agihan…';$('#campaign-member-dialog').showModal();
  try{renderMember(await api('/api/aid-campaigns?memberId='+member.id));}catch(e){$('#campaign-member-list').textContent=e.message;}
 }
 function renderMember(rows){
  const drafts=rows.filter(c=>c.status==='draft'),joined=rows.filter(c=>c.status!=='draft'&&c.memberStatus?.included);
  $('#campaign-member-list').innerHTML=(drafts.length?`<div class="table-wrap"><table><thead><tr><th>AGIHAN DRAF</th><th>SYARAT / ZON</th><th>PENERIMA</th><th></th></tr></thead><tbody>${drafts.map(c=>`<tr><td><b>${esc(c.title)}</b><br><small>Tarikh agihan ${date(c.startDate)}</small></td><td>${esc(c.selectionRule)} · ${esc(c.zoneCode||'Semua zon')}</td><td>${c.participantCount}${c.maxRecipients?' / '+c.maxRecipients:''}</td><td>${c.memberStatus.included?'<span class="badge">Sudah dipilih</span>':`<button type="button" class="secondary campaign-member-add" data-id="${c.id}">Tambah</button>`}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Tiada agihan berstatus Draf. Cipta agihan di halaman Bantuan terlebih dahulu.</p>')+(joined.length?`<h3>Agihan lain yang melibatkan isi rumah ini</h3><ul>${joined.map(c=>`<li>${esc(c.title)} · ${esc(c.statusLabel)}${c.memberStatus.received?' · telah terima':''}${c.memberStatus.forfeited?' · gugur (diganti)':''}</li>`).join('')}</ul>`:'');
  document.querySelectorAll('.campaign-member-add').forEach(b=>b.onclick=async()=>{b.disabled=true;$('#campaign-member-error').textContent='';try{await api(`/api/aid-campaigns/${b.dataset.id}/participants`,'POST',{memberId:profileMember.id});notice('Isi rumah ditambah ke senarai agihan.');renderMember(await api('/api/aid-campaigns?memberId='+profileMember.id));await load();}catch(e){b.disabled=false;$('#campaign-member-error').textContent=e.message;}});
 }
 $('#campaign-member-close').onclick=()=>$('#campaign-member-dialog').close();

 return {load,available,openForMember,reset(){generation++;campaigns=[];types=[];current=null;candidates=[];editing=null;profileMember=null;$('#campaign-list').replaceChildren();$('#campaign-section').hidden=true;for(const id of ['campaign-editor','campaign-dialog','campaign-member-dialog'])$('#'+id).close();}};
}
