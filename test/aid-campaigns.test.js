import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomBytes} from 'node:crypto';
import {normalizeWelfare} from '../public/resident-fields.js';
import {eligibilityReasons} from '../aid-campaigns.js';
import {todayInMalaysia} from '../public/age.js';
import {registrationData} from '../registrations.js';
import {normalizeResident} from '../public/resident-fields.js';

test('Kebajikan isi rumah: agensi, jumlah bulanan, status Asnaf, golongan dan keadaan disahkan',()=>{
 assert.equal(normalizeWelfare({externalAid:'ZAKAT, JKM,ZAKAT'}).externalAid,'JKM,ZAKAT');
 assert.equal(normalizeWelfare({}).externalAid,'');
 assert.throws(()=>normalizeWelfare({externalAid:'bank kecil'}));
 assert.equal(normalizeWelfare({externalAidMonthly:'1000'}).externalAidMonthly,'1000.00');
 assert.throws(()=>normalizeWelfare({externalAidMonthly:'-5'}));
 const w=normalizeWelfare({asnafStatus:'Disahkan',asnafCategories:'Miskin,Fakir,Miskin',householdConditions:'SU,IT'});
 assert.equal(w.asnafCategories,'Fakir,Miskin');assert.equal(w.householdConditions,'IT,SU');
 assert.equal(normalizeWelfare({asnafStatus:'Bukan asnaf',asnafCategories:'Fakir'}).asnafCategories,'','golongan dikosongkan jika bukan asnaf');
 for(const input of [{asnafStatus:'Ya'},{asnafStatus:'Disahkan',asnafCategories:'Kaya'},{householdConditions:'it kecil'}])assert.throws(()=>normalizeWelfare(input));
});

test('Pendaftaran awam tidak boleh mengisi penilaian Asnaf, keadaan atau tarikh borang',()=>{
 const data=registrationData({employmentStatus:'Bekerja',household:[],asnafStatus:'Disahkan',asnafCategories:'Fakir',householdConditions:'IT',householdConditionsNote:'Yatim',formReceivedDate:'2026-01-01'},input=>input);
 for(const key of ['asnafStatus','asnafCategories','householdConditions','householdConditionsNote','formReceivedDate'])assert.equal(data[key],'',key);
});

test('Manfaat OKU: pilihan tetap, Lain-lain wajib dinyatakan, teks lama dikekalkan di bawah Lain-lain',()=>{
 const oku=v=>normalizeResident({disabilityStatus:'Ya',disabilityBenefit:v}).disabilityBenefit;
 assert.equal(oku('JKM'),'JKM');assert.equal(oku('Tiada Bantuan'),'Tiada Bantuan');assert.equal(oku('Lain-lain: Zakat OKU'),'Lain-lain: Zakat OKU');assert.equal(oku('Elaun bulanan'),'Lain-lain: Elaun bulanan');assert.equal(oku(''),'');
 assert.throws(()=>oku('Lain-lain'));assert.throws(()=>oku('Lain-lain:  '));
 assert.equal(normalizeResident({disabilityStatus:'Tidak',disabilityBenefit:'JKM'}).disabilityBenefit,'');
 assert.throws(()=>normalizeWelfare({formReceivedDate:'2999-01-01'}),'tarikh borang masa hadapan ditolak');
});

test('Syarat pemilihan: Ketat Asnaf disahkan sahaja, Sederhana termasuk Siasat, Umum semua; zon dihormati',()=>{
 const m=asnafStatus=>({isActive:1,zoneCode:'A',asnafStatus}),rule=(selectionRule,zoneCode='')=>({selectionRule,zoneCode});
 assert.deepEqual(eligibilityReasons(rule('Ketat','A'),m('Disahkan')),[]);
 for(const s of ['Siasat','Bukan asnaf',''])assert.equal(eligibilityReasons(rule('Ketat'),m(s)).length,1,'Ketat menolak '+s);
 assert.deepEqual(eligibilityReasons(rule('Biasa'),m('')),[]);
 for(const s of ['Disahkan','Siasat'])assert.deepEqual(eligibilityReasons(rule('Sederhana'),m(s)),[]);
 for(const s of ['Bukan asnaf',''])assert.equal(eligibilityReasons(rule('Sederhana'),m(s)).length,1);
 assert.deepEqual(eligibilityReasons(rule('Umum'),m('')),[]);
 assert.equal(eligibilityReasons(rule('Umum','B'),m('Disahkan'))[0],'Di luar zon agihan');
 assert.equal(eligibilityReasons(rule('Umum'),{...m('Disahkan'),isActive:0})[0],'Isi rumah tidak aktif');
});

test('Agihan API: jenis, calon, had, kelulusan JK, penerimaan dan sekatan pemulihan',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'kampung-campaign-')),password=randomBytes(16).toString('hex');
 const child=spawn(process.execPath,['server.js'],{cwd:new URL('../',import.meta.url),env:{...process.env,DATA_DIR:dir,HOST:'127.0.0.1',PORT:'0',ADMIN_PASSWORD:password,COOKIE_SECURE:'0'},stdio:['ignore','pipe','pipe']});
 try{
  const base=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err||'Timeout')),10000);child.stderr.on('data',v=>err+=v);child.stdout.on('data',v=>{out+=v;const m=out.match(/port (\d+)/);if(m){clearTimeout(timer);resolve(`http://127.0.0.1:${m[1]}`);}});child.on('exit',()=>{clearTimeout(timer);reject(Error(err));});});
  let admin='';const req=(path,method='GET',data,cookie=admin)=>fetch(base+path,{method,headers:{Cookie:cookie,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
  let r=await req('/api/login','POST',{password});admin=r.headers.get('set-cookie').split(';')[0];
  for(const code of ['A','B'])assert.equal((await req('/api/housing/zones','POST',{code,name:'Kampung '+code,isActive:1})).status,201);

  assert.equal((await req('/api/aid-types','POST',{title:'Salah',category:'Makanan',maxRecipients:'abc'})).status,400);
  assert.equal((await req('/api/aid-types','POST',{title:'Salah',category:'Makanan',selectionRule:'Longgar'})).status,400);
  const seeded=(await (await req('/api/housing/catalog')).json()).providers;assert.ok(['JKM','EKASIH','ZAKAT','KHAIRAT','MADA','KPKM','LAIN'].every(code=>seeded.some(p=>p.code===code)),'katalog pemberi dimulakan');
  assert.equal((await req('/api/aid-types','POST',{title:'Foodbank LZNK',category:'Makanan',provider:'LZNK'})).status,400,'pemberi luar katalog ditolak');
  assert.equal((await req('/api/housing/providers','POST',{code:'LZNK',name:'LZNK',isActive:1})).status,201);
  assert.equal((await req('/api/housing/providers','POST',{code:'LZNK2',name:'lznk',isActive:1})).status,409,'nama pemberi unik');
  r=await req('/api/aid-types','POST',{title:'Foodbank LZNK',category:'Makanan',provider:'LZNK',distributionType:'Sekali (one-off)',selectionRule:'Ketat',maxRecipients:'2',isActive:1});assert.equal(r.status,201);const typeId=(await r.json()).id;
  r=await req('/api/aid-types','POST',{title:'Bantuan Jumaat',category:'Makanan',provider:'LZNK',distributionType:'Mingguan',selectionRule:'Umum',isActive:1});assert.equal(r.status,201,await r.clone().text());
  const weekly=(await (await req('/api/aid-types')).json()).find(t=>t.title==='Bantuan Jumaat');assert.equal(weekly.selectionRule,'Biasa','Umum lama ditukar kepada Biasa');assert.equal(weekly.distributionType,'Mingguan');
  const catalog2=await (await req('/api/housing/catalog')).json();assert.ok(catalog2.conditions.some(c=>c.code==='TERLANTAR'));assert.ok(['LZNK-BLN','LZNK-RMH','SWASTA','NGO','SOCSO'].every(code=>catalog2.providers.some(p=>p.code===code)));
  const type=(await (await req('/api/aid-types')).json()).find(t=>t.id===typeId);assert.equal(type.maxRecipients,2);assert.equal(type.selectionRule,'Ketat');
  // Pilihan borang pemberi: lalai kedua-dua borang; borang bantuan sahaja tidak boleh ditanda pada Maklumat ahli, dan sebaliknya.
  assert.ok(catalog2.providers.every(p=>p.showInAid===1&&p.showInMember===1),'pemberi sedia ada dipaparkan dalam kedua-dua borang');
  assert.equal((await req('/api/housing/providers','POST',{code:'TIADABORANG',name:'Tiada Borang',isActive:1,showInAid:0,showInMember:0})).status,400,'sekurang-kurangnya satu borang');
  assert.equal((await req('/api/housing/providers','POST',{code:'MRT',name:'Masjid Rahmani Tgk2',isActive:1,showInAid:1,showInMember:0})).status,201);
  assert.equal((await req('/api/housing/providers','POST',{code:'AHLISAHAJA',name:'Ahli Sahaja',isActive:1,showInAid:0,showInMember:1})).status,201);
  assert.equal((await req('/api/aid-types','POST',{title:'Kurma Masjid',category:'Makanan',provider:'Masjid Rahmani Tgk2',isActive:1})).status,201,'borang bantuan menerima pemberi borang bantuan');
  assert.equal((await req('/api/aid-types','POST',{title:'Salah borang',category:'Makanan',provider:'Ahli Sahaja',isActive:1})).status,400,'pemberi Maklumat ahli sahaja ditolak dalam borang bantuan');
  assert.equal((await req('/api/members','POST',{name:'Borang Salah',phone:'0139999997',address1:'X',country:'Malaysia',household:[],externalAid:'MRT'})).status,400,'pemberi borang bantuan sahaja ditolak dalam Maklumat ahli');
  const mrt=(await (await req('/api/housing/catalog')).json()).providers.find(p=>p.code==='MRT');
  assert.equal((await req('/api/housing/providers/'+mrt.id,'PUT',{code:'MRT',name:mrt.name,isActive:1,showInAid:1,showInMember:1,expectedUpdatedAt:mrt.updatedAt})).status,200);
  assert.equal((await (await req('/api/housing/catalog')).json()).providers.find(p=>p.code==='MRT').showInMember,1);

  const ids={};let n=0;
  const add=async(key,extra)=>{n++;const res=await req('/api/members','POST',{name:'Ketua '+key,phone:'01300000'+String(n).padStart(2,'0'),address1:'Rumah '+key,country:'Malaysia',employmentStatus:'Tidak bekerja',household:[],...extra});assert.equal(res.status,201,await res.clone().text());ids[key]=(await res.json()).id;};
  assert.equal((await req('/api/members','POST',{name:'Agensi Salah',phone:'0139999999',address1:'X',country:'Malaysia',household:[],externalAid:'TIADA'})).status,400,'agensi mesti daripada katalog');
  assert.equal((await req('/api/members','POST',{name:'Keadaan Salah',phone:'0139999998',address1:'X',country:'Malaysia',household:[],householdConditions:'TIADA'})).status,400);
  const conditions=(await (await req('/api/housing/catalog')).json()).conditions;assert.ok(conditions.some(c=>c.code==='IT'&&c.name==='Ibu tunggal'),'katalog keadaan dimulakan');
  await add('asnaf1',{monthlyIncome:'5000',zoneCode:'A',asnafStatus:'Disahkan',asnafCategories:'Miskin',householdConditions:'IT,SU',householdConditionsNote:'Anak yatim',formReceivedDate:'2026-01-02',household:[{name:'Anak Satu',relationship:'Anak',employmentStatus:'Pelajar',educationLevel:'Sekolah rendah',livesWithMember:'Ya',monthlyIncome:'0'},{name:'Isteri',relationship:'Pasangan',employmentStatus:'Suri rumah',livesWithMember:'Ya',monthlyIncome:'0'}]});
  await add('kaya',{monthlyIncome:'100',zoneCode:'A',asnafStatus:'Bukan asnaf'});
  await add('semak',{monthlyIncome:'',zoneCode:'A',asnafStatus:'Siasat'});
  await add('zonB',{monthlyIncome:'100',zoneCode:'B',asnafStatus:'Disahkan'});
  await add('zakat',{monthlyIncome:'50',zoneCode:'A',externalAid:'ZAKAT,JKM',externalAidMonthly:'1000',asnafStatus:'Disahkan'});
  await add('asnaf3',{monthlyIncome:'80',zoneCode:'A',asnafStatus:'Disahkan'});
  // Keadaan tidak aktif: kekal pada rekod lama, ditolak untuk rekod baharu.
  const su=conditions.find(c=>c.code==='SU');assert.equal((await req('/api/housing/conditions/'+su.id,'PUT',{code:'SU',name:su.name,isActive:0,expectedUpdatedAt:su.updatedAt})).status,200);
  assert.equal((await req('/api/members','POST',{name:'Keadaan Lama',phone:'0139999997',address1:'X',country:'Malaysia',household:[],householdConditions:'SU'})).status,400);
  const oldRecord=(await (await req('/api/members')).json()).find(m=>m.id===ids.asnaf1);assert.equal((await req('/api/members/'+ids.asnaf1,'PUT',{...oldRecord,occupation:'Peniaga'})).status,200);

  // Portal ahli: penilaian jawatankuasa kekal walaupun ahli cuba mengubahnya dan permohonan diluluskan.
  assert.equal((await req('/api/users','POST',{username:'ahliagihan',fullName:'Ketua asnaf1',role:'ahli',memberId:ids.asnaf1,password})).status,201);
  r=await req('/api/login','POST',{username:'ahliagihan',password});const resident=r.headers.get('set-cookie').split(';')[0];
  const own=await (await req('/api/portal/profile','GET',undefined,resident)).json();
  r=await req('/api/portal/profile','PUT',{...own,monthlyIncome:'4000',asnafStatus:'Bukan asnaf',asnafCategories:'',householdConditions:'',externalAid:'JKM',expectedUpdatedAt:own.updatedAt},resident);assert.equal(r.status,202,await r.clone().text());
  const pending=(await (await req('/api/profile-requests')).json()).find(p=>p.status==='pending');assert.equal(pending.data.asnafStatus,'Disahkan','permohonan menyimpan nilai rasmi');
  assert.equal((await req(`/api/profile-requests/${pending.id}/review`,'POST',{decision:'approve',reviewNote:'Disahkan'})).status,200);
  const approved=(await (await req('/api/members')).json()).find(m=>m.id===ids.asnaf1);
  assert.equal(approved.monthlyIncome,'4000.00');assert.equal(approved.externalAid,'JKM','agensi boleh dikemas kini ahli');assert.equal(approved.asnafStatus,'Disahkan');assert.equal(approved.householdConditions,'IT,SU');assert.equal(approved.asnafCategories,'Miskin');
  assert.equal((await req('/api/aid-campaigns','GET',undefined,resident)).status,403,'ahli tidak boleh melihat agihan');
  assert.equal((await req('/api/aid-campaigns','POST',{aidTypeId:typeId,startDate:'2026-12-01',endDate:'2026-11-01',amount:'50'})).status,400);
  assert.equal((await req('/api/aid-campaigns','POST',{aidTypeId:typeId,startDate:'2026-12-01',endDate:'2026-12-07'})).status,400,'nilai/kuantiti wajib');
  assert.equal((await req('/api/aid-campaigns','POST',{aidTypeId:typeId,provider:'Syarikat Rawak',startDate:'2026-12-01',endDate:'2026-12-07',amount:'10'})).status,400,'pemberi agihan mesti daripada katalog');
  assert.equal((await req('/api/aid-campaigns','POST',{aidTypeId:typeId,arrivalDate:'2026-13-01',startDate:'2026-01-01',endDate:'2026-01-07',quantity:'1',unit:'pek'})).status,400,'tarikh masuk tidak sah');
  r=await req('/api/aid-campaigns','POST',{aidTypeId:typeId,title:'Foodbank Disember',zoneCode:'A',location:'Masjid Kampung',arrivalDate:'2025-12-28',startDate:'2026-01-01',endDate:'2026-01-07',quantity:'1',unit:'pek'});assert.equal(r.status,201);const id=(await r.json()).id;
  let detail=await (await req('/api/aid-campaigns/'+id)).json();assert.equal(detail.campaign.selectionRule,'Ketat');assert.equal(detail.campaign.maxRecipients,2);assert.equal(detail.campaign.provider,'LZNK');assert.equal(detail.campaign.status,'draft');assert.equal(detail.campaign.arrivalDate,'2025-12-28');

  const candidates=(await (await req(`/api/aid-campaigns/${id}/candidates`)).json()).rows,row=key=>candidates.find(c=>c.memberId===ids[key]);
  assert.deepEqual(row('asnaf1').reasons,[]);assert.ok(row('kaya').reasons.length);assert.ok(row('semak').reasons.length);assert.equal(row('zonB').reasons[0],'Di luar zon agihan');
  assert.equal(row('zakat').externalAid,'JKM,ZAKAT');assert.equal(row('zakat').externalAidMonthly,'1000.00');assert.equal(row('zakat').zoneName,'Kampung A');
  assert.equal(row('asnaf1').asnafStatus,'Disahkan');assert.equal(row('asnaf1').asnafCategories,'Miskin');assert.deepEqual(row('asnaf1').conditions.map(c=>c.code),['IT','SU']);assert.equal(row('asnaf1').incomeGuide,'not_asnaf','panduan per kapita tidak menentukan kelayakan');
  assert.equal(row('asnaf1').childrenCount,1);assert.equal(row('asnaf1').schoolChildren,1);assert.equal(row('asnaf1').conditionsNote,'Anak yatim');assert.equal(row('asnaf1').formReceivedDate,'2026-01-02');assert.equal(row('kaya').formReceivedDate,'');
  assert.match(row('semak').reasons[0],/siasatan/);
  assert.equal(candidates.at(-1).zoneCode,'B','disusun mengikut zon');

  const participant=(key,cookie)=>req(`/api/aid-campaigns/${id}/participants`,'POST',{memberId:ids[key]},cookie);
  r=await participant('kaya');assert.equal(r.status,400);assert.match((await r.json()).error,/Asnaf belum disahkan/);
  assert.equal((await participant('asnaf1')).status,201);assert.equal((await participant('asnaf1')).status,409);
  assert.equal((await participant('zakat')).status,201);
  r=await participant('asnaf3');assert.equal(r.status,400);assert.match((await r.json()).error,/had 2/);
  assert.equal((await req(`/api/aid-campaigns/${id}/participants/${ids.zakat}/remove`,'POST',{})).status,200);
  assert.equal((await participant('asnaf3')).status,201);
  const list=await (await req('/api/aid-campaigns?memberId='+ids.asnaf1)).json();assert.equal(list[0].participantCount,2);assert.equal(list[0].memberStatus.included,true);

  detail=await (await req('/api/aid-campaigns/'+id)).json();
  r=await req(`/api/aid-campaigns/${id}`,'PUT',{...detail.campaign,amount:'',maxRecipients:'1',expectedUpdatedAt:detail.campaign.updatedAt});assert.equal(r.status,400,'had kurang daripada penerima sedia ada');
  const status=async(action,note='')=>{const d=await (await req('/api/aid-campaigns/'+id)).json();return req(`/api/aid-campaigns/${id}/status`,'POST',{action,note,expectedUpdatedAt:d.campaign.updatedAt});};
  assert.equal((await req(`/api/aid-campaigns/${id}/receive`,'POST',{memberIds:[ids.asnaf1],receivedDate:todayInMalaysia()})).status,409,'belum lulus JK');
  assert.equal((await status('submit')).status,200);
  assert.equal((await participant('zakat')).status,409,'senarai dikunci selepas dihantar');
  assert.equal((await status('approve')).status,400,'catatan JK wajib');
  assert.equal((await status('approve','Mesyuarat JK 5/1/2026')).status,200);
  detail=await (await req('/api/aid-campaigns/'+id)).json();assert.equal(detail.campaign.status,'approved');assert.equal(detail.campaign.approvalNote,'Mesyuarat JK 5/1/2026');assert.ok(detail.campaign.approvedBy);

  r=await req(`/api/aid-campaigns/${id}/receive`,'POST',{memberIds:[ids.asnaf1],receivedDate:todayInMalaysia()});assert.equal(r.status,200);assert.equal((await r.json()).recorded,1);
  r=await req(`/api/aid-campaigns/${id}/receive`,'POST',{memberIds:[ids.asnaf1],receivedDate:todayInMalaysia()});assert.equal((await r.json()).recorded,0,'tidak direkod dua kali');
  assert.equal((await req(`/api/aid-campaigns/${id}/receive`,'POST',{memberIds:[ids.kaya],receivedDate:todayInMalaysia()})).status,400,'bukan penerima');
  const aid=(await (await req('/api/aid')).json()).filter(a=>a.memberId===ids.asnaf1);assert.equal(aid.length,1);assert.equal(aid[0].quantity,1);assert.equal(aid[0].unit,'pek');assert.equal(aid[0].aidTypeId,typeId);assert.match(aid[0].notes,/Agihan #/);
  detail=await (await req('/api/aid-campaigns/'+id)).json();assert.equal(detail.campaign.receivedCount,1);assert.ok(detail.participants.find(p=>p.memberId===ids.asnaf1).aidId);
  // Ganti penerima selepas kelulusan JK: asal ditanda gugur dengan sebab; ganti mesti layak dan mengambil No. Bilangan asal.
  const replace=(from,data)=>req(`/api/aid-campaigns/${id}/participants/${ids[from]}/replace`,'POST',data);
  const slot=detail.participants.find(p=>p.memberId===ids.asnaf3).number;
  assert.equal((await replace('asnaf1',{memberId:ids.zakat,reason:'Tidak hadir'})).status,409,'penerima yang telah terima tidak boleh diganti');
  assert.equal((await replace('asnaf3',{memberId:ids.zakat,reason:''})).status,400,'sebab wajib');
  r=await replace('asnaf3',{memberId:ids.kaya,reason:'Tidak hadir'});assert.equal(r.status,400);assert.match((await r.json()).error,/kelayakan/);
  assert.equal((await replace('asnaf3',{memberId:ids.asnaf1,reason:'Tidak hadir'})).status,409,'ganti tidak boleh sudah dalam senarai');
  assert.equal((await replace('asnaf3',{memberId:ids.zakat,reason:'Tidak hadir hingga tarikh akhir tuntutan'})).status,200);
  detail=await (await req('/api/aid-campaigns/'+id)).json();
  const sub=detail.participants.find(p=>p.memberId===ids.zakat);assert.equal(sub.replacesName,'Ketua asnaf3');assert.equal(sub.number,slot,'No. Bilangan asal dikekalkan');
  assert.ok(!detail.participants.some(p=>p.memberId===ids.asnaf3),'penerima gugur tidak dalam senarai aktif');
  assert.equal(detail.forfeited.length,1);assert.equal(detail.forfeited[0].forfeitReason,'Tidak hadir hingga tarikh akhir tuntutan');assert.equal(detail.forfeited[0].replacedByName,'Ketua zakat');assert.ok(detail.forfeited[0].forfeitedBy);
  assert.equal(detail.campaign.participantCount,2);assert.equal(detail.campaign.forfeitedCount,1);
  assert.equal((await req(`/api/aid-campaigns/${id}/receive`,'POST',{memberIds:[ids.asnaf3],receivedDate:todayInMalaysia()})).status,400,'gugur tidak boleh terima');
  assert.equal((await replace('asnaf3',{memberId:ids.asnaf2??ids.zakat,reason:'Lagi'})).status,409,'gugur tidak boleh diganti lagi');
  assert.equal((await req(`/api/aid-campaigns/${id}/participants/${ids.asnaf3}/recipient`,'POST',{personKey:''})).status,409);
  assert.equal((await (await req('/api/aid-campaigns?memberId='+ids.asnaf3)).json()).find(c=>c.id===id).memberStatus.forfeited,true);
  r=await req(`/api/aid-campaigns/${id}/receive`,'POST',{memberIds:[ids.zakat],receivedDate:todayInMalaysia()});assert.equal((await r.json()).recorded,1,'penerima ganti boleh menerima');
  assert.equal((await status('return')).status,400,'penerimaan sudah direkod');
  assert.equal((await status('complete')).status,200);

  assert.equal((await req('/api/aid','POST',{memberId:ids.asnaf3,recipientKind:'ahli',title:'Sumbangan',category:'Makanan',provider:'Persatuan Penduduk',receivedDate:todayInMalaysia(),amount:'20'})).status,201,'rekod bantuan masih boleh menaip pemberi');
  let unmatched=await (await req('/api/housing/providers/unmatched')).json();assert.deepEqual(unmatched.map(u=>u.name),['Persatuan Penduduk']);
  assert.equal((await req('/api/housing/providers/unmatched','GET',undefined,resident)).status,403);
  assert.equal((await req('/api/housing/providers','POST',{code:'PP',name:'Persatuan Penduduk',isActive:1})).status,201);
  unmatched=await (await req('/api/housing/providers/unmatched')).json();assert.equal(unmatched.length,0);
  const lznk=(await (await req('/api/housing/catalog')).json()).providers.find(p=>p.code==='LZNK');assert.equal((await req('/api/housing/providers/'+lznk.id,'PUT',{code:'LZNK',name:'Lembaga Zakat Negeri Kedah (LZNK)',isActive:1,expectedUpdatedAt:lznk.updatedAt})).status,200);
  assert.equal((await (await req('/api/aid-types')).json()).find(t=>t.id===typeId).provider,'Lembaga Zakat Negeri Kedah (LZNK)','jenis bantuan ikut nama baharu');
  assert.ok((await (await req('/api/aid')).json()).some(a=>a.provider==='LZNK'),'rekod bantuan lama kekal dengan nama asal');
  const member=(await (await req('/api/members')).json()).find(m=>m.id===ids.asnaf3);
  assert.equal((await req(`/api/members/${ids.asnaf3}`,'DELETE',{expectedUpdatedAt:member.updatedAt,expectedName:member.name,confirmation:'PADAM',password})).status,409);
  // Tetapan kad jemputan: teks asal, simpan dengan semakan versi, logo kepala surat dan akses.
  let card=await (await req('/api/aid-card-settings')).json();assert.equal(card.settings.numberLabel,'No. Bilangan');assert.match(card.settings.heading,/\{agihan\}/);assert.equal(card.updatedAt,'');assert.equal(card.logos.left,null);
  assert.equal((await req('/api/aid-card-settings','GET',undefined,resident)).status,403,'ahli tidak boleh membaca tetapan kad');
  assert.equal((await req('/api/aid-card-settings','PUT',{...card.settings,heading:'',expectedUpdatedAt:''})).status,400,'tajuk kad wajib');
  assert.equal((await req('/api/aid-card-settings','PUT',{...card.settings,note:'x'.repeat(1501),expectedUpdatedAt:''})).status,400);
  r=await req('/api/aid-card-settings','PUT',{...card.settings,orgName:'MASJID RAHMANI',address:'Kampung Sadek\n09200 Kupang, Kedah',numberLabel:'No. Siri',heading:'{agihan}',timeNote:'(sila tepati masa)',expectedUpdatedAt:''});assert.equal(r.status,200,await r.clone().text());card=await r.json();
  assert.equal(card.settings.orgName,'MASJID RAHMANI');assert.equal(card.settings.address,'Kampung Sadek\n09200 Kupang, Kedah');assert.ok(card.updatedAt);
  assert.equal((await req('/api/aid-card-settings','PUT',{...card.settings,expectedUpdatedAt:''})).status,409,'versi lama ditolak');
  const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  assert.equal((await req('/api/aid-card-settings/logo/left','POST',{file:{fileName:'logo.pdf',base64:Buffer.from('%PDF-1.4 test').toString('base64')}})).status,400,'logo mesti gambar');
  r=await req('/api/aid-card-settings/logo/left','POST',{file:{fileName:'logo.png',base64:png}});assert.equal(r.status,200,await r.clone().text());card=await r.json();assert.equal(card.logos.left.fileName,'logo.png');assert.ok(card.logos.left.version);
  r=await req('/api/aid-card-settings/logo/left');assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');assert.equal(Buffer.from(await r.arrayBuffer()).toString('base64'),png);
  assert.equal((await req('/api/aid-card-settings/logo/right')).status,404);
  assert.equal((await req('/api/aid-card-settings/logo/left/remove','POST',{})).status,200);assert.equal((await (await req('/api/aid-card-settings')).json()).logos.left,null);
  // Tajuk khas pada kad disimpan pada agihan.
  r=await req('/api/aid-campaigns','POST',{aidTypeId:typeId,title:'Zakat Fitrah',cardTitle:'Penyampaian Wang Zakat Aidilfitri 1446H/2025',startDate:'2026-03-30',endDate:'2026-04-02',amount:'100'});assert.equal(r.status,201);
  const fitrah=(await r.json()).id;let fd=await (await req('/api/aid-campaigns/'+fitrah)).json();
  assert.equal(fd.campaign.cardTitle,'Penyampaian Wang Zakat Aidilfitri 1446H/2025');
  // Nyahaktif (sebab wajib) dan aktifkan semula ke Draf; agihan yang telah merekod penerimaan tidak boleh dinyahaktif.
  const act=async(action,note='')=>{const d=await (await req('/api/aid-campaigns/'+fitrah)).json();return req(`/api/aid-campaigns/${fitrah}/status`,'POST',{action,note,expectedUpdatedAt:d.campaign.updatedAt});};
  assert.equal((await act('cancel')).status,400,'sebab nyahaktif wajib');
  assert.equal((await act('reactivate')).status,409,'hanya agihan tidak aktif boleh diaktifkan semula');
  assert.equal((await act('cancel','Dicipta tersilap')).status,200);
  fd=await (await req('/api/aid-campaigns/'+fitrah)).json();assert.equal(fd.campaign.status,'cancelled');assert.equal(fd.campaign.statusLabel,'Tidak aktif');assert.equal(fd.campaign.inactiveReason,'Dicipta tersilap');assert.ok(fd.campaign.inactiveBy);assert.ok(fd.campaign.inactiveAt);
  assert.equal((await act('reactivate')).status,200);
  fd=await (await req('/api/aid-campaigns/'+fitrah)).json();assert.equal(fd.campaign.status,'draft');assert.equal(fd.campaign.inactiveReason,'');assert.equal(fd.campaign.approvedAt,'');
  {const d=await (await req('/api/aid-campaigns/'+id)).json();assert.equal((await req(`/api/aid-campaigns/${id}/status`,'POST',{action:'cancel',note:'Salah',expectedUpdatedAt:d.campaign.updatedAt})).status,409,'agihan Selesai tidak boleh dinyahaktif');}
  const backup=await (await req('/api/backup')).json();assert.equal(backup.aidTypes[0].selectionRule,'Ketat');
  assert.equal((await req('/api/restore/preview','POST',backup)).status,409);
 }finally{if(child.exitCode===null){const exit=once(child,'exit');child.kill();await exit;}await rm(dir,{recursive:true,force:true});}
});
