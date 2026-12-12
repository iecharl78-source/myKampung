// Antara muka agihan bantuan: senarai agihan, pilih penerima, kelulusan JK, rekod penerimaan dan cetakan.
import {todayInMalaysia} from './age.js';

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
function cells(r){
 const asnaf=`<b>${esc(r.asnafStatus||'Belum dinilai')}</b>${r.asnafCategories?`<br><small>${esc(commaList(r.asnafCategories))}</small>`:''}`;
 const amounts=String(r.externalAidAmounts||'').split(',').filter(Boolean).map(p=>{const i=p.lastIndexOf(':');return esc(p.slice(0,i))+' '+rm(p.slice(i+1));});
 const agency=amounts.length?amounts.join('<br>')+'<br><small>Jumlah '+rm(r.externalAidMonthly)+'/bulan</small>':commaList(r.externalAid)?esc(commaList(r.externalAid))+(r.externalAidMonthly?`<br><small>${rm(r.externalAidMonthly)}/bulan</small>`:''):(r.externalAidMonthly?rm(r.externalAidMonthly)+'/bulan':'—');
 return [`<b>${esc(r.name)}</b> <small>#${r.memberId}</small>`,esc(r.identificationNumber||'—'),esc(r.phone),r.age??'—',esc(r.occupation||'—'),r.incomeComplete?rm(r.householdIncome):r.householdIncome>0?rm(r.householdIncome)+' <small>(belum lengkap)</small>':'<small>Belum diisi</small>',`${rm(r.perCapita)}<br><small>${guideLabels[r.incomeGuide]||''}</small>`,r.childrenCount,r.schoolChildren,asnaf,(r.conditions.length||r.conditionsNote)?r.conditions.map(c=>`<span class="badge" title="${esc(c.name)}">${esc(c.code)}</span>`).join(' ')+(r.conditionsNote?`<br><small>Lain-lain: ${esc(r.conditionsNote)}</small>`:''):'—',r.formReceivedDate?`✓ ${date(r.formReceivedDate)}`:'<small>Belum</small>',r.disabilityCount||'—',agency,r.aidCount,date(r.lastAidDate)].map(v=>`<td>${v}</td>`).join('');
}
// Kumpulkan baris mengikut zon (data pelayan sudah disusun mengikut zon).
function grouped(rows,width,row){
 let html='',zone=null;
 for(const r of rows){if(r.zoneCode!==zone){zone=r.zoneCode;const count=rows.filter(x=>x.zoneCode===zone).length;html+=`<tr class="zone-group"><th colspan="${width}">${zone?`Zon ${esc(zone)}${r.zoneName?' · '+esc(r.zoneName):''}`:'Belum ditetapkan zon'} (${count})</th></tr>`;}html+=row(r);}
 return html;
}

export function setupAidCampaigns({api,getUser,notice,onAidChanged=()=>{}}){
 const $=selector=>document.querySelector(selector);
 let campaigns=[],types=[],providers=[],zones=[],current=null,candidates=[],editing=null,profileMember=null,generation=0;
 const available=()=>{const user=getUser();return user?.role==='admin'||(user?.role==='petugas'&&Boolean(user.modules?.aid&&user.modules?.members));};
 const admin=()=>getUser()?.role==='admin';
 async function loadZones(){zones=(await api('/api/housing/catalog')).zones;}

 async function load(aidTypes=types,aidProviders=providers){
  types=aidTypes;providers=aidProviders;$('#campaign-section').hidden=!available();if(!available())return;
  const ticket=++generation,result=await api('/api/aid-campaigns');if(ticket!==generation)return;campaigns=result;renderList();
 }
 function renderList(){
  const filter=$('#campaign-filter').value,rows=campaigns.filter(c=>filter==='all'||(filter==='open'?['draft','submitted','approved'].includes(c.status):c.status===filter));
  $('#campaign-list').innerHTML=rows.length?`<div class="table-wrap"><table><thead><tr><th>AGIHAN</th><th>JANGKAAN AGIHAN</th><th>ZON / SYARAT</th><th>PENERIMA</th><th>STATUS</th><th></th></tr></thead><tbody>${rows.map(c=>`<tr><td><b>${esc(c.title)}</b><br><small>${esc(c.typeTitle)} · ${esc(c.provider)}${c.distributionType?' · '+esc(c.distributionType):''}</small></td><td>${date(c.startDate)} – ${date(c.endDate)}</td><td>${esc(c.zoneCode||'Semua zon')}<br><small>${esc(c.selectionRule)}</small></td><td>${c.participantCount}${c.maxRecipients?' / '+c.maxRecipients:''}${c.receivedCount?`<br><small>${c.receivedCount} telah terima</small>`:''}</td><td>${statusPill(c)}</td><td><button type="button" class="quiet campaign-open" data-id="${c.id}">Buka</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Tiada agihan untuk status ini.</p>';
  document.querySelectorAll('.campaign-open').forEach(b=>b.onclick=()=>openDetail(Number(b.dataset.id)).catch(e=>notice(e.message)));
 }

 // Pemberi aktif daripada katalog, serta nilai sedia ada (contoh: pemberi jenis bantuan yang belum dipadankan).
 function providerSelect(current=''){const select=$('#campaign-form').elements.provider,known=providers.some(p=>p.name===current);select.innerHTML='<option value="">Pilih pemberi</option>'+providers.filter(p=>(p.isActive&&p.showInAid!==0)||p.name===current).map(p=>`<option value="${esc(p.name)}">${esc(p.name)}${p.isActive?'':' (tidak aktif)'}</option>`).join('')+(current&&!known?`<option value="${esc(current)}">${esc(current)} (nama lama)</option>`:'');select.value=current;}
 async function openEditor(row=null){
  editing=row;const form=$('#campaign-form');form.reset();$('#campaign-form-error').textContent='';
  try{await loadZones();}catch(e){notice(e.message);return;}
  $('#campaign-editor-title').textContent=row?'Kemas kini agihan':'Agihan baharu';
  form.elements.aidTypeId.innerHTML='<option value="">Pilih jenis bantuan</option>'+types.filter(t=>t.isActive===1||t.id===row?.aidTypeId).map(t=>`<option value="${t.id}">${esc(t.title)}${t.provider?' · '+esc(t.provider):''}${t.isActive?'':' (tidak aktif)'}</option>`).join('');
  form.elements.zoneCode.innerHTML='<option value="">Semua zon</option>'+zones.filter(z=>z.isActive||z.code===row?.zoneCode).map(z=>`<option value="${esc(z.code)}">${esc(z.code)} · ${esc(z.name)}${z.isActive?'':' (tidak aktif)'}</option>`).join('');
  providerSelect(row?.provider||'');
  if(row){for(const key of ['title','distributionType','selectionRule','zoneCode','location','eventTime','arrivalDate','startDate','endDate','quantity','unit','notes'])form.elements[key].value=row[key]??'';form.elements.aidTypeId.value=String(row.aidTypeId);form.elements.maxRecipients.value=row.maxRecipients??'';form.elements.amount.value=row.amountCents===null?'':(row.amountCents/100).toFixed(2);}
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
 $('#campaign-filter').addEventListener('input',renderList);
 $('#campaign-editor-close').onclick=$('#campaign-editor-cancel').onclick=()=>$('#campaign-editor').close();
 $('#campaign-form').onsubmit=async event=>{
  event.preventDefault();const data=Object.fromEntries(new FormData(event.target));data.aidTypeId=Number(data.aidTypeId);if(editing)data.expectedUpdatedAt=editing.updatedAt;$('#campaign-form-error').textContent='';
  try{const result=await api(editing?`/api/aid-campaigns/${editing.id}`:'/api/aid-campaigns',editing?'PUT':'POST',data);const id=editing?.id||result.id;$('#campaign-editor').close();await load();notice('Agihan berjaya disimpan.');await openDetail(id);}
  catch(error){$('#campaign-form-error').textContent=error.message;}
 };

 async function refreshDetail(){current=await api(`/api/aid-campaigns/${current.campaign.id}`);renderDetail();}
 async function openDetail(id){
  current=await api(`/api/aid-campaigns/${id}`);candidates=[];$('#campaign-error').textContent='';$('#campaign-approve-form').hidden=true;
  selectTab('participants');renderDetail();if(!$('#campaign-dialog').open)$('#campaign-dialog').showModal();
 }
 function renderDetail(){
  const c=current.campaign,draft=c.status==='draft';
  $('#campaign-title').textContent=c.title;
  const value=[c.amountCents===null?'':rm(c.amountCents/100),c.quantity===null?'':`${c.quantity} ${c.unit}`].filter(Boolean).join(' + ');
  $('#campaign-info').innerHTML=`<div class="campaign-info-grid"><p><b>Status</b><br>${statusPill(c)}</p><p><b>Jenis bantuan</b><br>${esc(c.typeTitle)} · ${esc(c.category)}</p><p><b>Pemberi / agensi</b><br>${esc(c.provider)}</p><p><b>Tempoh penerima</b><br>${esc(c.distributionType||'—')}</p><p><b>Syarat pemilihan</b><br>${esc(c.selectionRule)}</p><p><b>Zon</b><br>${esc(c.zoneCode||'Semua zon')}</p><p><b>Tarikh masuk bantuan</b><br>${date(c.arrivalDate)}</p><p><b>Jangkaan agihan</b><br>${date(c.startDate)} – ${date(c.endDate)}</p><p><b>Lokasi</b><br>${esc(c.location||'—')}</p><p><b>Masa agihan</b><br>${esc(c.eventTime||'—')}</p><p><b>Setiap penerima</b><br>${esc(value)}</p><p><b>Penerima</b><br>${c.participantCount}${c.maxRecipients?' / '+c.maxRecipients:''} dipilih · ${c.receivedCount} telah terima</p>${c.approvedAt?`<p class="wide"><b>Kelulusan JK</b><br>${esc(c.approvalNote)} · ${esc(c.approvedBy)} · ${new Date(c.approvedAt).toLocaleDateString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})}</p>`:''}${c.notes?`<p class="wide"><b>Catatan</b><br>${esc(c.notes)}</p>`:''}</div>${c.locked?`<p class="campaign-locked">${lockIcon} Agihan selesai dan <b>dikunci</b>. Maklumat agihan dan senarai penerima tidak boleh diubah; dokumen masih boleh ditambah.</p>`:''}`;
  renderDocuments();
  const actions=[];
  if(draft)actions.push(['edit','Kemas kini','secondary'],['submit','Hantar untuk kelulusan JK','primary']);
  if(admin()&&c.status==='submitted')actions.push(['approve','Luluskan (JK)','primary']);
  if(admin()&&c.status==='approved')actions.push(['complete','Tandakan selesai','primary']);
  if(admin()&&['submitted','approved'].includes(c.status)&&!c.receivedCount)actions.push(['return','Kembalikan ke Draf','secondary']);
  if(admin()&&['draft','submitted','approved'].includes(c.status)&&!c.receivedCount)actions.push(['cancel','Batalkan agihan','quiet']);
  actions.push(['print','Cetak senarai penuh (JK)','secondary'],['print-sign','Cetak senarai tandatangan','secondary'],['print-cards','Cetak kad jemputan (A5)','secondary']);
  $('#campaign-actions').innerHTML=actions.map(([key,label,cls])=>`<button type="button" class="${cls} campaign-action" data-action="${key}">${label}</button>`).join('')+(c.status==='submitted'&&!admin()?'<p class="hint">Menunggu kelulusan JK oleh pentadbir. Senarai dikunci.</p>':'');
  document.querySelectorAll('.campaign-action').forEach(b=>b.onclick=()=>action(b.dataset.action));
  $('#campaign-tab-candidates').hidden=!draft;if(!draft)selectTab('participants');
  $('#campaign-tab-participants').textContent=`Penerima dipilih (${current.participants.length})`;
  const receiving=c.status==='approved';$('#campaign-receive-bar').hidden=!receiving;
  if(receiving){const input=$('#campaign-receive-date');input.max=todayInMalaysia();if(!input.value)input.value=todayInMalaysia();}
  const width=columns.length+2;
  $('#campaign-participants').innerHTML=current.participants.length?`<div class="table-wrap"><table class="campaign-table"><thead><tr><th>${receiving?'<input type="checkbox" id="campaign-check-all" aria-label="Tanda semua">':''}</th><th>PENERIMA</th>${columns.map(h=>`<th>${h.toUpperCase()}</th>`).join('')}<th></th></tr></thead><tbody>${grouped(current.participants,width+1,r=>`<tr><td>${receiving&&!r.aidId?`<input type="checkbox" class="campaign-check" value="${r.memberId}" aria-label="Tanda ${esc(r.name)}">`:''}</td><td>${recipientCell(r,c)}</td>${cells(r)}<td>${r.aidId?'<span class="badge">Telah terima</span>':''}${r.reasons.length?`<small class="campaign-reason">${esc(r.reasons.join('; '))}</small>`:''}${draft?`<button type="button" class="quiet campaign-remove" data-id="${r.memberId}">Buang</button>`:''}</td></tr>`)}</tbody></table></div>`:`<p class="hint">Belum ada penerima. ${draft?'Buka tab Pilih penerima atau tambah dari profil ahli.':''}</p>`;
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
  const c=current.campaign,full=c.maxRecipients!==null&&current.participants.length>=c.maxRecipients,width=columns.length+1;
  $('#campaign-candidates').innerHTML=(full?`<p class="warning">Had ${c.maxRecipients} penerima telah dicapai. Buang penerima lain untuk menambah.</p>`:'')+(rows.length?`<div class="table-wrap"><table class="campaign-table"><thead><tr>${columns.map(h=>`<th>${h.toUpperCase()}</th>`).join('')}<th></th></tr></thead><tbody>${grouped(rows,width,r=>`<tr>${cells(r)}<td>${r.included?'<span class="badge">Dipilih</span>':r.reasons.length?`<small class="campaign-reason">${esc(r.reasons.join('; '))}</small>`:`<button type="button" class="secondary campaign-candidate-add" data-id="${r.memberId}" ${full?'disabled':''}>Tambah</button>`}</td></tr>`)}</tbody></table></div><p class="table-footer">${rows.length} isi rumah dipaparkan daripada ${candidates.length}</p>`:'<p class="hint">Tiada isi rumah sepadan dengan penapis.</p>');
  document.querySelectorAll('.campaign-candidate-add').forEach(b=>b.onclick=async()=>{b.disabled=true;$('#campaign-error').textContent='';try{await api(`/api/aid-campaigns/${c.id}/participants`,'POST',{memberId:Number(b.dataset.id)});candidates.find(x=>x.memberId===Number(b.dataset.id)).included=true;await refreshDetail();renderCandidates();await load();}catch(e){b.disabled=false;$('#campaign-error').textContent=e.message;}});
 }
 for(const id of ['campaign-candidate-search','campaign-candidate-zone','campaign-candidate-conditions','campaign-candidate-form','campaign-candidate-eligible','campaign-candidate-new'])$('#'+id).addEventListener('input',renderCandidates);

 async function action(kind){
  const c=current.campaign;$('#campaign-error').textContent='';
  if(kind==='edit')return openEditor(c);
  if(kind==='print')return print();
  if(kind==='print-sign')return printSignList();
  if(kind==='print-cards')return printCards();
  if(kind==='approve'){const form=$('#campaign-approve-form');form.reset();form.hidden=false;form.elements.note.focus();return;}
  const prompts={submit:'Hantar senarai penerima untuk kelulusan JK? Senarai akan dikunci.',complete:'Tandakan agihan ini selesai? Penerima yang belum ditanda tidak lagi boleh direkodkan.',return:'Kembalikan agihan ke Draf? Kelulusan JK (jika ada) akan dikosongkan.',cancel:'Batalkan agihan ini? Senarai penerima kekal untuk rujukan.'};
  if(!window.confirm(prompts[kind]))return;
  try{await api(`/api/aid-campaigns/${c.id}/status`,'POST',{action:kind,expectedUpdatedAt:c.updatedAt});await refreshDetail();await load();notice('Status agihan dikemas kini.');}catch(e){$('#campaign-error').textContent=e.message;}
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
  $('#campaign-print').innerHTML=`<h1>${esc(c.title)}</h1><p>${esc(c.typeTitle)} · ${esc(c.provider)} · Syarat ${esc(c.selectionRule)} · Zon ${esc(c.zoneCode||'semua')} · Jangkaan agihan ${date(c.startDate)} – ${date(c.endDate)}${c.arrivalDate?' · Tarikh masuk bantuan '+date(c.arrivalDate):''}${c.location?' · '+esc(c.location):''}</p><p>Status: ${esc(c.statusLabel)} · ${current.participants.length}${c.maxRecipients?' / '+c.maxRecipients:''} penerima${c.approvedAt?` · Kelulusan JK: ${esc(c.approvalNote)}`:''}</p><table><thead><tr><th>BIL</th>${columns.map(h=>`<th>${h.toUpperCase()}</th>`).join('')}<th>TANDATANGAN</th></tr></thead><tbody>${(()=>{let i=0;return grouped(current.participants,width,r=>`<tr><td>${++i}</td>${cells(r)}<td></td></tr>`);})()}</tbody></table><div class="campaign-signatures"><p>Disediakan oleh:<br><br>………………………………</p><p>Disahkan JK:<br><br>………………………………</p></div><p class="hint">Dicetak ${new Date().toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})}. Mengandungi maklumat peribadi — simpan dengan selamat.</p>`;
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
  $('#campaign-print').innerHTML=`<div class="print-sign"><h1>Senarai penerima: ${esc(c.title)}</h1><p>${esc(c.provider)} · ${longDate(c.startDate)}${c.endDate!==c.startDate?' – '+date(c.endDate):''}${c.eventTime?' · '+esc(c.eventTime):''}${c.location?' · '+esc(c.location):''}</p><table><thead><tr><th>BIL</th><th>NAMA PENERIMA</th><th>NO. KP</th><th>NO. HP</th><th>ZON</th><th>TANDATANGAN</th></tr></thead><tbody>${current.participants.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.recipientName)}${r.recipientKind==='keluarga'?`<br><small>${esc(r.recipientRelationship)} kepada ${esc(r.name)}</small>`:''}</td><td>${esc(r.recipientIdentificationNumber||'—')}</td><td>${esc(r.recipientPhone||'—')}</td><td>${esc(zoneText(r))}</td><td></td></tr>`).join('')}</tbody></table><div class="campaign-signatures"><p>Disediakan oleh:<br><br>………………………………</p><p>Disahkan oleh:<br><br>………………………………</p></div><p class="hint">Dicetak ${new Date().toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})}. Mengandungi maklumat peribadi — simpan dengan selamat.</p></div>`;
  printNow();
 }
 // Kad jemputan A5: satu kad bagi setiap penerima, satu halaman A5 setiap kad.
 function printCards(){
  const c=current.campaign;if(!current.participants.length){$('#campaign-error').textContent='Belum ada penerima untuk dicetak.';return;}
  const when=`${longDate(c.startDate)}${c.endDate!==c.startDate?' hingga '+longDate(c.endDate):''}`;
  $('#campaign-print').innerHTML=current.participants.map((r,i)=>`<article class="invite-card"><header><b>${esc(c.provider)}</b>${c.location?`<span>${esc(c.location)}</span>`:''}</header><p class="invite-no">No. Bilangan: <b>${i+1}</b></p><h2>Penyampaian bantuan<br>${esc(c.title)}</h2><p>Dengan segala hormatnya tuan/puan:</p><p class="invite-name">${esc(r.recipientName)}</p><p class="invite-meta">No. KP: ${esc(r.recipientIdentificationNumber||'—')} · Zon: ${esc(zoneText(r))}</p><p>dijemput hadir untuk menerima sumbangan pada ketetapan berikut:</p><table class="invite-when"><tr><th>Tarikh</th><td>: ${esc(when)}</td></tr><tr><th>Tempat</th><td>: ${esc(c.location||'—')}</td></tr><tr><th>Masa</th><td>: ${esc(c.eventTime||'—')}</td></tr></table><p class="invite-note">Tuan/puan penerima atau ketua keluarga wajib hadir sendiri ke majlis ini. <b>Sila bawa kad ini bersama kad pengenalan</b> pada hari majlis. Kegagalan hadir tanpa sebab munasabah boleh menyebabkan sumbangan diserahkan kepada penerima lain.</p><footer><p>Disahkan oleh:</p><div class="invite-sign"></div><small>Tandatangan &amp; cop</small></footer></article>`).join('');
  printNow();
 }

 async function openForMember(member){
  profileMember=member;$('#campaign-member-error').textContent='';$('#campaign-member-summary').textContent=`Isi rumah: ${member.name} (#${member.id}). Hanya agihan berstatus Draf boleh menerima penerima baharu; kelayakan disemak mengikut syarat agihan.`;
  $('#campaign-member-list').textContent='Memuatkan agihan…';$('#campaign-member-dialog').showModal();
  try{renderMember(await api('/api/aid-campaigns?memberId='+member.id));}catch(e){$('#campaign-member-list').textContent=e.message;}
 }
 function renderMember(rows){
  const drafts=rows.filter(c=>c.status==='draft'),joined=rows.filter(c=>c.status!=='draft'&&c.memberStatus?.included);
  $('#campaign-member-list').innerHTML=(drafts.length?`<div class="table-wrap"><table><thead><tr><th>AGIHAN DRAF</th><th>SYARAT / ZON</th><th>PENERIMA</th><th></th></tr></thead><tbody>${drafts.map(c=>`<tr><td><b>${esc(c.title)}</b><br><small>${date(c.startDate)} – ${date(c.endDate)}</small></td><td>${esc(c.selectionRule)} · ${esc(c.zoneCode||'Semua zon')}</td><td>${c.participantCount}${c.maxRecipients?' / '+c.maxRecipients:''}</td><td>${c.memberStatus.included?'<span class="badge">Sudah dipilih</span>':`<button type="button" class="secondary campaign-member-add" data-id="${c.id}">Tambah</button>`}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Tiada agihan berstatus Draf. Cipta agihan di halaman Bantuan terlebih dahulu.</p>')+(joined.length?`<h3>Agihan lain yang melibatkan isi rumah ini</h3><ul>${joined.map(c=>`<li>${esc(c.title)} · ${esc(c.statusLabel)}${c.memberStatus.received?' · telah terima':''}</li>`).join('')}</ul>`:'');
  document.querySelectorAll('.campaign-member-add').forEach(b=>b.onclick=async()=>{b.disabled=true;$('#campaign-member-error').textContent='';try{await api(`/api/aid-campaigns/${b.dataset.id}/participants`,'POST',{memberId:profileMember.id});notice('Isi rumah ditambah ke senarai agihan.');renderMember(await api('/api/aid-campaigns?memberId='+profileMember.id));await load();}catch(e){b.disabled=false;$('#campaign-member-error').textContent=e.message;}});
 }
 $('#campaign-member-close').onclick=()=>$('#campaign-member-dialog').close();

 return {load,available,openForMember,reset(){generation++;campaigns=[];types=[];current=null;candidates=[];editing=null;profileMember=null;$('#campaign-list').replaceChildren();$('#campaign-section').hidden=true;for(const id of ['campaign-editor','campaign-dialog','campaign-member-dialog'])$('#'+id).close();}};
}
