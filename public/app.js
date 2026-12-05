import {setupBackupMonitor} from './backup-monitor-ui.js';
import {asnafStatusKey,asnafStatusLabels} from './resident-fields.js';
import {setupDataQuality} from './data-quality-ui.js';
import {setupMemberHistory} from './member-history-ui.js';
import {setupSecurity} from './security-ui.js';
import {setupTaskHub} from './task-hub-ui.js';
import {installNavigationGroups} from './navigation.js';
import {setupAdministration} from './administration-ui.js';
import {setupKhairat} from './khairat-ui.js';
import {membershipLabels} from './khairat-membership-ui.js';
import {setupDeaths} from './deaths-ui.js';
import {setupHeadChanges} from './head-changes-ui.js';
import {installButtonIcons} from './ui-icons.js';
import { ageLabel, todayInMalaysia } from './age.js';
import { addressFields, malaysiaStates, postcodeSuggestions } from './address.js';
import { employmentStatuses, educationLevels, studyLevels } from './education.js';
import { memberDetailFields, memberEducationLevels } from './member-details.js';
import { enhancePasswords } from './password-tools.js';
import { setupRegistrations } from './registrations-ui.js';
import { setupReports } from './reports-ui.js';
import { setupAidUI } from './aid-ui.js';
import {attachResidentFields,addFamilyResidentFields,setupHousingCatalog,houseMapLink} from './phase-one-ui.js';
import { setupDashboard } from './dashboard-ui.js';
import { setupPortal } from './portal-ui.js';
import { installFormState } from './form-state.js';
import { familyResidenceAddress } from './family-residence.js';
// Jika borang pernah dihantar sebelum skrip dimuatkan, buang data borang (termasuk kata laluan) daripada bar alamat dan sejarah.
if(location.search){const q=new URLSearchParams(location.search);if(['username','password','code','currentPassword','newPassword'].some(k=>q.has(k)))history.replaceState(null,'',location.pathname+location.hash);}
const $ = selector => document.querySelector(selector);
let members = [], editing = null, duplicateConfirmation = '', restorePreviewToken = '', fileSelection = 0, memberAction = null;
let currentUser=null, users=[], userAction=null, auditPage=1;
let aidCounts=new Map();
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path, method='GET', data) {
  const response = await fetch(path,{method,headers:data ? {'Content-Type':'application/json'} : {},body:data ? JSON.stringify(data) : undefined});
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401 && path !== '/api/login') { members=[]; $('#results').replaceChildren(); $('#editor').close(); showLogin(); }
    const error=Error(result.error || 'Permintaan gagal.'); error.details=result;error.status=response.status; throw error;
  }
  return result;
}
function notice(message) { $('#notice').textContent=message; $('#notice').hidden=!message; }
function hidePassword() {
  $('#login-password').type='password';
  $('#toggle-password').textContent='Tunjuk kata laluan';
  $('#toggle-password').setAttribute('aria-pressed','false');
}
function showLogin() {
  $('#asnaf-filter').value='all';$('#zone-filter').value='all';
  clearTimeout(idleTimer);members=[];editing=null;duplicateConfirmation='';$('#results').replaceChildren();$('#editor').close();$('#member-form').reset();$('#family-fields').replaceChildren();$('#login-form').reset();
  backupUI.reset();qualityUI.reset();historyUI.reset();securityUI.reset();taskHubUI.reset();administrationUI.reset();khairatUI.reset();deathsUI.reset();housingUI.reset();headChangesUI.reset();$('#new-user-section').open=false;document.querySelector('header>span>b').textContent='Selamat datang';homeUI.reset();portalUI.reset();aidCounts.clear();reportsUI.reset();registrationsUI.reset();$('#logout-dialog').close();$('#logout-form').reset();
  aidUI.reset(); hidePassword(); $('#action-dialog').close(); resetMemberAction(); $('#restore-dialog').close(); resetRestore();
  for(const id of ['password-dialog','user-action-dialog']) $('#'+id).close();
  $('#password-form').reset(); $('#user-action-form').reset(); $('#new-user-form').reset(); users=[];$('#user-search').value='';$('#user-role-filter').value='all';$('#user-status-filter').value='all';$('#user-filter-count').textContent=''; currentUser=null;
  for(const id of ['users-list','audit-list','current-user']) $('#'+id).replaceChildren();
  $('#login').hidden=false;
  for(const id of ['administration-panel','khairat-panel','deaths-panel','head-changes-panel','housing-panel','home-panel','portal-panel','community-panel','questions-panel','notifications-panel','profile-review-panel','dashboard','accounts-panel','audit-panel','aid-panel','reports-panel','registrations-panel','logout','current-user','open-password','nav-administration','nav-khairat','nav-deaths','nav-head-changes','nav-housing','nav-home','nav-portal','nav-community','nav-questions','nav-notifications','nav-profile-review','nav-members','nav-aid','nav-accounts','nav-audit','nav-reports','nav-registrations']) $('#'+id).hidden=true;
}
async function load(openHome=false) {
  currentUser=(await api('/api/session')).user;
  scheduleIdle();
  const resident=currentUser.role==='ahli',adminRole=currentUser.role==='admin';
  $('#nav-security').hidden=false;$('#nav-tasks').hidden=!adminRole;$('#nav-member-history').hidden=!adminRole;$('#nav-data-quality').hidden=!adminRole;$('#nav-backup-status').hidden=!adminRole;
  $('#login').hidden=true;
  for(const id of ['nav-khairat','nav-deaths','nav-head-changes','nav-home','logout','current-user','open-password','nav-community','nav-questions','nav-notifications'])$('#'+id).hidden=false;
  $('#nav-administration').hidden=!adminRole;$('#nav-housing').hidden=!adminRole;const catalogReady=residentUI.refresh();catalogReady.catch(()=>{});
  $('#nav-portal').hidden=!resident;$('#nav-profile-review').hidden=!adminRole;
  for(const id of ['nav-members','nav-aid'])$('#'+id).hidden=resident;
  for(const id of ['nav-accounts','nav-audit','nav-reports','nav-registrations'])$('#'+id).hidden=!adminRole;
  if(resident){await catalogReady;$('#current-user').textContent=currentUser.fullName+' · Ahli';if(currentUser.modules.profile)await portalUI.loadMember();else portalUI.reset();if(currentUser.modules.notifications)await portalUI.loadNotifications();await homeUI.load();for(const [module,nav] of Object.entries({profile:'nav-portal',community:'nav-community',questions:'nav-questions',notifications:'nav-notifications',headChanges:'nav-head-changes',deaths:'nav-deaths',khairat:'nav-khairat'}))$('#'+nav).hidden=!currentUser.modules[module];showPanel(!openHome&&currentUser.modules.profile?'portal-panel':'home-panel');return;}
  // Permintaan dijalankan serentak supaya halaman ahli dibuka lebih cepat pada pelayan yang perlahan.
  let counts;[members,counts]=await Promise.all([currentUser.modules.members?api('/api/members'):Promise.resolve([]),currentUser.modules.aid?api('/api/aid-counts'):Promise.resolve([]),catalogReady,currentUser.modules.notifications?portalUI.loadNotifications():null]);
  aidCounts=new Map(counts.map(row=>[row.memberId,row]));
  $('#login').hidden=true; $('#dashboard').hidden=false; $('#logout').hidden=false;
  const admin=currentUser.role==='admin';
  for(const id of ['backup','open-restore','nav-accounts','nav-audit','nav-reports','nav-registrations']) $('#'+id).hidden=!admin;
  for(const id of ['current-user','open-password','nav-members','nav-aid']) $('#'+id).hidden=false;
  $('#current-user').textContent=`${currentUser.fullName} · ${admin?'Pentadbir':'Petugas'}`;
  const showHome=openHome||!currentUser.modules.members;if(showHome)await homeUI.load();if(!admin){for(const [module,nav] of Object.entries({members:'nav-members',aid:'nav-aid',community:'nav-community',questions:'nav-questions',notifications:'nav-notifications',headChanges:'nav-head-changes',deaths:'nav-deaths',khairat:'nav-khairat'}))$('#'+nav).hidden=!currentUser.modules[module];}showPanel(showHome?'home-panel':'dashboard');
  const active=members.filter(m=>m.isActive===1);
  $('#member-count').textContent=active.length; $('#inactive-count').textContent=members.length-active.length;
  $('#family-count').textContent=active.reduce((n,m)=>n+m.household.length,0); render();
}
function memberActionIcon(kind) {
  const paths={edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4Z"/>',deactivate:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',activate:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',delete:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>'};
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[kind]}</svg>`;
}
function asnafLabel(member){const a=member.asnaf,key=asnafStatusKey(member);const money=n=>'RM'+Number(n).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:4});const categories=(member.asnafCategories||'').split(',').filter(Boolean).join(', ');const guide=!a?'':a.state==='incomplete'?`Panduan had: belum lengkap (${a.missingIncomeCount} pendapatan, ${a.unknownResidenceCount} kediaman belum lengkap)`:`Panduan had: per kapita ${money(a.averageIncome)} · ${a.state==='asnaf'?'bawah':'atas'} had ${money(a.thresholdCents/100)}`;return `<span class="asnaf-indicator ${key==='disahkan'?'asnaf-qualified':key==='siasat'?'asnaf-incomplete':''}" title="${esc(categories?'Golongan: '+categories:'Status Asnaf diisi jawatankuasa pada profil isi rumah')}">${esc(asnafStatusLabels[key])}</span><small class="asnaf-calculation">${esc(guide)}</small>`;}
// Nama zon/jenis rumah daripada katalog; kod dipaparkan jika tiada dalam katalog.
function catalogName(list,code,nameOnly=false){if(!code)return '';const row=(residentUI.catalogs()[list]||[]).find(r=>r.code===code);return row?(nameOnly?row.name:`${code} · ${row.name}`):code;}
// Contoh: "Zon B (003)" = nama zon serta ID peta rumah.
function zoneLabel(m){const zone=catalogName('zones',m.zoneCode,true);return (zone||'Zon belum diisi')+(m.houseReference?` (${m.houseReference})`:'');}
// Pilihan penapis zon: zon katalog serta kod zon yang ada pada rekod ahli; pilihan semasa dikekalkan.
function syncZoneFilter(){const select=$('#zone-filter'),current=select.value||'all',codes=new Set([...(residentUI.catalogs().zones||[]).map(z=>z.code),...members.map(m=>m.zoneCode).filter(Boolean)]);select.innerHTML='<option value="all">Semua</option>'+[...codes].sort().map(code=>`<option value="${esc(code)}">${esc(catalogName('zones',code))}</option>`).join('')+'<option value="none">Belum diisi</option>';select.value=[...select.options].some(o=>o.value===current)?current:'all';return select.value;}
function incomeLabel(value){if(value===''||value==null)return 'Belum diketahui';return Number(value)===0?'Tiada pendapatan':'RM'+Number(value).toLocaleString('ms-MY',{minimumFractionDigits:2,maximumFractionDigits:2});}
// Status keahlian khairat isi rumah bagi tahun semasa (dikira pelayan).
function khairatInfo(m){const k=m.khairatMembership||{status:'bukan'},detail=k.status==='aktif'?`Tahun ${k.year}`:k.status==='menunggu'?`Permohonan ${k.pendingYear}`:k.status==='tamat'?`Aktif terakhir: ${k.lastYear}`:'Belum memohon';return `<div class="khairat-info"><span class="khairat-badge khairat-${esc(k.status)}">${esc(membershipLabels[k.status]||k.status)}</span><small>${esc(detail)}</small></div>`;}
function render() {
  const query=$('#search').value.trim().toLocaleLowerCase('ms');
  const filter=$('#status-filter').value,asnafFilter=$('#asnaf-filter').value,zoneFilter=syncZoneFilter();
  const rows=members.filter(m=>(asnafFilter==='all'||asnafStatusKey(m)===asnafFilter)&&(filter==='all' || m.isActive===(filter==='active'?1:0))&&(zoneFilter==='all'||(zoneFilter==='none'?!m.zoneCode:m.zoneCode===zoneFilter)) && [m.name,m.nickname,m.phone,m.address,m.zoneCode,m.houseReference].join(' ').toLocaleLowerCase('ms').includes(query));
  $('#results').innerHTML=rows.length ? `<div class="table-wrap"><table><thead><tr><th>AHLI KOMUNITI</th><th>ASNAF &amp; KHAIRAT</th><th>ALAMAT</th><th>PEKERJAAN &amp; PENDAPATAN</th><th>KELUARGA</th><th class="aid-count-heading">BANTUAN DITERIMA</th><th>STATUS</th><th><span class="sr-only">Tindakan</span></th></tr></thead><tbody>${rows.map(m=>`<tr><td><div class="person"><span class="avatar">${esc(m.name.charAt(0).toUpperCase())}</span><div><b>${esc(m.name)}</b>${m.deathDate?'<span class="death-badge">Meninggal dunia</span>':''}${m.nickname?`<span class="member-line member-nickname">${esc(m.nickname)}</span>`:''}<span class="member-details"><span class="member-line">${esc(m.phone)}</span></span><small>Ahli #${String(m.id).padStart(4,'0')} · ${esc(ageLabel(m.birthDate))}</small></div></div></td><td class="welfare-cell">${asnafLabel(m)}${khairatInfo(m)}</td><td class="address"><span class="member-zone">${esc(zoneLabel(m))}</span>${esc(m.address)}<span class="member-housing">${esc(catalogName('housingTypes',m.housingTypeCode,true)||'Jenis kediaman belum diisi')}</span>${houseMapLink(m)}</td><td class="member-work"><span class="member-occupation">${esc(m.occupation||'Belum diisi')}</span><small>${esc(m.employmentStatus||'Status pekerjaan belum diisi')}<br>Pendapatan: ${esc(incomeLabel(m.monthlyIncome))}</small></td><td class="family-count-cell"><button type="button" class="member-family-count badge" data-id="${m.id}" aria-label="Lihat ${m.household.length} ahli keluarga ${esc(m.name)}">${m.household.length} orang</button><small>Tinggal bersama: ${m.household.filter(p=>p.livesWithMember==='Ya').length}<br>Tinggal berasingan: ${m.household.filter(p=>p.livesWithMember==='Tidak').length}${m.household.some(p=>!['Ya','Tidak'].includes(p.livesWithMember)) ? `<br>Belum dinyatakan: ${m.household.filter(p=>!['Ya','Tidak'].includes(p.livesWithMember)).length}` : ''}</small></td><td class="aid-count-cell"><button type="button" class="member-aid-count badge" data-id="${m.id}" aria-label="Lihat ${aidCounts.get(m.id)?.total || 0} rekod bantuan untuk ${esc(m.name)}">${aidCounts.get(m.id)?.total || 0} bantuan</button><small>Ahli: ${aidCounts.get(m.id)?.primaryCount || 0}<br>Keluarga: ${aidCounts.get(m.id)?.familyCount || 0}<br>Isi rumah: ${aidCounts.get(m.id)?.householdCount || 0}</small></td><td><span class="badge ${m.isActive===0?'inactive-badge':''}">${m.isActive===1?'Aktif':'Tidak aktif'}</span></td><td><div class="row-actions"><button type="button" class="edit action-icon" data-id="${m.id}" title="Lihat / edit: ${esc(m.name)}" aria-label="Lihat / edit: ${esc(m.name)}">${memberActionIcon('edit')}</button><button type="button" class="member-status-action action-icon ${m.isActive===1?'deactivate-icon':'activate-icon'}" data-id="${m.id}" title="${m.isActive===1?'Nyahaktif':'Aktifkan semula'}: ${esc(m.name)}" aria-label="${m.isActive===1?'Nyahaktif':'Aktifkan semula'}: ${esc(m.name)}">${memberActionIcon(m.isActive===1?'deactivate':'activate')}</button>${currentUser?.role==='admin' ? `<button type="button" class="quiet member-history-action" data-id="${m.id}" title="Sejarah perubahan: ${esc(m.name)}">Sejarah</button><button type="button" class="member-delete-action action-icon delete-icon" data-id="${m.id}" title="Padam: ${esc(m.name)}" aria-label="Padam: ${esc(m.name)}">${memberActionIcon('delete')}</button>` : ''}</div></td></tr>`).join('')}</tbody></table></div><div class="table-footer">${rows.length} daripada ${members.length} rekod ahli</div>` : `<div class="empty"><span>⌂</span><h3>${members.length ? 'Tiada rekod untuk carian atau status ini' : 'Mulakan dengan ahli pertama'}</h3><p>${members.length ? 'Cuba carian lain atau pilih status Semua.' : 'Daftarkan ahli komuniti dan maklumat keluarga mereka.'}</p>${members.length ? '' : '<button class="secondary" id="empty-add">＋ Daftar ahli pertama</button>'}</div>`;
  for(const cell of $('#results').querySelectorAll('.aid-count-cell,.aid-count-heading'))cell.hidden=!currentUser?.modules?.aid;
  for(const cell of $('#results').querySelectorAll('.khairat-info'))cell.hidden=!currentUser?.modules?.khairat;
  document.querySelectorAll('.member-history-action').forEach(b=>b.onclick=()=>historyUI.openForMember(Number(b.dataset.id)).catch(e=>notice(e.message)));
  document.querySelectorAll('.edit').forEach(b=>b.onclick=()=>openEditor(members.find(m=>m.id===Number(b.dataset.id))));
  document.querySelectorAll('.member-family-count').forEach(button=>button.onclick=()=>openFamilyList(members.find(member=>member.id===Number(button.dataset.id))));
  document.querySelectorAll('.member-aid-count').forEach(button=>button.onclick=async()=>{
    await openEditor(members.find(member=>member.id===Number(button.dataset.id)),{tab:'aid'});
  });
  document.querySelectorAll('.member-status-action').forEach(b=>b.onclick=()=>openMemberAction('status',members.find(m=>m.id===Number(b.dataset.id))));
  document.querySelectorAll('.member-delete-action').forEach(b=>b.onclick=()=>openMemberAction('delete',members.find(m=>m.id===Number(b.dataset.id))));
  if ($('#empty-add')) $('#empty-add').onclick=()=>openEditor();
}
function openFamilyList(member) {
  if(!member)return;
  const groups=[
    ['Tinggal bersama ahli utama',member.household.filter(p=>p.livesWithMember==='Ya')],
    ['Tinggal berasingan',member.household.filter(p=>p.livesWithMember==='Tidak')],
    ['Belum dinyatakan',member.household.filter(p=>!['Ya','Tidak'].includes(p.livesWithMember))]
  ].filter(([,list],i)=>i<2||list.length);
  const line=(value,cls='')=>value?`<span class="${cls}">${esc(value)}</span>`:'';
  const money=v=>v===''||v==null?'':'RM '+Number(v).toLocaleString('ms-MY',{minimumFractionDigits:0,maximumFractionDigits:2});
  const item=(p,i)=>{
    const address=p.livesWithMember==='Tidak'?familyResidenceAddress(p,member):'';
    const age=ageLabel(p.birthDate).replace('Umur: ','');
    const study=p.employmentStatus==='Pelajar'?[p.educationLevel,p.studyLevel].filter(Boolean).join(' · '):'';
    const oku=p.disabilityStatus==='Ya';
    const when=v=>{const d=new Date(v);return v&&!Number.isNaN(d.getTime())?d.toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur',weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';};
    return `<li class="family-record">
      <span class="family-record-no">${i+1}</span>
      <div class="family-record-who"><span class="avatar">${esc(String(p.name||'?').charAt(0).toUpperCase())}</span><b>${esc(p.relationship||'-')}</b></div>
      <div class="family-record-id"><b class="family-record-name">${esc(p.name)}</b>${p.deathDate?'<span class="death-badge">Meninggal dunia</span>':''}${line(p.nickname?'('+p.nickname+')':'')}${line(p.identificationNumber)}${line(age)}${line(p.phone)}${line(p.email)}${address?`<span class="family-record-address">${esc(address)}</span>`:''}</div>
      <div class="family-record-status">${line(p.maritalStatus||'Status perkahwinan: —','family-record-strong')}${line(p.employmentStatus||'Pekerjaan: —','family-record-strong')}${line(p.monthlyIncome!==''&&p.monthlyIncome!=null?'Pendapatan: '+money(p.monthlyIncome):'')}${line(study)}</div>
      <div class="family-record-oku">${oku?`<span class="family-record-oku-flag">♿ OKU</span>${line(p.disabilityCardNumber)}${line(p.disabilityBenefit)}${line(p.disabilityIncome?'Bantuan: '+money(p.disabilityIncome):'')}`:''}</div>
      <div class="family-record-audit"><span>🕒 Daftar: ${esc(when(p.createdAt)||'Tiada rekod')}</span><span>Oleh: ${esc(p.createdBy||'—')}</span><span>🕒 Kemas kini: ${esc(when(p.updatedAt)||'Belum dikemas kini')}</span><span>Oleh: ${esc(p.updatedBy||'—')}</span></div>
    </li>`;
  };
  $('#family-list-title').textContent='Keluarga '+member.name;
  $('#family-list-body').innerHTML=member.household.length
    ? groups.map(([title,list])=>`<section class="family-list-group"><h3>${esc(title)} <span class="badge">${list.length}</span></h3>${list.length?`<ol class="family-records">${list.map(item).join('')}</ol>`:'<p class="hint">Tiada.</p>'}</section>`).join('')
    : '<p class="hint">Tiada ahli keluarga direkodkan.</p>';
  $('#family-list-close').onclick=()=>$('#family-list-dialog').close();
  $('#family-list-dialog').showModal();
}
function familyField(person={}) {
  const row=document.createElement('div'); row.className='family-row';
  row.innerHTML=`<label>Nama ahli keluarga<input data-field="name" maxlength="200" required value="${esc(person.name)}"></label><label>Hubungan<select data-field="relationship">${['Pasangan','Anak','Ibu','Bapa','Penjaga','Lain-lain'].map(v=>`<option ${v===person.relationship?'selected':''}>${v}</option>`).join('')}</select></label><label>Tarikh lahir<input type="date" data-field="birthDate" value="${esc(person.birthDate)}" max="${new Date().toISOString().slice(0,10)}"></label><button type="button" class="quiet remove-family" aria-label="Buang ahli keluarga">✕</button>`;
  const options=(values,current)=>'<option value="">Sila pilih</option>'+values.map(value=>`<option ${value===current?'selected':''}>${esc(value)}</option>`).join('');
  const details=document.createElement('div'); details.className='family-education';
  details.innerHTML=`<label>Status pekerjaan *<select data-field="employmentStatus" required>${options(employmentStatuses,person.employmentStatus)}</select></label><label data-section="education" hidden>Tahap pendidikan *<select data-field="educationLevel">${options(educationLevels,person.educationLevel)}</select></label><label data-section="study" hidden>Tahap pengajian *<select data-field="studyLevel">${options(studyLevels,person.studyLevel)}</select></label>`;
  row.append(details);
  const status=details.querySelector('[data-field="employmentStatus"]'), education=details.querySelector('[data-field="educationLevel"]'), study=details.querySelector('[data-field="studyLevel"]');
  const updateEducation=()=>{
    const student=status.value==='Pelajar', university=student && education.value==='Universiti';
    details.querySelector('[data-section="education"]').hidden=!student;
    details.querySelector('[data-section="study"]').hidden=!university;
    education.required=student; education.disabled=!student;
    study.required=university; study.disabled=!university;
    if (!student) education.value='';
    if (!university) study.value='';
  };
  status.addEventListener('change',updateEducation); education.addEventListener('change',updateEducation); updateEducation();
  const birthDate=row.querySelector('[data-field="birthDate"]');
  birthDate.max=todayInMalaysia();
  const age=document.createElement('span'); age.className='age-display'; age.setAttribute('aria-live','polite');
  const updateAge=()=>{ age.textContent=ageLabel(birthDate.value); };
  birthDate.after(age); birthDate.addEventListener('input',updateAge); updateAge();
  const remove=row.querySelector('.remove-family');
  remove.textContent='Padam'; remove.setAttribute('aria-label',`Padam ahli keluarga${person.name ? ': '+person.name : ''}`);
  remove.onclick=()=>{
    const name=row.querySelector('[data-field="name"]').value.trim() || 'ahli keluarga ini';
    if(window.confirm(`Padam ${name} daripada senarai keluarga? Perubahan hanya berkuat kuasa selepas menekan Simpan maklumat.`)) { row.remove(); clearDuplicates(); }
  };
  addFamilyResidentFields(row,person);$('#family-fields').append(row);
}
// Tab borang ahli: "profile" (maklumat ahli), "family" (ahli keluarga) atau "aid" (bantuan diterima).
function setEditorTab(tab) {
  const aidTab=document.querySelector('.editor-tab[data-tab="aid"]');
  if(!['profile','family','aid'].includes(tab)||(tab==='aid'&&aidTab.hidden))tab='profile';
  $('#member-form').dataset.tab=tab;
  for(const button of document.querySelectorAll('.editor-tab'))button.setAttribute('aria-selected',String(button.dataset.tab===tab));
  $('#editor').scrollTop=0;
}
document.querySelectorAll('.editor-tab').forEach(button=>button.onclick=()=>setEditorTab(button.dataset.tab));
// Medan wajib dalam tab tersembunyi: buka tab tersebut supaya pelayar boleh menunjukkan medan yang perlu diisi.
// Hanya medan tidak sah yang pertama (yang akan ditunjukkan oleh pelayar) menentukan tab.
let invalidTabChosen=false;
$('#member-form').addEventListener('invalid',event=>{if(invalidTabChosen)return;invalidTabChosen=true;setTimeout(()=>{invalidTabChosen=false;},0);const tab=event.target.closest('#member-family-section')?'family':event.target.closest('#member-aid-section')?'aid':'profile';if($('#member-form').dataset.tab!==tab)setEditorTab(tab);},true);
// Bilangan ahli keluarga pada tab dikemas kini apabila baris ditambah atau dibuang.
const updateFamilyTabCount=()=>{$('#editor-tab-family-count').textContent=$('#family-fields').querySelectorAll('.family-row').length||'';};
new MutationObserver(updateFamilyTabCount).observe($('#family-fields'),{childList:true});
async function openEditor(member,{tab='profile'}={}) {
  editing=member?.id ?? null; $('#member-form').reset(); $('#family-fields').replaceChildren(); clearFormError();
  clearDuplicates();
  try{await residentUI.refresh(member||{});}catch(e){notice(e.message);return;}
  $('#editor-title').textContent=member ? 'Maklumat ahli & keluarga' : 'Daftar ahli baharu';
  $('#member-status-note').textContent=member?.isActive===0 ? `Ahli tidak aktif${member.deactivatedAt ? ' sejak '+new Date(member.deactivatedAt).toLocaleDateString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'}) : ''}. ${member.inactivityReason || ''}` : '';
  $('#member-status-note').hidden=member?.isActive!==0;
  if (member) { for (const key of ['name','phone','birthDate','gender','occupation',...addressFields,...memberDetailFields.filter(field=>field!=='employerAddress')]) $('#member-form').elements[key].value=member[key] ?? ''; member.household.forEach(familyField); }
  updateMemberEducation();
  updatePostcodes();
  updateEmployerPostcodes();
  document.querySelector('.editor-tab[data-tab="aid"]').hidden=!(member&&currentUser.modules.aid);if($('#editor-tab-aid-count'))$('#editor-tab-aid-count').textContent='';updateFamilyTabCount();setEditorTab(tab);
  $('#member-form').elements.birthDate.max=todayInMalaysia(); updateMemberAge(); $('#editor').showModal();$('#editor').scrollTop=0;$('#member-aid-section').hidden=!currentUser.modules.aid;if(currentUser.modules.aid)return aidUI.showMember(member);
}
function updateMemberAge() { $('#member-age').textContent=ageLabel($('#member-form').elements.birthDate.value); }
const selectOptions=values=>'<option value="">Sila pilih</option>'+values.map(value=>`<option>${esc(value)}</option>`).join('');
$('#member-form').elements.employmentStatus.innerHTML=selectOptions(employmentStatuses);
$('#member-form').elements.educationLevel.innerHTML=selectOptions(memberEducationLevels);
$('#member-form').elements.studyLevel.innerHTML=selectOptions(studyLevels);
function updateMemberEducation() {
  const form=$('#member-form'), student=form.elements.employmentStatus.value==='Pelajar', university=form.elements.educationLevel.value==='Universiti';
  $('#member-education-label').textContent=student ? 'Tahap pendidikan semasa *' : 'Tahap pendidikan tertinggi';
  form.elements.educationLevel.required=student;
  for (const option of form.elements.educationLevel.options) if(option.value==='Tiada pendidikan formal') option.disabled=student;
  if (student && form.elements.educationLevel.value==='Tiada pendidikan formal') form.elements.educationLevel.value='';
  $('#member-study-section').hidden=!university;
  form.elements.studyLevel.disabled=!university; form.elements.studyLevel.required=university;
  if (!university) form.elements.studyLevel.value='';
}
for (const key of ['employmentStatus','educationLevel']) $('#member-form').elements[key].addEventListener('change',updateMemberEducation);
function updatePostcodes() {
  const form=$('#member-form'), country=form.elements.country.value.trim().toLowerCase();
  const suggestions=postcodeSuggestions(members,Object.fromEntries(addressFields.map(key=>[key,form.elements[key].value])));
  $('#postcode-options').innerHTML='<option value="">Pilih poskod untuk diisi…</option>'+suggestions.map(code=>`<option value="${code}">${code}</option>`).join('');
  $('#postcode-suggestions').hidden=!suggestions.length;
  $('#postcode-help').textContent=country !== 'malaysia' ? 'Isi kod pos mengikut negara, atau kosongkan jika belum diketahui.' : suggestions.length ? 'Poskod di bawah pernah direkodkan untuk daerah dan negeri ini. Pilih hanya selepas menyemak alamat sebenar; ia mungkin berbeza mengikut kawasan.' : 'Belum ada cadangan setempat. Satu daerah atau negeri mempunyai banyak poskod. Boleh kosongkan dan lengkapkan kemudian.';
  form.elements.postcode.pattern=country==='malaysia' ? '[0-9]{5}' : '.*';
}
$('#state-options').innerHTML=malaysiaStates.map(state=>`<option value="${esc(state)}"></option>`).join('');
for (const key of ['district','state','country']) $('#member-form').elements[key].addEventListener('input',updatePostcodes);
$('#postcode-options').onchange=event=>{ if(event.target.value) $('#member-form').elements.postcode.value=event.target.value; };
function updateEmployerPostcodes() {
  const fields=$('#member-form').elements;
  const address={district:fields.employerDistrict.value,state:fields.employerState.value,country:fields.employerCountry.value};
  const sources=[...members,...members.map(member=>({district:member.employerDistrict,state:member.employerState,country:member.employerCountry,postcode:member.employerPostcode}))];
  const suggestions=postcodeSuggestions(sources,address),malaysia=address.country.trim().toLowerCase()==='malaysia';
  $('#employer-postcode-options').innerHTML='<option value="">Pilih poskod untuk diisi…</option>'+suggestions.map(code=>`<option value="${code}">${code}</option>`).join('');
  $('#employer-postcode-suggestions').hidden=!suggestions.length;
  $('#employer-postcode-help').textContent=suggestions.length ? 'Cadangan berdasarkan rekod setempat bagi daerah dan negeri yang sama. Semak alamat majikan sebelum memilih.' : 'Poskod majikan boleh dikosongkan. Daerah/negeri sahaja tidak menentukan satu poskod; lengkapkan kemudian jika belum diketahui.';
  fields.employerPostcode.pattern=malaysia?'[0-9]{5}':'.*';
}
for(const field of ['employerDistrict','employerState','employerCountry']) $('#member-form').elements[field].addEventListener('input',updateEmployerPostcodes);
$('#employer-postcode-options').onchange=event=>{ if(event.target.value) $('#member-form').elements.employerPostcode.value=event.target.value; };
$('#member-form').elements.birthDate.addEventListener('input',updateMemberAge);
$('#toggle-password').onclick=()=>{
  const visible=$('#login-password').type==='password';
  $('#login-password').type=visible ? 'text' : 'password';
  $('#toggle-password').textContent=visible ? 'Sembunyi kata laluan' : 'Tunjuk kata laluan';
  $('#toggle-password').setAttribute('aria-pressed',String(visible));
};
$('#login-form').onsubmit=async event=>{
  event.preventDefault(); const button=event.target.querySelector('button[type="submit"]'); button.disabled=true; notice('');
  const password=event.target.elements.password.value; hidePassword();
  try { await api('/api/login','POST',{username:event.target.elements.username.value,password,code:event.target.elements.code.value.trim()}); event.target.reset(); await load(true); } catch(e) { notice(e.message); } finally { button.disabled=false; }
};
$('#logout').onclick=()=>{ $('#logout-error').textContent='';$('#logout-dialog').showModal(); };
$('#logout-cancel').onclick=()=>$('#logout-dialog').close();
$('#logout-form').onsubmit=async event=>{event.preventDefault();$('#logout-error').textContent='';try{await api('/api/logout','POST');members=[];$('#results').replaceChildren();showLogin();notice('Anda telah log keluar.');}catch(error){if(error.status===401){showLogin();notice('Sesi telah tamat. Anda telah log keluar.');}else $('#logout-error').textContent=error.message;}};
$('#search').oninput=render; $('#add-member').onclick=()=>openEditor();
$('#status-filter').onchange=render;$('#asnaf-filter').onchange=render;$('#zone-filter').onchange=render;
$('#add-family').onclick=()=>{ if ($('#family-fields').children.length>=30) { showFormError('Maksimum 30 ahli keluarga.'); return; } familyField(); };
$('#editor').addEventListener('close',()=>aidUI.clearMember());
$('#close-editor').onclick=$('#cancel-editor').onclick=()=>$('#editor').close();
function clearDuplicates() { duplicateConfirmation=''; $('#duplicate-warning').hidden=true; $('#duplicate-list').replaceChildren(); }
$('#member-form').addEventListener('input',clearDuplicates);
// Ralat simpan: kotak amaran jelas di atas butang Simpan, dengan pautan ke medan yang perlu dibetulkan jika dapat dikenal pasti.
function clearFormError(){const box=$('#form-error');box.replaceChildren();for(const el of document.querySelectorAll('#member-form .field-error'))el.classList.remove('field-error');}
function showFormError(message,details){
  clearFormError();const form=$('#member-form'),box=$('#form-error');
  const bad=[];
  const icInputs=()=>[form.elements.identificationNumber,...document.querySelectorAll('#family-fields [data-field="identificationNumber"]')].filter(Boolean);
  const familyIssue=/keluarga/i.test(message)&&details?.code!=='IDENTITY_CONFLICT';
  if(details?.code==='IDENTITY_CONFLICT'){
    // No. pengenalan berganda: tandakan medan yang nombornya sama dengan rekod lain.
    const clash=new Set((details.conflicts||[]).map(c=>c.identificationNumber));
    for(const input of icInputs())if(clash.has(input.value.replace(/[\s-]/g,'').toUpperCase()))bad.push(input);
  }else{
    // Medan ahli utama yang disemak oleh mesej "Sila isi nama, alamat dan nombor telefon yang sah."
    if(/nama|alamat|telefon/i.test(message)&&!/keluarga|majikan/i.test(message)){
      if(!form.elements.name.value.trim())bad.push(form.elements.name);
      if(!form.elements.address1.value.trim())bad.push(form.elements.address1);
      if(!/^[+\d\s()-]{7,30}$/.test(form.elements.phone.value.trim()))bad.push(form.elements.phone);
    }
    if(/pengenalan/i.test(message)&&/ahli utama/i.test(message)&&form.elements.identificationNumber&&!form.elements.identificationNumber.value.trim())bad.push(form.elements.identificationNumber);
  }
  if(familyIssue)for(const row of document.querySelectorAll('#family-fields .family-row'))for(const input of row.querySelectorAll('[data-field][required],select[data-field="livesWithMember"]'))if(!input.value.trim())bad.push(input);
  bad.forEach(el=>el.classList.add('field-error'));
  const text=document.createElement('div');text.className='form-error-text';
  const title=document.createElement('strong');title.textContent='Maklumat belum dapat disimpan';
  const body=document.createElement('span');body.textContent=message;text.append(title,body);box.append(text);
  const target=bad[0]||(familyIssue?$('#member-family-section'):null);
  if(target){const tab=target.closest('#member-family-section')?'family':'profile';const go=document.createElement('button');go.type='button';go.className='secondary form-error-go';go.dataset.noIcon='';
    go.textContent=tab==='family'?'Semak tab Ahli keluarga':'Semak medan bertanda merah';
    go.onclick=()=>{setEditorTab(tab);target.scrollIntoView({block:'center',behavior:'smooth'});if(target.focus)target.focus({preventScroll:true});};box.append(go);}
  box.scrollIntoView({block:'nearest',behavior:'smooth'});
}
$('#member-form').addEventListener('input',event=>{if(event.target.classList?.contains('field-error')&&event.target.value.trim())event.target.classList.remove('field-error');});
$('#member-form').onsubmit=async event=>{
  event.preventDefault(); $('#save-member').disabled=true; $('#confirm-duplicate').disabled=true; clearFormError();
  const data=Object.fromEntries(new FormData(event.target));
  data.household=[...document.querySelectorAll('.family-row')].map(row=>Object.fromEntries([...row.querySelectorAll('[data-field]')].map(input=>[input.dataset.field,input.value])));
  // Pengesahan hanya dihantar melalui butang khas, bukan butang Simpan biasa.
  if(event.submitter?.id==='confirm-duplicate') data.duplicateConfirmation=duplicateConfirmation;
  try { await api(editing ? `/api/members/${editing}` : '/api/members',editing ? 'PUT' : 'POST',data); $('#editor').close(); await load(); notice('Maklumat berjaya disimpan.'); } catch(e) {
    showFormError(e.message,e.details);
    if(e.details?.code==='DUPLICATE') {
      duplicateConfirmation=e.details.confirmation;
      $('#duplicate-list').innerHTML=e.details.matches.map(m=>m.kind==='family' ? `<li><b>${esc(m.context)}</b>${m.id===null ? '' : ` · ${m.isActive===0?'Isi rumah tidak aktif':'Isi rumah aktif'}`} — ${esc(m.reasons.join(', '))}</li>` : `<li><b>${esc(m.name)}</b> · #${m.id} · ${esc(m.phone)} · ${m.isActive===0?'Tidak aktif':'Aktif'} — ${esc(m.reasons.join(', '))}</li>`).join('');
      $('#duplicate-warning').hidden=false;
    }
  } finally { $('#save-member').disabled=false; $('#confirm-duplicate').disabled=false; }
};
$('#backup').onclick=async()=>{
  $('#backup').disabled=true;
  try {
    const backup=await api('/api/backup'), url=URL.createObjectURL(new Blob([JSON.stringify(backup)],{type:'application/json'}));
    const link=document.createElement('a'); link.href=url; link.download=`myKampung-sandaran-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;
    document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000);
    notice('Fail sandaran disediakan untuk dimuat turun. Simpan di lokasi selamat; fail mengandungi maklumat peribadi.');
  } catch(error) { notice(error.message); } finally { $('#backup').disabled=false; }
};
function resetRestore() {
  fileSelection++; restorePreviewToken=''; $('#restore-form').reset(); $('#restore-preview').hidden=true; $('#restore-summary').replaceChildren(); $('#restore-error').textContent='';
  $('#restore-form').elements.password.required=false; $('#restore-form').elements.confirmation.required=false;
}
$('#open-restore').onclick=()=>{ resetRestore(); $('#restore-dialog').showModal(); };
$('#close-restore').onclick=()=>{ $('#restore-dialog').close(); resetRestore(); };
$('#restore-dialog').addEventListener('cancel',resetRestore);
$('#restore-file').onchange=async event=>{
  const selection=++fileSelection;
  restorePreviewToken=''; $('#restore-preview').hidden=true; $('#restore-error').textContent='';
  $('#restore-form').elements.password.value=''; $('#restore-form').elements.confirmation.value='';
  const file=event.target.files[0]; if(!file) return;
  try {
    if(file.size>10*1024*1024) throw Error('Had saiz fail sandaran ialah 10 MB.');
    const backup=JSON.parse(await file.text());
    // Elakkan keputusan fail lama menggantikan pilihan fail baharu.
    if(selection!==fileSelection) return;
    const preview=await api('/api/restore/preview','POST',backup);
    if(selection!==fileSelection || !$('#restore-dialog').open) return;
    restorePreviewToken=preview.previewToken;
    $('#restore-summary').textContent=`Sandaran: ${new Date(preview.createdAt).toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})}. Mengandungi ${preview.records} ahli dan ${preview.family} ahli keluarga. ${preview.currentRecords} rekod ahli semasa akan digantikan. ${preview.aid || 0} rekod bantuan dalam sandaran turut dipulihkan.`;
    $('#restore-preview').hidden=false; $('#restore-form').elements.password.required=true; $('#restore-form').elements.confirmation.required=true;
  } catch(error) { if(selection===fileSelection) $('#restore-error').textContent=error instanceof SyntaxError ? 'Fail JSON tidak sah. Pilih fail sandaran myKampung.' : error.message; }
};
$('#restore-form').onsubmit=async event=>{
  event.preventDefault(); if(!restorePreviewToken) return;
  $('#restore-submit').disabled=true; $('#restore-error').textContent='';
  const password=event.target.elements.password.value; event.target.elements.password.value='';
  try {
    const result=await api('/api/restore/confirm','POST',{previewToken:restorePreviewToken,password,confirmation:event.target.elements.confirmation.value});
    $('#restore-dialog').close(); resetRestore(); await load(); notice(`${result.records} rekod ahli dipulihkan. Sandaran sebelum pemulihan disimpan dalam data/backups/${result.safetyBackup}.`);
  } catch(error) { $('#restore-error').textContent=error.message; } finally { $('#restore-submit').disabled=false; }
};


function resetMemberAction() { memberAction=null; $('#action-form').reset(); $('#action-error').textContent=''; }
function openMemberAction(type, member) {
  resetMemberAction(); memberAction={type,member};
  const deleting=type==='delete', activating=member.isActive===0;
  $('#action-title').textContent=deleting ? 'Padam rekod ahli' : activating ? 'Aktifkan semula ahli' : 'Nyahaktif ahli';
  $('#action-summary').textContent=`${member.name} · Ahli #${member.id} · ${member.phone}`;
  $('#action-description').textContent=deleting ? `Rekod ahli ini dan ${member.household.length} ahli keluarga di bawahnya akan dipadam daripada sistem. Rekod ahli lain tidak terjejas. Gunakan Nyahaktif jika ahli hanya berpindah. Sandaran sebelum pemadaman disimpan secara automatik.` : activating ? 'Ahli dan isi rumah ini akan dikira semula dalam statistik aktif. Maklumat sedia ada dikekalkan.' : 'Ahli dan isi rumah ini tidak lagi dikira dalam statistik aktif. Semua maklumat kekal dan boleh dicari melalui penapis Tidak aktif atau Semua.';
  $('#action-delete-fields').hidden=!deleting; $('#action-reason-section').hidden=deleting || activating;
  $('#action-form').elements.password.required=deleting; $('#action-form').elements.confirmation.required=deleting;
  $('#action-submit').textContent=deleting ? 'Padam ahli dan keluarga' : activating ? 'Aktifkan semula' : 'Nyahaktif ahli';
  $('#action-submit').className=deleting?'danger':'primary'; $('#action-dialog').showModal();
}
$('#close-action').onclick=$('#cancel-action').onclick=()=>{ $('#action-dialog').close(); resetMemberAction(); };
$('#action-dialog').addEventListener('cancel',resetMemberAction);
$('#action-form').onsubmit=async event=>{
  event.preventDefault(); if(!memberAction) return;
  const {type,member}=memberAction, form=event.target;
  $('#action-submit').disabled=true; $('#action-error').textContent='';
  const password=form.elements.password.value; form.elements.password.value='';
  try {
    const result=type==='delete' ? await api(`/api/members/${member.id}`,'DELETE',{expectedUpdatedAt:member.updatedAt,expectedName:member.name,confirmation:form.elements.confirmation.value,password}) : await api(`/api/members/${member.id}/status`,'POST',{expectedUpdatedAt:member.updatedAt,active:member.isActive===0,reason:form.elements.reason.value});
    $('#action-dialog').close(); resetMemberAction(); await load();
    notice(type==='delete' ? `Rekod dipadam. Sandaran keselamatan: data/backups/${result.safetyBackup}.` : member.isActive===0 ? 'Ahli telah diaktifkan semula.' : 'Ahli telah dinyahaktifkan. Rekod kekal di bawah penapis Tidak aktif.');
  } catch(error) { $('#action-error').textContent=error.message; } finally { $('#action-submit').disabled=false; }
};

let shownPanel='';
function showPanel(id) {
 const module={dashboard:'members','aid-panel':'aid','portal-panel':'profile','community-panel':'community','questions-panel':'questions','notifications-panel':'notifications','head-changes-panel':'headChanges','deaths-panel':'deaths','khairat-panel':'khairat'}[id];if(currentUser?.role!=='admin'&&module&&!currentUser.modules[module]){notice('Akses modul ini telah dinyahaktifkan oleh pentadbir.');id='home-panel';}shownPanel=id;

  const titles={'backup-status-panel':'Status sandaran','data-quality-panel':'Kualiti data','administration-panel':'Tetapan sistem','khairat-panel':'Khairat kematian','deaths-panel':'Rekod kematian','head-changes-panel':'Pertukaran ketua keluarga','home-panel':'Papan pemuka',dashboard:'Ahli & isi rumah','portal-panel':'Profil saya','community-panel':'Aktiviti & hebahan','questions-panel':'Pertanyaan','notifications-panel':'Notifikasi','profile-review-panel':'Semakan perubahan','aid-panel':'Bantuan','reports-panel':'Laporan','registrations-panel':'Permohonan ahli','accounts-panel':'Akaun pengguna','audit-panel':'Sejarah tindakan','housing-panel':'Katalog komuniti'};document.querySelector('header>span>b').textContent=titles[id]||'myKampung';
  for(const panel of ['backup-status-panel','data-quality-panel','member-history-panel','security-panel','tasks-panel','administration-panel','khairat-panel','deaths-panel','head-changes-panel','housing-panel','home-panel','portal-panel','community-panel','questions-panel','notifications-panel','profile-review-panel','dashboard','accounts-panel','audit-panel','aid-panel','reports-panel','registrations-panel']) $('#'+panel).hidden=panel!==id;
  for(const [nav,panel] of [['nav-backup-status','backup-status-panel'],['nav-data-quality','data-quality-panel'],['nav-member-history','member-history-panel'],['nav-security','security-panel'],['nav-tasks','tasks-panel'],['nav-administration','administration-panel'],['nav-khairat','khairat-panel'],['nav-deaths','deaths-panel'],['nav-head-changes','head-changes-panel'],['nav-housing','housing-panel'],['nav-home','home-panel'],['nav-portal','portal-panel'],['nav-community','community-panel'],['nav-questions','questions-panel'],['nav-notifications','notifications-panel'],['nav-profile-review','profile-review-panel'],['nav-members','dashboard'],['nav-aid','aid-panel'],['nav-reports','reports-panel'],['nav-registrations','registrations-panel'],['nav-accounts','accounts-panel'],['nav-audit','audit-panel']]) $('#'+nav).classList.toggle('active',id===panel);
  navigationUI.activate();
}
$('#nav-members').onclick=async()=>{try{await load();showPanel('dashboard');}catch(error){notice(error.message);}};
async function loadUsers() {
  users=await api('/api/users');
  updateMemberOptions();renderUsers();
}
function renderUsers(){
  const query=$('#user-search').value.trim().toLowerCase(),role=$('#user-role-filter').value,status=$('#user-status-filter').value,visible=users.filter(u=>(role==='all'||u.role===role)&&(status==='all'||u.isActive===(status==='active'?1:0))&&[u.fullName,u.username].join(' ').toLowerCase().includes(query));
  $('#user-filter-count').textContent=`${visible.length} daripada ${users.length} pengguna`;
  $('#users-list').innerHTML=visible.length?`<div class="table-wrap"><table><thead><tr><th>PENGGUNA</th><th>PERANAN</th><th>STATUS</th><th>TINDAKAN</th></tr></thead><tbody>${visible.map(user=>`<tr><td><b>${esc(user.fullName)}</b><br>${esc(user.username)}${user.role==='ahli'?`<small class="user-member-note">${user.memberId?'Ahli #'+user.memberId:'Belum dipautkan kepada ahli'}</small>`:''}</td><td>${({admin:'Pentadbir',petugas:'Petugas',ahli:'Ahli'})[user.role]}</td><td><span class="status-pill" data-state="${user.isActive?'approved':'inactive'}">${user.isActive?'Aktif':'Tidak aktif'}</span></td><td>${user.id===currentUser.id ? '<span class="badge">Akaun anda</span>' : user.isProtected ? '<span class="badge">Pentadbir utama (dilindungi)</span>' : `<div class="user-actions"><button type="button" class="quiet user-status" data-id="${user.id}">${user.isActive?'Nyahaktif':'Aktifkan'}</button>${user.role==='ahli'?`<button class="quiet user-link" data-id="${user.id}">Pautkan ahli (#${user.memberId??'belum dipautkan'})</button>`:''}<button class="quiet user-reset" data-id="${user.id}">Tetap semula kata laluan</button></div>`}</td></tr>`).join('')}</tbody></table></div>`:'<p class="review-empty">Tiada pengguna sepadan. Cuba carian lain atau pilih Semua peranan/status.</p>';
  document.querySelectorAll('.user-status').forEach(button=>button.onclick=()=>openUserAction('status',Number(button.dataset.id)));
  document.querySelectorAll('.user-link').forEach(button=>button.onclick=()=>openUserAction('member',Number(button.dataset.id)));
  document.querySelectorAll('.user-reset').forEach(button=>button.onclick=()=>openUserAction('password',Number(button.dataset.id)));
}
function updateMemberOptions(){const f=$('#new-user-form'),resident=f.elements.newRole.value==='ahli';$('#user-member-section').hidden=!resident;f.elements.memberId.required=resident;f.elements.memberId.innerHTML='<option value="">Pilih ahli</option>'+members.filter(m=>m.isActive&&!users.some(u=>u.memberId===m.id)).map(m=>`<option value="${m.id}">${esc(m.name)} (#${m.id})</option>`).join('');}
$('#new-user-form').elements.newRole.onchange=updateMemberOptions;
for(const id of ['user-search','user-role-filter','user-status-filter'])$('#'+id).addEventListener(id==='user-search'?'input':'change',renderUsers);
$('#nav-accounts').onclick=async()=>{ try { await loadUsers();showPanel('accounts-panel'); } catch(error) { notice(error.message); } };
$('#new-user-form').onsubmit=async event=>{
  event.preventDefault(); const form=event.target,button=form.querySelector('button[type="submit"]');button.disabled=true;$('#new-user-error').textContent='';
  try {
    await api('/api/users','POST',{username:form.elements.newUsername.value,fullName:form.elements.newFullName.value,role:form.elements.newRole.value,password:form.elements.newPassword.value,memberId:Number(form.elements.memberId.value)});
    form.reset();await loadUsers();$('#new-user-section').open=false;notice('Akaun pengguna berjaya dicipta.');
  } catch(error) { $('#new-user-error').textContent=error.message; } finally { form.elements.newPassword.value='';button.disabled=false; }
};
function openUserAction(type,id) {
  const user=users.find(u=>u.id===id);userAction={type,user};$('#user-action-form').reset();$('#user-action-error').textContent='';
  $('#relink-member-section').hidden=type!=='member';const linkSelect=$('#user-action-form').elements.memberId;linkSelect.required=type==='member';linkSelect.innerHTML='<option value="">Pilih ahli</option>'+members.filter(m=>m.isActive&&!users.some(u=>u.memberId===m.id&&u.id!==id)).map(m=>`<option value="${m.id}">${esc(m.name)} (#${m.id})</option>`).join('');linkSelect.value=user.memberId??'';
  $('#user-action-title').textContent=type==='member'?'Pautkan akaun kepada rekod ahli':type==='password'?'Tetap semula kata laluan':user.isActive?'Nyahaktif akaun':'Aktifkan akaun';
  $('#user-action-summary').textContent=`${user.fullName} (${user.username})`;
  $('#reset-password-section').hidden=type!=='password';$('#user-action-form').elements.newPassword.required=type==='password';
  $('#user-action-dialog').showModal();
}
$('#close-user-action').onclick=()=>{ $('#user-action-dialog').close();$('#user-action-form').reset();userAction=null; };
$('#user-action-dialog').addEventListener('cancel',()=>{ $('#user-action-form').reset();userAction=null; });
$('#user-action-form').onsubmit=async event=>{
  event.preventDefault(); if(!userAction) return;
  const {type,user}=userAction,form=event.target;$('#user-action-submit').disabled=true;$('#user-action-error').textContent='';
  const input={currentPassword:form.elements.currentPassword.value,newPassword:form.elements.newPassword.value,active:!user.isActive,memberId:Number(form.elements.memberId.value)};
  form.elements.currentPassword.value='';form.elements.newPassword.value='';
  try { await api(`/api/users/${user.id}/${type}`,'POST',input);$('#user-action-dialog').close();userAction=null;await loadUsers();notice('Akaun pengguna berjaya dikemas kini.'); }
  catch(error) { $('#user-action-error').textContent=error.message; } finally { $('#user-action-submit').disabled=false; }
};
$('#open-password').onclick=()=>{ $('#password-form').reset();$('#password-error').textContent='';$('#password-dialog').showModal(); };
$('#close-password').onclick=()=>{ $('#password-dialog').close();$('#password-form').reset(); };
$('#password-dialog').addEventListener('cancel',()=>$('#password-form').reset());
$('#password-form').onsubmit=async event=>{
  event.preventDefault();const form=event.target;$('#password-error').textContent='';
  if(form.elements.newPassword.value!==form.elements.confirmPassword.value) { $('#password-error').textContent='Kata laluan baharu tidak sepadan.';return; }
  const input={currentPassword:form.elements.currentPassword.value,newPassword:form.elements.newPassword.value};
  form.reset();$('#password-submit').disabled=true;
  try { await api('/api/password','POST',input);showLogin();notice('Kata laluan ditukar. Sila log masuk semula.'); }
  catch(error) { $('#password-error').textContent=error.message; } finally { $('#password-submit').disabled=false; }
};
async function loadAudit() {
  const result=await api(`/api/audit?page=${auditPage}`);
  $('#audit-list').innerHTML=result.rows.length ? `<div class="table-wrap"><table><thead><tr><th>TARIKH (MALAYSIA)</th><th>PENGGUNA</th><th>TINDAKAN</th><th>REKOD</th></tr></thead><tbody>${result.rows.map(row=>`<tr><td>${esc(new Date(row.createdAt).toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'}))}</td><td>${esc(row.actorName)}</td><td>${esc(row.action)}<small>${esc(row.summary)}</small></td><td>${esc(row.targetType)} ${esc(row.targetId)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Belum ada sejarah tindakan.</p>';
  $('#audit-page').textContent=`Halaman ${result.page} · ${result.total} tindakan`;
  $('#audit-prev').disabled=auditPage<=1;$('#audit-next').disabled=auditPage*50>=result.total;
}
$('#nav-audit').onclick=async()=>{ auditPage=1;try { await loadAudit();showPanel('audit-panel'); } catch(error) { notice(error.message); } };
for(const [id,step] of [['audit-prev',-1],['audit-next',1],['audit-refresh',0]]) $('#'+id).onclick=async()=>{ auditPage=Math.max(1,auditPage+step);try { await loadAudit(); } catch(error) { notice(error.message); } };

function syncAidCounts(records) {
  const counts=new Map();
  for(const record of records) {
    if(!counts.has(record.memberId)) counts.set(record.memberId,{total:0,primaryCount:0,familyCount:0,householdCount:0});
    const row=counts.get(record.memberId);row.total++;
    if(record.recipientKind==='ahli')row.primaryCount++;
    if(record.recipientKind==='keluarga')row.familyCount++;
    if(record.recipientKind==='isi_rumah')row.householdCount++;
  }
  aidCounts=counts;render();
}
const deathsUI=setupDeaths({api,getUser:()=>currentUser,showPanel,notice,onChanged:load});
const administrationUI=setupAdministration({api,getUser:()=>currentUser,showPanel,notice,onAsnafChanged:async()=>{const id=currentUser?.id;const rows=await api('/api/members');if(currentUser?.id===id&&currentUser?.role==='admin'){members=rows;render();}}});
const khairatUI=setupKhairat({api,getUser:()=>currentUser,showPanel,notice,onChanged:load});
administrationUI.mountKhairat();
const headChangesUI=setupHeadChanges({api,getUser:()=>currentUser,showPanel,notice,onChanged:load});
const residentUI=attachResidentFields($('#member-form'),{staff:true,welfareBefore:$('#member-family-section')});
const housingUI=setupHousingCatalog({api,getUser:()=>currentUser,showPanel,notice});
const backupUI=setupBackupMonitor({api,getUser:()=>currentUser,showPanel,notice});
const homeUI=setupDashboard({api,getUser:()=>currentUser,showPanel,notice,onBackupStatus:()=>backupUI.refreshSummary()});
const portalUI=setupPortal({api,showPanel,getUser:()=>currentUser,notice,refreshMembers:()=>load()});
const aidUI=setupAidUI({api,showPanel,getUser:()=>currentUser,notice,onRecordsChanged:syncAidCounts});
const registrationsUI=setupRegistrations({api,showPanel,notice,refreshMembers:load});
const reportsUI=setupReports({api,showPanel,notice});
const refreshPasswords=enhancePasswords();
document.addEventListener('submit',refreshPasswords,true);
document.addEventListener('form-idle',refreshPasswords,true);
const changeReason=document.createElement('label');changeReason.className='change-reason';changeReason.textContent='Catatan perubahan (pilihan)';const changeReasonField=document.createElement('textarea');changeReasonField.name='changeReason';changeReasonField.maxLength=1000;changeReasonField.rows=2;changeReason.append(changeReasonField);$('#member-form .modal-footer').before(changeReason);
// Ralat simpan dipaparkan betul-betul di atas butang Batal/Simpan.
$('#member-form .modal-footer').before($('#form-error'));
const qualityUI=setupDataQuality({api,getUser:()=>currentUser,showPanel,notice,onOpenMember:async id=>{await load();const member=members.find(m=>m.id===id);if(!member)throw Error('Rekod ahli tidak lagi ditemui. Muat semula laporan.');await openEditor(member);}});
const historyUI=setupMemberHistory({api,getUser:()=>currentUser,showPanel,notice});
const securityUI=setupSecurity({api,getUser:()=>currentUser,showPanel,notice});
const taskHubUI=setupTaskHub({api,getUser:()=>currentUser,showPanel,notice});
let idleTimer,lastInteraction=Date.now();
function scheduleIdle(){lastInteraction=Date.now();clearTimeout(idleTimer);idleTimer=setTimeout(checkIdle,1800000);}
function checkIdle(){if(!currentUser)return;if(Date.now()-lastInteraction>=1800000){showLogin();notice('Sesi tamat selepas 30 minit tanpa aktiviti. Sila log masuk semula.');}else{clearTimeout(idleTimer);idleTimer=setTimeout(checkIdle,1800000-(Date.now()-lastInteraction));}}
for(const name of ['pointerdown','keydown'])document.addEventListener(name,e=>{if(currentUser&&e.isTrusted)scheduleIdle();},true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkIdle();});
const navigationUI=installNavigationGroups();
installFormState();installButtonIcons();
// Menu: maklum balas segera, abaikan klik berulang semasa memuatkan, dan klik terakhir menentukan halaman.
{let navSeq=0,latestDone=0,latestPanel='';
 for(const button of document.querySelectorAll('button.nav')){const handler=button.onclick;if(!handler)continue;
  button.onclick=async function(event){
   if(button.getAttribute('aria-busy')==='true')return;
   const ticket=++navSeq;button.setAttribute('aria-busy','true');document.body.classList.add('nav-loading');
   try{return await handler.call(this,event);}
   finally{
    button.removeAttribute('aria-busy');
    if(ticket===navSeq){latestDone=ticket;latestPanel=shownPanel;}
    else if(latestDone===navSeq&&latestPanel&&shownPanel!==latestPanel)showPanel(latestPanel); // Klik lama selesai lewat: kekalkan halaman klik terbaru.
    if(!document.querySelector('button.nav[aria-busy="true"]'))document.body.classList.remove('nav-loading');
   }
  };}
}
try { await load(true); } catch(e) { showLogin(); if(e.message !== 'Sila log masuk.') notice(e.message); }
