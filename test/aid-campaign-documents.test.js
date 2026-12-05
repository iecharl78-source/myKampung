import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomBytes} from 'node:crypto';
import {todayInMalaysia} from '../public/age.js';
import {validateDocument} from '../aid-campaign-documents.js';

const pdf={fileName:'do.pdf',mimeType:'application/pdf',base64:Buffer.from('%PDF-1.4\nDO ujian\n%%EOF').toString('base64')};

test('Dokumen agihan: PDF/JPG/PNG sahaja dan sambungan mesti sepadan',()=>{
 assert.equal(validateDocument(pdf).mimeType,'application/pdf');
 for(const input of [{...pdf,fileName:'do.png'},{...pdf,base64:Buffer.from('bukan dokumen').toString('base64')},{...pdf,fileName:'../do.pdf'},null])assert.throws(()=>validateDocument(input));
});

test('Agihan: penerima ahli keluarga, dokumen DO dan senarai bertandatangan, kunci selepas Selesai',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'kampung-agihan-dok-')),password=randomBytes(16).toString('hex');
 const child=spawn(process.execPath,['server.js'],{cwd:new URL('../',import.meta.url),env:{...process.env,DATA_DIR:dir,HOST:'127.0.0.1',PORT:'0',ADMIN_PASSWORD:password,COOKIE_SECURE:'0'},stdio:['ignore','pipe','pipe']});
 try{
  const base=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err||'Timeout')),10000);child.stderr.on('data',v=>err+=v);child.stdout.on('data',v=>{out+=v;const m=out.match(/port (\d+)/);if(m){clearTimeout(timer);resolve(`http://127.0.0.1:${m[1]}`);}});child.on('exit',()=>{clearTimeout(timer);reject(Error(err));});});
  let admin='';const req=(path,method='GET',data,cookie=admin)=>fetch(base+path,{method,headers:{Cookie:cookie,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
  let r=await req('/api/login','POST',{password});admin=r.headers.get('set-cookie').split(';')[0];
  const provider=(await (await req('/api/housing/catalog')).json()).providers.find(p=>p.code==='JKM').name;
  r=await req('/api/aid-types','POST',{title:'Barangan dapur',category:'Makanan',provider,isActive:1});assert.equal(r.status,201,await r.clone().text());const typeId=(await r.json()).id;
  const types=await (await req('/api/aid-types')).json();assert.ok(types[0].createdAt,'tarikh dicipta dipaparkan');
  r=await req('/api/members','POST',{name:'Ketua Rumah',phone:'0131112222',address1:'Rumah 1',country:'Malaysia',employmentStatus:'Bekerja',household:[{name:'Isteri Ketua',relationship:'Pasangan',birthDate:'1980-02-02',identificationNumber:'800202025555',phone:'0139998888',employmentStatus:'Suri rumah',livesWithMember:'Ya'}]});assert.equal(r.status,201,await r.clone().text());const memberId=(await r.json()).id;
  r=await req('/api/aid-campaigns','POST',{aidTypeId:typeId,title:'Agihan dapur',startDate:todayInMalaysia(),endDate:todayInMalaysia(),location:'Masjid',eventTime:'4.30 petang',quantity:'1',unit:'bakul'});assert.equal(r.status,201,await r.clone().text());const id=(await r.json()).id;
  assert.equal((await req(`/api/aid-campaigns/${id}/participants`,'POST',{memberId})).status,201);
  let detail=await (await req(`/api/aid-campaigns/${id}`)).json();assert.equal(detail.campaign.eventTime,'4.30 petang');
  let p=detail.participants[0];assert.equal(p.recipientName,'Ketua Rumah');assert.equal(p.recipientChoices.length,2);
  const wife=p.recipientChoices.find(c=>c.personKey);
  assert.equal((await req(`/api/aid-campaigns/${id}/participants/${memberId}/recipient`,'POST',{personKey:'f'.repeat(32)})).status,400);
  assert.equal((await req(`/api/aid-campaigns/${id}/participants/${memberId}/recipient`,'POST',{personKey:wife.personKey})).status,200);
  p=(await (await req(`/api/aid-campaigns/${id}`)).json()).participants[0];assert.deepEqual([p.recipientName,p.recipientKind,p.recipientIdentificationNumber,p.recipientPhone],['Isteri Ketua','keluarga','800202025555','0139998888']);
  // DO boleh dimuat naik semasa Draf; senarai bertandatangan hanya selepas kelulusan JK.
  assert.equal((await req(`/api/aid-campaigns/${id}/documents`,'POST',{kind:'delivery',file:pdf})).status,201);
  assert.equal((await req(`/api/aid-campaigns/${id}/documents`,'POST',{kind:'signed',file:{...pdf,fileName:'senarai.pdf'}})).status,409);
  detail=await (await req(`/api/aid-campaigns/${id}`)).json();assert.equal(detail.documents.length,1);assert.equal(detail.documents[0].data,undefined,'kandungan fail tidak dihantar dalam senarai');
  r=await req(`/api/aid-campaigns/${id}/documents/${detail.documents[0].id}`);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'application/pdf');assert.ok((await r.text()).startsWith('%PDF-'));
  for(const [action,note] of [['submit',''],['approve','Mesyuarat JK']])assert.equal((await req(`/api/aid-campaigns/${id}/status`,'POST',{action,note,expectedUpdatedAt:(await (await req(`/api/aid-campaigns/${id}`)).json()).campaign.updatedAt})).status,200);
  assert.equal((await req(`/api/aid-campaigns/${id}/receive`,'POST',{memberIds:[memberId],receivedDate:todayInMalaysia()})).status,200);
  const aid=(await (await req('/api/aid')).json()).find(a=>a.notes.includes(`Agihan #${id}`));assert.deepEqual([aid.recipientKind,aid.recipientName],['keluarga','Isteri Ketua']);
  assert.equal((await req(`/api/aid-campaigns/${id}/participants/${memberId}/recipient`,'POST',{personKey:''})).status,409,'penerima tidak boleh ditukar selepas terima');
  assert.equal((await req(`/api/aid-campaigns/${id}/documents`,'POST',{kind:'signed',file:{...pdf,fileName:'senarai.pdf'}})).status,201);
  detail=await (await req(`/api/aid-campaigns/${id}`)).json();
  assert.equal((await req(`/api/aid-campaigns/${id}/status`,'POST',{action:'complete',expectedUpdatedAt:detail.campaign.updatedAt})).status,200);
  detail=await (await req(`/api/aid-campaigns/${id}`)).json();assert.equal(detail.campaign.locked,true);
  // Selesai = dikunci: tiada suntingan, dokumen tidak boleh dibuang tetapi boleh ditambah.
  assert.equal((await req(`/api/aid-campaigns/${id}`,'PUT',{aidTypeId:typeId,title:'Tukar',startDate:todayInMalaysia(),endDate:todayInMalaysia(),quantity:'1',unit:'bakul',expectedUpdatedAt:detail.campaign.updatedAt})).status,409);
  assert.equal((await req(`/api/aid-campaigns/${id}/documents/${detail.documents[0].id}/remove`,'POST',{})).status,409);
  assert.equal((await req(`/api/aid-campaigns/${id}/documents`,'POST',{kind:'signed',file:{...pdf,fileName:'senarai-2.pdf'}})).status,201);
 }finally{if(child.exitCode===null){const exit=once(child,'exit');child.kill();await exit;}await rm(dir,{recursive:true,force:true});}
});
