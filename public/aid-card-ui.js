// Kad jemputan agihan: penjana kad (kepala surat + teks daripada tetapan) dan halaman tetapan untuk pentadbir.
import {todayInMalaysia} from './age.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=value=>value?value.split('-').reverse().join('/'):'—';
export const longDate=value=>{if(!value)return '—';const d=new Date(value+'T00:00:00');return `${date(value)} (${d.toLocaleDateString('ms-MY',{weekday:'long'})})`;};
const textKeys=['numberLabel','heading','greeting','invitation','timeNote','note','signLabel'],headKeys=['orgName','address','contact'];

// Teks tetapan: dilepaskan (escape) dahulu, kemudian **tebal**, baris baharu dan pemegang tempat {agihan} {pemberi} {tarikh} {tempat} {masa}.
export function fillText(template,values={}){
 return esc(template).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>').replace(/\{(agihan|pemberi|tarikh|tempat|masa)\}/g,(_,key)=>esc(values[key]??''));
}
const logoUrl=(logos,position)=>logos?.[position]?`/api/aid-card-settings/logo/${position}?v=${encodeURIComponent(logos[position].version)}`:'';

// Satu kad A5. card = {settings,logos} daripada /api/aid-card-settings; recipient mempunyai number, recipientName, No. KP dan zon.
export function renderInviteCard(card,campaign,r){
 const s=card.settings,logos=card.logos||{};
 const values={agihan:campaign.cardTitle||campaign.title,pemberi:campaign.provider,tarikh:longDate(campaign.startDate),tempat:campaign.location||'—',masa:campaign.eventTime||'—'};
 const logo=position=>logoUrl(logos,position)?`<img src="${logoUrl(logos,position)}" alt="Logo ${position==='left'?'kiri':'kanan'}">`:'';
 const head=(s.orgName||s.address||s.contact||logos.left||logos.right)
  ?`<div class="invite-letterhead"><div class="invite-logo">${logo('left')}</div><div class="invite-org">${s.orgName?`<b>${fillText(s.orgName,values)}</b>`:''}${s.address?`<span>${fillText(s.address,values)}</span>`:''}${s.contact?`<span>${fillText(s.contact,values)}</span>`:''}</div><div class="invite-logo">${logo('right')}</div></div>`
  :`<header><b>${esc(campaign.provider)}</b>${campaign.location?`<span>${esc(campaign.location)}</span>`:''}</header>`;
 const zone=r.zoneCode?`${r.zoneCode}${r.zoneName?' · '+r.zoneName:''}`:'—';
 return `<article class="invite-card">${head}${s.numberLabel?`<p class="invite-no">${esc(s.numberLabel)}: <b>${esc(r.number)}</b></p>`:''}<h2>${fillText(s.heading,values)}</h2>${s.greeting?`<p>${fillText(s.greeting,values)}</p>`:''}<p class="invite-name">${esc(r.recipientName)}</p><p class="invite-meta">No. KP: ${esc(r.recipientIdentificationNumber||'—')} · Zon: ${esc(zone)}</p>${s.invitation?`<p>${fillText(s.invitation,values)}</p>`:''}<table class="invite-when"><tr><th>Tarikh</th><td>: ${esc(values.tarikh)}</td></tr><tr><th>Tempat</th><td>: ${esc(values.tempat)}</td></tr><tr><th>Masa</th><td>: ${esc(values.masa)}${s.timeNote?' '+fillText(s.timeNote,values):''}</td></tr></table>${s.note?`<p class="invite-note">${fillText(s.note,values)}</p>`:''}<footer><p>${esc(s.signLabel)}</p><div class="invite-sign"></div><small>Tandatangan &amp; cop</small></footer></article>`;
}
// Tunggu logo dimuatkan sebelum dialog cetak dibuka.
export function imagesReady(container){return Promise.all([...container.querySelectorAll('img')].map(img=>img.complete?null:new Promise(resolve=>{img.onload=img.onerror=resolve;})));}

function fileData(file){return new Promise((resolve,reject)=>{if(!file||!file.size||file.size>1024*1024)return reject(Error('Sila pilih logo PNG atau JPG (maksimum 1 MB).'));const reader=new FileReader();reader.onload=()=>resolve({fileName:file.name,base64:String(reader.result).split(',')[1]});reader.onerror=()=>reject(Error('Logo tidak dapat dibaca. Sila pilih fail semula.'));reader.readAsDataURL(file);});}

export function setupAidCardSettings({api,getUser,notice}){
 const $=selector=>document.querySelector(selector),form=$('#aid-card-form');
 let data=null,generation=0;
 const sample=()=>({title:'Penyampaian Wang Zakat Aidilfitri 1446H/2025',cardTitle:'',provider:form.elements.orgName.value||'Pemberi bantuan',startDate:todayInMalaysia(),location:'Masjid Kampung',eventTime:'4.30 petang'});
 function current(){const settings={};for(const key of [...headKeys,...textKeys])settings[key]=form.elements[key].value;return settings;}
 function preview(){if(!data)return;$('#aid-card-preview').innerHTML=renderInviteCard({settings:current(),logos:data.logos},sample(),{number:1,recipientName:'Nama Penerima',recipientIdentificationNumber:'800101-02-1234',zoneCode:'A',zoneName:'Kampung A'});}
 function renderLogos(){
  for(const position of ['left','right']){
   const logo=data.logos[position],box=$(`#aid-card-logo-${position}`);
   box.querySelector('.aid-card-logo-thumb').innerHTML=logo?`<img src="${logoUrl(data.logos,position)}" alt="Logo ${position==='left'?'kiri':'kanan'}"><small>${esc(logo.fileName)}</small>`:'<small>Belum ada logo</small>';
   box.querySelector('.aid-card-logo-remove').hidden=!logo;
  }
 }
 function fill(values){for(const key of [...headKeys,...textKeys])form.elements[key].value=values[key]??'';}
 async function load(){
  if(getUser()?.role!=='admin')return;
  const ticket=++generation,result=await api('/api/aid-card-settings');if(ticket!==generation)return;
  data=result;fill(data.settings);renderLogos();preview();
  $('#aid-card-updated').textContent=data.updatedAt?`Dikemas kini oleh ${data.updatedBy} pada ${new Date(data.updatedAt).toLocaleString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'})}`:'Belum disimpan · menggunakan teks asal';
 }
 form.addEventListener('input',preview);
 $('#aid-card-defaults').onclick=()=>{if(!data)return;for(const key of textKeys)form.elements[key].value=data.defaults[key];preview();notice('Teks asal dipulihkan dalam borang. Tekan Simpan untuk menggunakannya.');};
 form.onsubmit=async event=>{
  event.preventDefault();$('#aid-card-error').textContent='';
  try{await api('/api/aid-card-settings','PUT',{...current(),expectedUpdatedAt:data?.updatedAt||''});await load();notice('Tetapan kad jemputan disimpan.');}catch(e){$('#aid-card-error').textContent=e.message;}
 };
 for(const position of ['left','right']){
  const box=$(`#aid-card-logo-${position}`),input=box.querySelector('input[type=file]');
  input.onchange=async()=>{$('#aid-card-error').textContent='';try{await api(`/api/aid-card-settings/logo/${position}`,'POST',{file:await fileData(input.files[0])});input.value='';await load();notice('Logo dimuat naik.');}catch(e){input.value='';$('#aid-card-error').textContent=e.message;}};
  box.querySelector('.aid-card-logo-remove').onclick=async()=>{if(!window.confirm('Buang logo ini daripada kad jemputan?'))return;try{await api(`/api/aid-card-settings/logo/${position}/remove`,'POST',{});await load();notice('Logo dibuang.');}catch(e){$('#aid-card-error').textContent=e.message;}};
 }
 return {load,reset(){generation++;data=null;form.reset();$('#aid-card-preview').replaceChildren();$('#aid-card-error').textContent='';}};
}
