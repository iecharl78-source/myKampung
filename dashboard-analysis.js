// Ringkasan analisis papan pemuka (contoh awal): umur, bantuan, negeri dan status Asnaf.
// Hanya isi rumah aktif; orang yang mempunyai rekod kematian diluluskan tidak dikira.
export const ageGroups=[['0–6 tahun',0,6],['7–12 tahun',7,12],['13–17 tahun',13,17],['18–35 tahun',18,35],['36–59 tahun',36,59],['60 tahun ke atas',60,200]];
const unknownAge='Tiada tarikh lahir',unknownState='Belum dinyatakan';

// Umur penuh pada tarikh (YYYY-MM-DD) zon Malaysia; null jika tarikh lahir tiada/tidak sah.
export function ageOn(birthDate,today){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate||''),t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(today);if(!m||!t)return null;
 let age=t[1]-m[1];if(t[2]<m[2]||(t[2]===m[2]&&t[3]<m[3]))age--;return age>=0&&age<=150?age:null;
}
const tableExists=(db,name)=>!!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(name);
const stateName=v=>String(v||'').trim().replace(/\s+/g,' ')||unknownState;

export function dashboardAnalysis(db,now=new Date()){
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur'}).format(now);
 const deceased=new Set(tableExists(db,'death_records')?db.prepare("SELECT personKey FROM death_records WHERE status='approved'").all().map(r=>r.personKey):[]);
 // Lajur yang tiada (pangkalan data lama/minimum) dibaca sebagai kosong.
 const have=new Set(db.prepare('PRAGMA table_info(members)').all().map(c=>c.name));
 const pick=['state','birthDate','identityKey','identificationNumber','household','asnafStatus','externalAid','externalAidMonthly'].map(c=>have.has(c)?c:`'' AS ${c}`).join(',');
 const members=db.prepare(`SELECT id,${pick} FROM members WHERE ${have.has('isActive')?'isActive=1':'1'}`).all();
 const age=new Map([...ageGroups.map(([label])=>[label,{label,heads:0,family:0}]),[unknownAge,{label:unknownAge,heads:0,family:0}]]);
 const states=new Map(),asnaf={disahkan:0,siasat:0,bukan:0,belum:0};
 const people={heads:0,family:0};let agencyHouseholds=0,agencyMonthlyCents=0;
 const bucket=birthDate=>{const a=ageOn(birthDate,today);if(a===null)return age.get(unknownAge);const g=ageGroups.find(([,lo,hi])=>a>=lo&&a<=hi);return age.get(g[0]);};
 const addState=(name,kind)=>{const key=stateName(name);if(!states.has(key))states.set(key,{state:key,heads:0,family:0});states.get(key)[kind]++;};
 // Seorang boleh tercatat dua kali (contoh: anak berkahwin "tinggal berasingan" di rumah ibu bapa dan pasangan di rumah sendiri).
 // Kira sekali mengikut No. pengenalan; utamakan catatan di tempat dia tinggal (bukan "Tidak"), kemudian sebagai ahli utama.
 const persons=new Map();let anonymous=0;
 const rank=p=>(p.away?0:2)+(p.kind==='heads'?1:0);
 const consider=p=>{const ic=String(p.ic||'').replace(/[\s-]/g,'').toUpperCase();const key=ic?'ic:'+ic:'n:'+anonymous++;const old=persons.get(key);if(!old||rank(p)>rank(old))persons.set(key,p);};
 for(const m of members){
  asnaf[({Disahkan:'disahkan',Siasat:'siasat','Bukan asnaf':'bukan'})[m.asnafStatus]||'belum']++;
  if(String(m.externalAid||'').trim()){agencyHouseholds++;const v=Number.parseFloat(m.externalAidMonthly);if(Number.isFinite(v)&&v>0)agencyMonthlyCents+=Math.round(v*100);}
  if(!deceased.has(m.identityKey))consider({kind:'heads',ic:m.identificationNumber,birthDate:m.birthDate,state:m.state,away:false});
  let family=[];try{family=JSON.parse(m.household||'[]');}catch{}
  for(const p of family){
   if(p?.personKey&&deceased.has(p.personKey))continue;
   const away=p?.livesWithMember==='Tidak';
   consider({kind:'family',ic:p?.identificationNumber,birthDate:p?.birthDate,state:away&&p?.residenceState?p.residenceState:m.state,away});
  }
 }
 for(const p of persons.values()){people[p.kind]++;bucket(p.birthDate)[p.kind]++;addState(p.state,p.kind);}
 // Bantuan rasmi diterima (aid_records) bagi isi rumah aktif.
 const aidHave=tableExists(db,'aid_records')?new Set(db.prepare('PRAGMA table_info(aid_records)').all().map(c=>c.name)):new Set();
 const col=c=>aidHave.has(c)?'a.'+c:"''",cents=aidHave.has('amountCents')?'a.amountCents':'0',active=have.has('isActive')?'m.isActive=1':'1';
 const aid=aidHave.has('memberId')?db.prepare(`SELECT count(*) records,count(DISTINCT a.memberId) households,coalesce(sum(${cents}),0) cents,
   count(DISTINCT CASE WHEN ${col('recipientKind')}='ahli' THEN 'h'||a.memberId WHEN ${col('recipientKind')}='keluarga' THEN 'f'||a.memberId||'|'||lower(trim(${col('recipientName')})) END) people
   FROM aid_records a JOIN members m ON m.id=a.memberId WHERE ${active}`).get():{records:0,households:0,cents:0,people:0};
 const year=today.slice(0,4);
 const aidYear=aidHave.has('memberId')?db.prepare(`SELECT count(*) records,count(DISTINCT a.memberId) households,coalesce(sum(${cents}),0) cents FROM aid_records a JOIN members m ON m.id=a.memberId WHERE ${active} AND substr(${col('receivedDate')},1,4)=?`).get(year):{records:0,households:0,cents:0};
 const stateRows=[...states.values()].sort((a,b)=>(a.state===unknownState)-(b.state===unknownState)||(b.heads+b.family)-(a.heads+a.family)||a.state.localeCompare(b.state,'ms'));
 const ageRows=[...age.values()].filter(r=>r.label!==unknownAge||r.heads+r.family>0);
 return {asOf:today,households:members.length,people,age:ageRows,states:stateRows,asnaf,
  aid:{households:aid.households,people:aid.people,records:aid.records,totalCents:aid.cents,year,yearHouseholds:aidYear.households,yearRecords:aidYear.records,yearCents:aidYear.cents,agencyHouseholds,agencyMonthlyCents}};
}
