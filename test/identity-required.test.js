import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { identityConflicts } from '../data-tools.js';

test('Konflik No. pengenalan: dalam borang, dengan ahli utama dan keluarga isi rumah lain',()=>{
  const others=[{id:1,name:'Ketua A',household:[{name:'Anak A',identificationNumber:'101010101010'}],identificationNumber:'800101015555'}];
  assert.equal(identityConflicts({name:'Baru',identificationNumber:'900101015555',household:[{name:'Anak',identificationNumber:'111111111111'}]},others).length,0);
  assert.equal(identityConflicts({name:'Baru',identificationNumber:'800101015555',household:[]},others)[0].id,1);
  assert.match(identityConflicts({name:'Baru',identificationNumber:'900101015555',household:[{name:'Anak B',identificationNumber:'101010101010'}]},others)[0].context,/Anak A/);
  assert.equal(identityConflicts({name:'Baru',identificationNumber:'900101015555',household:[{name:'X',identificationNumber:'900101015555'}]},[]).length,1);
  // Pengecualian tinggal berasingan: anak berkahwin tercatat di rumah ibu bapa (Tidak) dan sebagai ahli utama/pasangan di rumah sendiri.
  const parents=[{id:3,name:'Ibu Bapa',identificationNumber:'600101015555',household:[{name:'Anak Kahwin',identificationNumber:'950101015555',livesWithMember:'Tidak'}]}];
  assert.equal(identityConflicts({name:'Anak Kahwin',identificationNumber:'950101015555',household:[]},parents).length,0);
  assert.equal(identityConflicts({name:'Suami',identificationNumber:'930101015555',household:[{name:'Anak Kahwin',identificationNumber:'950101015555',livesWithMember:'Ya'}]},parents).length,0);
  assert.equal(identityConflicts({name:'Lain',identificationNumber:'930101015555',household:[{name:'Anak Kahwin',identificationNumber:'950101015555',livesWithMember:'Tidak'}]},[{...parents[0],household:[{...parents[0].household[0],livesWithMember:'Ya'}]}]).length,0);
  // Masih disekat: kedua-dua tinggal bersama, atau dua kali dalam borang yang sama walaupun tinggal berasingan.
  assert.equal(identityConflicts({name:'Lain',identificationNumber:'930101015555',household:[{name:'Anak Kahwin',identificationNumber:'950101015555',livesWithMember:'Ya'}]},[{...parents[0],household:[{...parents[0].household[0],livesWithMember:'Ya'}]}]).length,1);
  assert.equal(identityConflicts({name:'Lain',identificationNumber:'930101015555',household:[{name:'A',identificationNumber:'950101015555',livesWithMember:'Tidak'},{name:'B',identificationNumber:'950101015555',livesWithMember:'Tidak'}]},[]).length,1);
  // Rekod sendiri dikecualikan semasa kemas kini.
  assert.equal(identityConflicts(others[0],others,1).length,0);
});

test('No. pengenalan wajib bagi ahli utama dan keluarga; nombor sama disekat tanpa pilihan simpan',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'kampung-ic-')),password=randomBytes(16).toString('hex');
  const child=spawn(process.execPath,['server.js'],{cwd:new URL('../',import.meta.url),env:{...process.env,REQUIRE_IDENTITY_NUMBER:'1',DATA_DIR:dir,PORT:'0',HOST:'127.0.0.1',ADMIN_PASSWORD:password,COOKIE_SECURE:'0'},stdio:['ignore','pipe','pipe']});
  try{
    const base=await new Promise((resolve,reject)=>{let out='',err='';const timeout=setTimeout(()=>reject(Error(err||'Startup timeout')),10000);child.stderr.on('data',v=>err+=v);child.stdout.on('data',v=>{out+=v;const m=out.match(/port (\d+)/);if(m){clearTimeout(timeout);resolve('http://127.0.0.1:'+m[1]);}});});
    let cookie='';const req=(path,method='GET',data)=>fetch(base+path,{method,headers:{Cookie:cookie,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
    cookie=(await req('/api/login','POST',{password})).headers.get('set-cookie').split(';')[0];
    const child1={name:'Anak Satu',relationship:'Anak',birthDate:'2010-01-01',employmentStatus:'Pelajar',educationLevel:'Sekolah menengah',studyLevel:'',livesWithMember:'Ya',identificationNumber:'100101-01-0001'};
    const member={name:'Ketua Ujian',phone:'0123456789',address1:'Alamat',country:'Malaysia',employmentStatus:'Bekerja',identificationNumber:'800101015555',household:[child1]};
    // Ahli utama tanpa nombor.
    let response=await req('/api/members','POST',{...member,identificationNumber:''});
    assert.equal(response.status,400);assert.match((await response.json()).error,/No\. pengenalan.*ahli utama/);
    // Ahli keluarga tanpa nombor: nama disenaraikan.
    response=await req('/api/members','POST',{...member,household:[{...child1,identificationNumber:''}]});
    assert.equal(response.status,400);assert.match((await response.json()).error,/ahli keluarga: Anak Satu/);
    // Lengkap: disimpan, nombor dinormalkan.
    response=await req('/api/members','POST',member);assert.equal(response.status,201);const {id}=await response.json();
    const saved=(await (await req('/api/members')).json()).find(m=>m.id===id);assert.equal(saved.household[0].identificationNumber,'100101010001');
    // Isi rumah lain menggunakan nombor keluarga yang sama: disekat walaupun dengan pengesahan.
    const other={name:'Ketua Lain',phone:'0199999999',address1:'Alamat lain',country:'Malaysia',employmentStatus:'Bekerja',identificationNumber:'850505055555',household:[{...child1,name:'Nama Berbeza',identificationNumber:'100101010001'}]};
    response=await req('/api/members','POST',other);assert.equal(response.status,409);let body=await response.json();
    assert.equal(body.code,'IDENTITY_CONFLICT');assert.equal(body.confirmation,undefined);assert.match(body.error,/Anak Satu/);
    response=await req('/api/members','POST',{...other,duplicateConfirmation:'apa-apa'});assert.equal(response.status,409);
    // Nombor sama dalam borang yang sama.
    response=await req(`/api/members/${id}`,'PUT',{...saved,household:[saved.household[0],{...child1,name:'Anak Dua',identificationNumber:'800101-01-5555'}]});
    assert.equal(response.status,409);assert.equal((await response.json()).code,'IDENTITY_CONFLICT');
    // Kemas kini rekod sendiri tanpa perubahan nombor tidak disekat oleh nombornya sendiri.
    response=await req(`/api/members/${id}`,'PUT',{...saved,occupation:'Peniaga'});assert.equal(response.status,200);
    // Pendaftaran awam juga mewajibkan nombor.
    response=await req('/api/registrations','POST',{data:{...other,identificationNumber:'',household:[]},username:'pemohonic',password,consent:true,submissionKey:randomBytes(32).toString('hex')});
    assert.equal(response.status,400);assert.match((await response.json()).error,/No\. pengenalan/);
  }finally{child.kill();await once(child,'exit');await rm(dir,{recursive:true,force:true});}
});
