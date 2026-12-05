import {todayInMalaysia} from './age.js';
export const maritalStatuses=['Bujang','Berkahwin','Bercerai','Balu/Duda'];
// Manfaat/bantuan OKU: pilihan tetap; 'Lain-lain' disimpan sebagai 'Lain-lain: <keterangan>'.
export const disabilityBenefitOptions=['JKM','Agensi Swasta','Persendirian','NGO','Tiada Bantuan','Lain-lain'];
export function normalizeDisabilityBenefit(value){
 const v=String(value??'').trim();if(!v)return '';
 if(disabilityBenefitOptions.includes(v)&&v!=='Lain-lain')return v;
 const other=v.replace(/^Lain-lain\s*:?\s*/i,'').trim();
 if(!other)throw Error('Sila nyatakan manfaat/bantuan OKU bagi pilihan Lain-lain.');
 // Teks bebas lama dikekalkan di bawah Lain-lain supaya maklumat asal tidak hilang.
 return 'Lain-lain: '+other;
}
export const residentLabels={identificationNumber:'No. pengenalan (MyKad/pasport/surat beranak)',nickname:'Nama panggilan',email:'E-mel',maritalStatus:'Status perkahwinan',monthlyIncome:'Pendapatan bulanan (RM)',disabilityStatus:'Status OKU',disabilityCardNumber:'No. kad OKU',disabilityBenefit:'Manfaat/bantuan OKU',disabilityIncome:'Nilai bantuan OKU bulanan (RM)'};
export const housingLabels={zoneCode:'Kod zon',housingTypeCode:'Kod jenis rumah',houseReference:'No. rujukan rumah/peta',latitude:'Latitud',longitude:'Longitud'};
export const residentFields=Object.keys(residentLabels),housingFields=Object.keys(housingLabels);
export function normalizeResident(input){
 const text=(k,n=200)=>{const v=input[k]??'';if(typeof v!=='string'||v.length>n)throw Error('Maklumat penduduk tidak sah atau terlalu panjang.');return v.trim();};
 const out=Object.fromEntries(residentFields.map(k=>[k,text(k,k==='disabilityBenefit'?500:k==='email'?254:k==='identificationNumber'?30:200)]));
 out.identificationNumber=out.identificationNumber.replace(/[\s-]/g,'').toUpperCase();
 if(out.identificationNumber&&!/^[A-Z0-9]{5,30}$/.test(out.identificationNumber))throw Error('Sila masukkan nombor pengenalan yang sah (5–30 huruf/nombor).');
 if(out.email&&(out.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email)))throw Error('Sila masukkan e-mel yang sah atau kosongkan.');
 if(out.maritalStatus&&!maritalStatuses.includes(out.maritalStatus))throw Error('Sila pilih status perkahwinan yang sah.');
 if(!['','Ya','Tidak'].includes(out.disabilityStatus))throw Error('Sila pilih status OKU yang sah.');
 for(const k of ['monthlyIncome','disabilityIncome'])if(out[k]){if(!/^\d{1,8}(\.\d{1,2})?$/.test(out[k]))throw Error('Maklumat pendapatan mesti nilai RM tidak negatif dengan maksimum dua perpuluhan.');const [w,f='']=out[k].split('.');out[k]=`${Number(w)}.${f.padEnd(2,'0')}`;}
 if(out.disabilityStatus!=='Ya'){out.disabilityCardNumber='';out.disabilityBenefit='';out.disabilityIncome='';}
 else out.disabilityBenefit=normalizeDisabilityBenefit(out.disabilityBenefit);
 return out;
}
export function normalizeHousing(input){
 const result={};for(const k of housingFields){const v=input[k]??'';if(typeof v!=='string'||v.length>100)throw Error('Maklumat rumah atau zon tidak sah.');result[k]=v.trim();}
 for(const k of ['zoneCode','housingTypeCode'])if(result[k]&&!/^[A-Z0-9_-]{1,30}$/.test(result[k]))throw Error('Sila pilih kod zon atau jenis rumah yang sah.');
 if(Boolean(result.latitude)!==Boolean(result.longitude))throw Error('Sila lengkapkan latitud dan longitud bersama-sama atau kosongkan kedua-duanya.');
 for(const [k,max] of [['latitude',90],['longitude',180]])if(result[k]&&(!/^-?\d{1,3}(\.\d{1,8})?$/.test(result[k])||Math.abs(Number(result[k]))>max))throw Error('Maklumat koordinat di luar julat yang sah.');
 return result;
}
// Bantuan daripada agensi luar yang diterima isi rumah: kod katalog pemberi bantuan, dipisahkan koma.
// Penilaian jawatankuasa: status Asnaf manual, 8 golongan asnaf dan keadaan isi rumah (kod katalog).
export const asnafStatuses=['Disahkan','Siasat','Bukan asnaf'];
// Kunci penapis/laporan bagi status Asnaf manual; '' (belum dinilai) dipetakan kepada 'belum'.
export const asnafStatusLabels={disahkan:'Asnaf disahkan',siasat:'Asnaf dalam siasatan',bukan:'Bukan asnaf',belum:'Belum dinilai'};
export const asnafStatusKey=member=>({Disahkan:'disahkan',Siasat:'siasat','Bukan asnaf':'bukan'})[member?.asnafStatus]||'belum';
export const asnafCategories=['Fakir','Miskin','Amil','Muallaf','Riqab','Gharimin','Fisabilillah','Ibnu sabil'];
export const welfareLabels={externalAid:'Bantuan agensi lain',externalAidMonthly:'Jumlah bantuan agensi bulanan (RM)',externalAidAmounts:'Amaun bantuan setiap agensi (RM)',asnafStatus:'Status Asnaf (penilaian)',asnafCategories:'Golongan asnaf',householdConditions:'Keadaan isi rumah',householdConditionsNote:'Keadaan lain (nyatakan)',formReceivedDate:'Tarikh borang diterima'};
export const welfareFields=Object.keys(welfareLabels);
// Medan ini hanya diisi oleh Pentadbir/Petugas; portal ahli dan pendaftaran awam tidak boleh mengubahnya.
export const staffWelfareFields=['asnafStatus','asnafCategories','householdConditions','householdConditionsNote','formReceivedDate'];
const list=(input,key,max=500)=>{const v=input[key]??'';if(typeof v!=='string'||v.length>max)throw Error('Maklumat kebajikan isi rumah tidak sah.');return [...new Set(v.split(',').map(s=>s.trim()).filter(Boolean))];};
export function normalizeWelfare(input){
 const aid=list(input,'externalAid',500);
 for(const code of aid)if(!/^[A-Z0-9_-]{1,30}$/.test(code))throw Error('Sila pilih bantuan agensi lain daripada katalog pemberi bantuan.');
 let externalAidMonthly=input.externalAidMonthly??'';if(typeof externalAidMonthly!=='string')externalAidMonthly=String(externalAidMonthly);externalAidMonthly=externalAidMonthly.trim();
 if(externalAidMonthly){if(!/^\d{1,8}(\.\d{1,2})?$/.test(externalAidMonthly))throw Error('Maklumat jumlah bantuan agensi bulanan mesti nilai RM tidak negatif dengan maksimum dua perpuluhan.');const [w,f='']=externalAidMonthly.split('.');externalAidMonthly=`${Number(w)}.${f.padEnd(2,'0')}`;}
 // Amaun setiap agensi disimpan sebagai 'KOD:amaun,...'; jika ada, jumlah bulanan dikira semula daripadanya.
 const amountsRaw=input.externalAidAmounts??'';if(typeof amountsRaw!=='string'||amountsRaw.length>2000)throw Error('Maklumat amaun bantuan agensi tidak sah.');
 const amounts=new Map();for(const part of amountsRaw.split(',').map(p=>p.trim()).filter(Boolean)){const m=part.match(/^([A-Z0-9_-]{1,30}):(\d{1,8}(?:\.\d{1,2})?)$/);if(!m||amounts.has(m[1]))throw Error('Amaun bantuan agensi mesti nilai RM tidak negatif dengan maksimum dua perpuluhan.');if(aid.includes(m[1]))amounts.set(m[1],Math.round(Number(m[2])*100));}
 const externalAidAmounts=[...amounts].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([code,cents])=>code+':'+(cents/100).toFixed(2)).join(',');
 if(amounts.size){const total=[...amounts.values()].reduce((a,b)=>a+b,0);if(total>9999999999)throw Error('Jumlah bantuan agensi bulanan terlalu besar.');externalAidMonthly=(total/100).toFixed(2);}
 const asnafStatus=typeof input.asnafStatus==='string'?input.asnafStatus.trim():'';
 if(asnafStatus&&!asnafStatuses.includes(asnafStatus))throw Error('Sila pilih status Asnaf yang sah.');
 const categories=list(input,'asnafCategories',200);for(const item of categories)if(!asnafCategories.includes(item))throw Error('Sila pilih golongan asnaf daripada 8 golongan yang disediakan.');
 const conditions=list(input,'householdConditions');for(const code of conditions)if(!/^[A-Z0-9_-]{1,30}$/.test(code))throw Error('Sila pilih keadaan isi rumah yang sah.');
 const householdConditionsNote=typeof input.householdConditionsNote==='string'?input.householdConditionsNote.trim():'';if(householdConditionsNote.length>200)throw Error('Maklumat keadaan lain terlalu panjang (maksimum 200 aksara).');
 // Tarikh borang permohonan/maklumat diterima jawatankuasa; kosong bermaksud belum diterima.
 const formReceivedDate=typeof input.formReceivedDate==='string'?input.formReceivedDate.trim():'';
 if(formReceivedDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(formReceivedDate)||new Date(formReceivedDate+'T00:00:00Z').toISOString().slice(0,10)!==formReceivedDate))throw Error('Sila masukkan tarikh borang diterima yang sah.');
 if(formReceivedDate&&formReceivedDate>todayInMalaysia())throw Error('Sila masukkan tarikh borang diterima yang tidak melebihi hari ini.');
 return {externalAid:aid.sort().join(','),externalAidMonthly,externalAidAmounts,asnafStatus,householdConditionsNote,formReceivedDate,
  // Golongan hanya bermakna jika asnaf disahkan atau dalam siasatan.
  asnafCategories:['Disahkan','Siasat'].includes(asnafStatus)?asnafCategories.filter(o=>categories.includes(o)).join(','):'',householdConditions:conditions.sort().join(',')};
}
