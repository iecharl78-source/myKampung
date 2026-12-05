import {residentFields,housingFields,welfareFields} from './public/resident-fields.js';
import { createHash } from 'node:crypto';

export const memberColumns = ['id','name','phone','birthDate','gender','occupation','address','household','createdAt','updatedAt','address1','address2','district','postcode','state','country','employmentStatus','educationLevel','studyLevel','employerName','employerAddress','employerPhone','employerAddress1','employerAddress2','employerDistrict','employerPostcode','employerState','employerCountry','isActive','deactivatedAt','inactivityReason','identityKey','householdKey',...residentFields,...housingFields,...welfareFields];
export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const nameKey = value => value.normalize('NFKC').toLocaleLowerCase('ms').replace(/[^\p{L}\p{N}]/gu,'');
// Nama ringkas/separa: semua perkataan nama sendiri yang lebih pendek wujud sebagai perkataan penuh dalam nama sendiri yang lain
// (contoh "Afi" dan "Afi Zahin"). Hanya nama sendiri dibandingkan, iaitu sebelum bin/binti/a/l/a/p/anak, supaya
// bapa "Abu" tidak dipadankan dengan anak "Ali Bin Abu". Nama yang sama sepenuhnya disemak berasingan.
const patronymic=new Set(['bin','binti','bt','bte','anak']);
export const nameWords = value => {
  const words=String(value||'').normalize('NFKC').toLocaleLowerCase('ms').replace(/\ba\s*\/\s*[lp]\b/gu,' bin ').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const cut=words.findIndex(w=>patronymic.has(w));return cut===-1?words:words.slice(0,cut);
};
export function partialNameMatch(a,b){
  if(nameKey(a||'')===nameKey(b||''))return false;
  const [short,long]=[nameWords(a),nameWords(b)].sort((x,y)=>x.length-y.length);
  if(!short.length)return false;
  const words=new Set(long);return short.every(w=>words.has(w));
}
export const phoneKey = value => {
  let digits=value.replace(/\D/g,'');
  if (digits.startsWith('0060')) digits=digits.slice(2);
  if (digits.startsWith('60')) digits='0'+digits.slice(2);
  return digits;
};
export function duplicateMatches(member, records, excludedId) {
  const others=records.filter(row=>row.id!==excludedId);
  const matches=others.flatMap(row=>{
    const reasons=[];
    if (nameKey(row.name)===nameKey(member.name)) reasons.push('Nama sama');
    if(member.identificationNumber&&row.identificationNumber===member.identificationNumber)reasons.push('Nombor pengenalan sama');
    if (phoneKey(row.phone)===phoneKey(member.phone)) reasons.push('Nombor telefon sama');
    return reasons.length ? [{id:row.id,name:row.name,phone:row.phone,updatedAt:row.updatedAt,isActive:row.isActive ?? 1,reasons}] : [];
  });
  const people=record=>[{...record,role:'Ahli utama',index:-1},...(record.household || []).map((person,index)=>({...person,role:`Ahli keluarga ${index+1}`,index}))];
  const candidates=people(member), index=new Map();
  for(const row of others) for(const person of people(row)) {
    const key=nameKey(person.name);
    if(!index.has(key)) index.set(key,[]);
    index.get(key).push({row,person});
  }
  function familyMatch(candidate, person, row) {
    const reasons=['Nama sama'];
    if(candidate.birthDate && person.birthDate) reasons.push(candidate.birthDate===person.birthDate ? 'Tarikh lahir sama' : 'Tarikh lahir berbeza — semak identiti');
    else reasons.push('Tarikh lahir belum lengkap — semak identiti');
    const location=row ? `isi rumah ${row.name} (#${row.id})` : 'borang ini';
    return {kind:'family',id:row?.id ?? null,name:person.name,isActive:row?.isActive ?? 1,updatedAt:row?.updatedAt ?? '',candidateIndex:candidate.index,matchedIndex:person.index,reasons,
      context:`${candidate.role}: ${candidate.name} sepadan dengan ${person.role}: ${person.name} dalam ${location}.`};
  }
  for(const candidate of candidates) {
    for(const {row,person} of index.get(nameKey(candidate.name)) || []) {
      // Padanan ahli utama dengan ahli utama telah disemak melalui nama/telefon di atas.
      if(candidate.index===-1 && person.index===-1) continue;
      matches.push(familyMatch(candidate,person,row));
    }
  }
  const partialReasons=(a,b)=>['Nama hampir sama (nama ringkas/separa) — semak identiti',...(a.birthDate&&b.birthDate?[a.birthDate===b.birthDate?'Tarikh lahir sama':'Tarikh lahir berbeza']:[])];
  // Nama ringkas/separa dalam borang yang sama sentiasa diberi amaran.
  for(let i=0;i<candidates.length;i++) for(let j=i+1;j<candidates.length;j++) if(partialNameMatch(candidates[i].name,candidates[j].name)) matches.push({...familyMatch(candidates[i],candidates[j]),reasons:partialReasons(candidates[i],candidates[j])});
  // Isi rumah lain: hanya jika tarikh lahir juga sama, untuk mengelakkan amaran palsu bagi nama biasa.
  for(const candidate of candidates)if(candidate.birthDate)for(const row of others)for(const person of people(row))if(person.birthDate===candidate.birthDate&&(candidate.index!==-1||person.index!==-1)&&partialNameMatch(candidate.name,person.name))matches.push({...familyMatch(candidate,person,row),reasons:partialReasons(candidate,person)});
  for(let i=0;i<candidates.length;i++) for(let j=i+1;j<candidates.length;j++) {
    if(nameKey(candidates[i].name)===nameKey(candidates[j].name)||(candidates[i].identificationNumber&&candidates[i].identificationNumber===candidates[j].identificationNumber)) matches.push({...familyMatch(candidates[i],candidates[j]),...(nameKey(candidates[i].name)!==nameKey(candidates[j].name)?{reasons:['Nombor pengenalan sama — semak identiti']}:{})});
  }
  for(const candidate of candidates)if(candidate.identificationNumber)for(const row of others)for(const person of people(row))if(candidate.identificationNumber===person.identificationNumber&&nameKey(candidate.name)!==nameKey(person.name)&&(candidate.index!==-1||person.index!==-1))matches.push({...familyMatch(candidate,person,row),reasons:['Nombor pengenalan sama — semak identiti']});
  return matches;
}
// No. pengenalan yang sama dengan individu lain (dalam borang ini atau rekod lain) ialah sekatan, bukan amaran:
// nombor yang sama bermaksud orang yang sama. Nombor telah dinormalkan (tanpa ruang/sengkang, huruf besar).
export function identityConflicts(member, records, excludedId) {
  const people=record=>[{...record,role:'Ahli utama'},...(record.household||[]).map((person,index)=>({...person,role:`Ahli keluarga ${index+1}`}))];
  const candidates=people(member).filter(p=>p.identificationNumber), conflicts=[];
  const owners=new Map();
  for(const row of records.filter(r=>r.id!==excludedId))for(const person of people(row))if(person.identificationNumber){if(!owners.has(person.identificationNumber))owners.set(person.identificationNumber,[]);owners.get(person.identificationNumber).push({row,person});}
  // Pengecualian: individu yang sama boleh tercatat dalam dua isi rumah jika salah satu catatan ialah ahli keluarga
  // yang tidak tinggal bersama (contoh anak yang sudah berkahwin: "Tinggal berasingan" di rumah ibu bapa, ahli utama
  // atau pasangan di rumah sendiri). Amaran nama sama masih dipaparkan oleh duplicateMatches.
  const livesElsewhere=p=>p.livesWithMember==='Tidak';
  for(const candidate of candidates)for(const {row,person} of owners.get(candidate.identificationNumber)||[])
    if(!livesElsewhere(candidate)&&!livesElsewhere(person))conflicts.push({identificationNumber:candidate.identificationNumber,id:row.id,context:`${candidate.role}: ${candidate.name} — sama dengan ${person.role}: ${person.name} dalam isi rumah ${row.name} (#${row.id})`});
  for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++)if(candidates[i].identificationNumber===candidates[j].identificationNumber)
    conflicts.push({identificationNumber:candidates[i].identificationNumber,id:null,context:`${candidates[i].role}: ${candidates[i].name} — sama dengan ${candidates[j].role}: ${candidates[j].name} dalam borang ini`});
  return conflicts;
}
export const identityConflictMessage=conflicts=>`No. pengenalan berganda — rekod tidak boleh disimpan. ${conflicts.map(c=>`${c.identificationNumber}: ${c.context}`).join('; ')}. Semak semula nombor tersebut atau buang rekod yang berganda.`;
export function createBackup(members,aid,aidTypes,registrations,community,housing) {
  const contents={format:'myKampung-members',version:housing!==undefined?8:community!==undefined?5:registrations!==undefined?4:aidTypes!==undefined?3:aid===undefined?1:2,createdAt:new Date().toISOString(),members,...(aid===undefined?{}:{aid}),...(aidTypes===undefined?{}:{aidTypes}),...(registrations===undefined?{}:{registrations}),...(community===undefined?{}:{community}),...(housing===undefined?{}:{housing})};
  const backup={...contents,checksum:digest(contents)};
  if((housing&&(housing.zones.length>20000||housing.housingTypes.length>20000)) || (community && (community.announcements.length>20000 || community.events.length>20000)) || members.length>20000 || (aid && aid.length>50000) || (aidTypes && aidTypes.length>20000) || (registrations && registrations.length>20000) || Buffer.byteLength(JSON.stringify(backup))>10*1024*1024) throw Error('Data melebihi had sandaran 10 MB / 20,000 ahli / 50,000 bantuan. Sila gunakan sandaran folder data selepas menghentikan pelayan.');
  return backup;
}
export function readBackup(input, validate) {
  if (!input || input.format!=='myKampung-members' || ![1,2,3,4,5,6,7,8].includes(input.version) || (input.version>=2 && (!Array.isArray(input.aid) || input.aid.length>50000)) || (input.version>=3 && (!Array.isArray(input.aidTypes) || input.aidTypes.length>20000)) || (input.version>=4 && (!Array.isArray(input.registrations) || input.registrations.length>20000)) || (input.version>=5 && (!input.community || !Array.isArray(input.community.announcements) || !Array.isArray(input.community.events) || input.community.announcements.length>20000 || input.community.events.length>20000)) || !Array.isArray(input.members) || input.members.length>20000) throw Error('Format sandaran tidak disokong atau melebihi had 20,000 ahli / 50,000 bantuan.');
  const contents={format:input.format,version:input.version,createdAt:input.createdAt,members:input.members,...(input.version>=2?{aid:input.aid}:{}),...(input.version>=3?{aidTypes:input.aidTypes}:{}),...(input.version>=4?{registrations:input.registrations}:{}),...(input.version>=5?{community:input.community}:{}),...(input.version>=6?{housing:input.housing}:{})};
  if (input.checksum!==digest(contents)) throw Error('Semakan integriti sandaran gagal. Fail mungkin rosak atau diubah.');
  const validTime=value=>typeof value==='string' && Number.isFinite(Date.parse(value));
  if (!validTime(input.createdAt)) throw Error('Tarikh sandaran tidak sah.');
  const ids=new Set(),houseKeys=new Set(),personKeys=new Set();
  return input.members.map(row=>{
    if (!row || !Number.isSafeInteger(row.id) || row.id<=0 || ids.has(row.id) || !validTime(row.createdAt) || !validTime(row.updatedAt)) throw Error('Maklumat ID atau tarikh rekod sandaran tidak sah.');
    ids.add(row.id);
    if(row.identityKey!==undefined && !/^[a-f0-9]{32}$/.test(row.identityKey))throw Error('Maklumat identiti sandaran ahli tidak sah.');
    if(row.identityKey){if(personKeys.has(row.identityKey))throw Error('Maklumat identiti ahli berganda dalam sandaran.');personKeys.add(row.identityKey);}
    if(row.householdKey){if(houseKeys.has(row.householdKey))throw Error('Maklumat identiti isi rumah berganda dalam sandaran.');houseKeys.add(row.householdKey);}
    if(row.householdKey!==undefined&&!/^[a-f0-9]{32}$/.test(row.householdKey))throw Error('Maklumat identiti isi rumah dalam sandaran tidak sah.');
    return {...validate(row),identityKey:row.identityKey??'',householdKey:row.householdKey??'',id:row.id,createdAt:row.createdAt,updatedAt:row.updatedAt};
  });
}
