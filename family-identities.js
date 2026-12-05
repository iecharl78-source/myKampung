import {randomBytes} from 'node:crypto';
export function familyIdentity(person,existing=[]){
 if(person.personKey!==undefined){if(typeof person.personKey!=='string'||!/^[a-f0-9]{32}$/.test(person.personKey))throw Error('Maklumat identiti keluarga tidak sah.');return {personKey:person.personKey};}
 const matches=existing.filter(p=>(person.identificationNumber&&p.identificationNumber===person.identificationNumber)||(!person.identificationNumber&&p.name===person.name&&(p.birthDate||'')===(person.birthDate||'')));
 return matches.length===1&&matches[0].personKey?{personKey:matches[0].personKey}:{};
}
export const newIdentity=()=>randomBytes(16).toString('hex');
// Jejak audit setiap ahli keluarga: hanya ditetapkan oleh pelayan, tidak diterima daripada pelayar.
export const familyAuditFields=['createdAt','createdBy','updatedAt','updatedBy'];
export function familyAudit(person,existing=[],trustInput=false){
 if(trustInput){const out={};for(const k of familyAuditFields){const v=person[k];if(v===undefined||v==='')continue;if(typeof v!=='string'||v.length>200||(k.endsWith('At')&&!Number.isFinite(Date.parse(v))))throw Error('Maklumat audit keluarga tidak sah.');out[k]=v;}return out;}
 const prev=person.personKey?existing.find(p=>p.personKey===person.personKey):null;
 return prev?Object.fromEntries(familyAuditFields.filter(k=>prev[k]).map(k=>[k,prev[k]])):{};
}
export const auditActor=user=>String(user?.fullName||user?.username||'').slice(0,200);
const sameFamilyContent=(a,b)=>{const keys=new Set([...Object.keys(a),...Object.keys(b)].filter(k=>!familyAuditFields.includes(k)));for(const k of keys)if(String(a[k]??'')!==String(b[k]??''))return false;return true;};
export function stampFamilyAudit(household,previous=[],actor='',now=new Date().toISOString()){
 return household.map(person=>{
  const prev=person.personKey?previous.find(p=>p.personKey===person.personKey):null;
  if(!prev)return person.createdAt?person:{...person,createdAt:now,createdBy:actor};
  return sameFamilyContent(person,prev)?person:{...person,updatedAt:now,updatedBy:actor};
 });
}
