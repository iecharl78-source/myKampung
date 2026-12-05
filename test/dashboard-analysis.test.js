import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from '../sqlite.js';
import { dashboardAnalysis, ageOn } from '../dashboard-analysis.js';

test('ageOn: umur penuh mengikut tarikh hari jadi',()=>{
  assert.equal(ageOn('2000-12-05','2026-12-05'),26);
  assert.equal(ageOn('2000-12-06','2026-12-05'),25);
  assert.equal(ageOn('','2026-12-05'),null);
  assert.equal(ageOn('2030-01-01','2026-12-05'),null);
});

test('Analisis papan pemuka: umur, negeri, bantuan dan Asnaf bagi isi rumah aktif sahaja',()=>{
  const db=new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE members(id INTEGER PRIMARY KEY,isActive INTEGER,state TEXT,birthDate TEXT,identityKey TEXT,household TEXT,asnafStatus TEXT,externalAid TEXT,externalAidMonthly TEXT);
    CREATE TABLE aid_records(id INTEGER PRIMARY KEY,memberId INTEGER,recipientKind TEXT,recipientName TEXT,receivedDate TEXT,amountCents INTEGER);
    CREATE TABLE death_records(id INTEGER PRIMARY KEY,personKey TEXT,status TEXT);`);
  const add=db.prepare('INSERT INTO members VALUES(?,?,?,?,?,?,?,?,?)');
  add.run(1,1,'Kedah','1978-11-05','h1',JSON.stringify([
    {name:'Isteri',birthDate:'1981-07-14',livesWithMember:'Ya',personKey:'f1'},
    {name:'Anak',birthDate:'2015-01-01',livesWithMember:'Ya',personKey:'f2'},
    {name:'Anak Kahwin',birthDate:'1996-03-02',livesWithMember:'Tidak',residenceState:'Selangor',personKey:'f3'},
    {name:'Arwah',birthDate:'1950-01-01',livesWithMember:'Ya',personKey:'f4'}]),'Siasat','JKM,ZAKAT','500.00');
  add.run(2,1,'Kedah','','h2','[]','Disahkan','','');
  add.run(3,1,'','1950-05-05','h3','[]','','','');
  add.run(4,0,'Perak','1990-01-01','h4',JSON.stringify([{name:'X',birthDate:'2020-01-01',personKey:'f5'}]),'','JKM','300');
  db.prepare("INSERT INTO death_records(personKey,status) VALUES('f4','approved'),('h3','pending')").run();
  const aid=db.prepare('INSERT INTO aid_records(memberId,recipientKind,recipientName,receivedDate,amountCents) VALUES(?,?,?,?,?)');
  aid.run(1,'keluarga','Anak','2026-01-05',15000);aid.run(1,'keluarga',' anak ','2025-01-05',10000);aid.run(1,'isi_rumah','','2026-10-18',null);
  aid.run(2,'ahli','','2026-03-01',5000);aid.run(4,'ahli','','2026-03-01',99999);
  const a=dashboardAnalysis(db,new Date('2026-12-05T04:00:00Z'));
  assert.equal(a.households,3);
  assert.deepEqual(a.people,{heads:3,family:3});
  const age=Object.fromEntries(a.age.map(r=>[r.label,r.heads+r.family]));
  assert.equal(age['7–12 tahun'],1);assert.equal(age['18–35 tahun'],1);assert.equal(age['36–59 tahun'],2);assert.equal(age['60 tahun ke atas'],1);assert.equal(age['Tiada tarikh lahir'],1);
  assert.deepEqual(a.states.map(r=>[r.state,r.heads,r.family]),[['Kedah',2,2],['Selangor',0,1],['Belum dinyatakan',1,0]]);
  assert.deepEqual(a.asnaf,{disahkan:1,siasat:1,bukan:0,belum:1});
  assert.equal(a.aid.households,2);assert.equal(a.aid.people,2);assert.equal(a.aid.records,4);assert.equal(a.aid.totalCents,30000);
  assert.equal(a.aid.yearCents,20000);assert.equal(a.aid.yearHouseholds,2);
  assert.equal(a.aid.agencyHouseholds,1);assert.equal(a.aid.agencyMonthlyCents,50000);
});

test('Analisis papan pemuka: orang yang sama dalam dua isi rumah dikira sekali, di tempat dia tinggal',()=>{
  const db=new DatabaseSync(':memory:');
  db.exec('CREATE TABLE members(id INTEGER PRIMARY KEY,isActive INTEGER,state TEXT,birthDate TEXT,identificationNumber TEXT,household TEXT)');
  const add=db.prepare('INSERT INTO members VALUES(?,?,?,?,?,?)');
  // Ibu bapa di Kedah: anak berkahwin dicatat "Tidak" (tinggal di Selangor).
  add.run(1,1,'Kedah','1960-01-01','600101025555',JSON.stringify([{name:'Ain',birthDate:'1996-03-02',identificationNumber:'960302-02-5512',livesWithMember:'Tidak',residenceState:'Selangor'}]));
  // Suami di Perlis: Ain dicatat sebagai pasangan yang tinggal bersama.
  add.run(2,1,'Perlis','1991-09-17','910917025441',JSON.stringify([{name:'Ain',birthDate:'1996-03-02',identificationNumber:'960302025512',livesWithMember:'Ya'},{name:'Tiada IC',birthDate:'2020-01-01'}]));
  const a=dashboardAnalysis(db,new Date('2026-12-05T04:00:00Z'));
  assert.deepEqual(a.people,{heads:2,family:2});
  assert.deepEqual(a.states.map(r=>[r.state,r.heads,r.family]),[['Perlis',1,2],['Kedah',1,0]]);
});
