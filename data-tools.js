import {residentFields,housingFields,welfareFields} from './public/resident-fields.js';
import { createHash } from 'node:crypto';

export const memberColumns = ['id','name','phone','birthDate','gender','occupation','address','household','createdAt','updatedAt','address1','address2','district','postcode','state','country','employmentStatus','educationLevel','studyLevel','employerName','employerAddress','employerPhone','employerAddress1','employerAddress2','employerDistrict','employerPostcode','employerState','employerCountry','isActive','deactivatedAt','inactivityReason','identityKey','householdKey',...residentFields,...housingFields,...welfareFields];
export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const nameKey = value => value.normalize('NFKC').toLocaleLowerCase('ms').replace(/[^\p{L}\p{N}]/gu,'');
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
  for(let i=0;i<candidates.length;i++) for(let j=i+1;j<candidates.length;j++) {
    if(nameKey(candidates[i].name)===nameKey(candidates[j].name)||(candidates[i].identificationNumber&&candidates[i].identificationNumber===candidates[j].identificationNumber)) matches.push({...familyMatch(candidates[i],candidates[j]),...(nameKey(candidates[i].name)!==nameKey(candidates[j].name)?{reasons:['Nombor pengenalan sama — semak identiti']}:{})});
  }
  for(const candidate of candidates)if(candidate.identificationNumber)for(const row of others)for(const person of people(row))if(candidate.identificationNumber===person.identificationNumber&&nameKey(candidate.name)!==nameKey(person.name)&&(candidate.index!==-1||person.index!==-1))matches.push({...familyMatch(candidate,person,row),reasons:['Nombor pengenalan sama — semak identiti']});
  return matches;
}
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
