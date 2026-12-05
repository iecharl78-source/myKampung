import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {todayInMalaysia} from '../public/age.js';

test('Keahlian khairat: yuran tahunan, permohonan ahli/petugas, pengesahan pentadbir, status direktori dan amaran tuntutan',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'kampung-khairat-ahli-')),password=randomBytes(16).toString('hex');let child;
 async function start(){child=spawn(process.execPath,['server.js'],{cwd:new URL('../',import.meta.url),env:{...process.env,DATA_DIR:dir,HOST:'127.0.0.1',PORT:'0',ADMIN_PASSWORD:password,COOKIE_SECURE:'0'},stdio:['ignore','pipe','pipe']});return new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err||'Timeout')),10000);child.stderr.on('data',v=>err+=v);child.stdout.on('data',v=>{out+=v;const m=out.match(/port (\d+)/);if(m){clearTimeout(timer);resolve(`http://127.0.0.1:${m[1]}`);}});child.on('exit',()=>{clearTimeout(timer);reject(Error(err));});});}
 async function stop(){if(child?.exitCode===null){const exit=once(child,'exit');child.kill();await exit;}}
 try{
  const base=await start();let admin='';const req=(path,method='GET',data,cookie=admin)=>fetch(base+path,{method,headers:{Cookie:cookie,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
  const login=async username=>{const r=await req('/api/login','POST',{username,password},'');assert.equal(r.status,200,await r.clone().text());return r.headers.get('set-cookie').split(';')[0];};admin=await login('admin');
  const year=Number(todayInMalaysia().slice(0,4)),today=todayInMalaysia();
  let r=await req('/api/members','POST',{name:'Ketua Khairat',phone:'0121112222',address1:'Rumah A',household:[{name:'Ibu Khairat',relationship:'Ibu',birthDate:'1950-01-01',employmentStatus:'Pesara',livesWithMember:'Ya'}]});assert.equal(r.status,201);const id=(await r.json()).id;
  r=await req('/api/members','POST',{name:'Isi Rumah Lain',phone:'0193334444',address1:'Rumah B',household:[]});const otherId=(await r.json()).id;
  for(const [username,role,memberId] of [['owner','ahli',id],['staff','petugas',null]])assert.equal((await req('/api/users','POST',{username,fullName:username,role,memberId,password})).status,201);
  const owner=await login('owner'),staff=await login('staff');
  const apply={year,paymentDate:today,paymentMethod:'Tunai',paymentReference:'R-001',note:'',confirm:true};
  // Yuran belum ditetapkan: permohonan ditolak.
  let data=await (await req('/api/khairat/memberships','GET',undefined,owner)).json();assert.equal(data.feeCents,0);assert.equal(data.households.length,1);assert.equal(data.households[0].membership.status,'bukan');
  assert.equal((await req('/api/khairat/memberships','POST',apply,owner)).status,409);
  assert.equal((await req('/api/khairat/membership-fee','PUT',{amount:'60.00',expectedUpdatedAt:data.updatedAt},staff)).status,403);
  assert.equal((await req('/api/khairat/membership-fee','PUT',{amount:'60.00',expectedUpdatedAt:data.updatedAt})).status,200);
  assert.equal((await req('/api/khairat/membership-fee','PUT',{amount:'70.00',expectedUpdatedAt:data.updatedAt})).status,409);
  // Ahli memohon untuk isi rumah sendiri sahaja; tahun lepas tidak dibenarkan untuk ahli.
  assert.equal((await req('/api/khairat/memberships','POST',{...apply,year:year-1},owner)).status,400);
  assert.equal((await req('/api/khairat/memberships','POST',{...apply,confirm:false},owner)).status,400);
  r=await req('/api/khairat/memberships','POST',{...apply,memberId:otherId},owner);assert.equal(r.status,202);const appId=(await r.json()).id;
  data=await (await req('/api/khairat/memberships','GET',undefined,owner)).json();assert.equal(data.rows.length,1);assert.equal(data.rows[0].memberName,'Ketua Khairat');assert.equal(data.rows[0].feeCents,6000);assert.equal(data.households[0].membership.status,'menunggu');
  assert.equal((await req('/api/khairat/memberships','POST',apply,owner)).status,409);
  let members=await (await req('/api/members')).json();assert.equal(members.find(m=>m.id===id).khairatMembership.status,'menunggu');assert.equal(members.find(m=>m.id===otherId).khairatMembership.status,'bukan');
  assert.ok((await (await req('/api/tasks')).json()).rows.some(t=>t.kind==='khairatMembers'&&t.id===appId));
  // Hanya pentadbir boleh mengesahkan; penolakan memerlukan sebab.
  const row=data.rows[0];
  assert.equal((await req(`/api/khairat/memberships/${appId}/review`,'POST',{decision:'approve',confirm:true,expectedUpdatedAt:row.updatedAt},staff)).status,403);
  assert.equal((await req(`/api/khairat/memberships/${appId}/review`,'POST',{decision:'reject',reviewNote:'',expectedUpdatedAt:row.updatedAt})).status,400);
  assert.equal((await req(`/api/khairat/memberships/${appId}/review`,'POST',{decision:'approve',confirm:true,expectedUpdatedAt:row.updatedAt})).status,200);
  assert.equal((await req(`/api/khairat/memberships/${appId}/review`,'POST',{decision:'approve',confirm:true,expectedUpdatedAt:row.updatedAt})).status,409);
  members=await (await req('/api/members')).json();assert.deepEqual({status:members.find(m=>m.id===id).khairatMembership.status,year:members.find(m=>m.id===id).khairatMembership.year},{status:'aktif',year});
  // Petugas merekod permohonan isi rumah lain (tahun lepas dibenarkan); pentadbir boleh terus meluluskan di kaunter.
  r=await req('/api/khairat/memberships','POST',{...apply,year:year-1,memberId:otherId,approveNow:true},staff);assert.equal(r.status,202);
  data=await (await req('/api/khairat/memberships')).json();assert.equal(data.rows.find(x=>x.memberId===otherId).status,'pending');
  const pending=data.rows.find(x=>x.memberId===otherId);assert.equal((await req(`/api/khairat/memberships/${pending.id}/review`,'POST',{decision:'approve',confirm:true,expectedUpdatedAt:pending.updatedAt})).status,200);
  members=await (await req('/api/members')).json();assert.deepEqual({status:members.find(m=>m.id===otherId).khairatMembership.status,last:members.find(m=>m.id===otherId).khairatMembership.lastYear},{status:'tamat',last:year-1});
  r=await req('/api/khairat/memberships','POST',{...apply,memberId:otherId,approveNow:true});assert.equal(r.status,201);
  members=await (await req('/api/members')).json();assert.equal(members.find(m=>m.id===otherId).khairatMembership.status,'aktif');
  // Tuntutan bagi kematian pada tahun tanpa keahlian aktif ditandakan, bukan disekat.
  const context=await (await req('/api/deaths/context/'+id)).json();
  r=await req('/api/deaths','POST',{memberId:id,personKey:context.people[1].personKey,deathDate:`${year-1}-06-01`,reporterName:'Waris',reporterRelationship:'Anak',note:'Disahkan',confirm:true});assert.equal(r.status,202);const deathId=(await r.json()).id;
  assert.equal((await req(`/api/deaths/${deathId}/review`,'POST',{decision:'approve',reviewNote:'Disemak',confirm:true,currentPassword:password})).status,200);
  const options=await (await req('/api/khairat/options')).json();assert.equal(options.find(o=>o.id===deathId).membershipActive,0);
 }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
