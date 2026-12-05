import {withAudit} from './accounts.js';
import {notify} from './community.js';
import {khairatAmount} from './khairat.js';
import {todayInMalaysia} from './public/age.js';

// Keahlian khairat: satu keahlian bagi setiap isi rumah (householdKey) untuk setiap tahun.
// Isi rumah memohon dan membayar yuran tahunan di luar sistem; pentadbir mengesahkan bayaran.
export const membershipMethods=['Tunai','Pindahan bank','Cek'];
export function initializeKhairatMembership(db){
 db.exec(`CREATE TABLE IF NOT EXISTS khairat_membership_settings(id INTEGER PRIMARY KEY CHECK(id=1),feeCents INTEGER NOT NULL CHECK(feeCents>=0),updatedAt TEXT NOT NULL);
 INSERT OR IGNORE INTO khairat_membership_settings(id,feeCents,updatedAt) VALUES(1,0,'');
 CREATE TABLE IF NOT EXISTS khairat_memberships(
 id INTEGER PRIMARY KEY,householdKey TEXT NOT NULL,memberId INTEGER REFERENCES members(id) ON DELETE SET NULL,memberName TEXT NOT NULL,
 year INTEGER NOT NULL CHECK(year BETWEEN 2000 AND 2100),feeCents INTEGER NOT NULL CHECK(feeCents>0),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','approved','rejected')),
 paymentDate TEXT NOT NULL,paymentMethod TEXT NOT NULL,paymentReference TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',
 requestedBy INTEGER NOT NULL REFERENCES users(id),requesterName TEXT NOT NULL,
 reviewNote TEXT NOT NULL DEFAULT '',reviewedBy TEXT NOT NULL DEFAULT '',reviewedAt TEXT NOT NULL DEFAULT '',
 createdAt TEXT NOT NULL,updatedAt TEXT NOT NULL);
 CREATE UNIQUE INDEX IF NOT EXISTS one_open_khairat_membership ON khairat_memberships(householdKey,year) WHERE status IN('pending','approved');`);
}
export const currentYear=()=>Number(todayInMalaysia().slice(0,4));
// Status semasa setiap isi rumah: aktif (tahun ini diluluskan), menunggu, tamat (pernah aktif) atau bukan ahli.
export function membershipStatuses(db,year=currentYear()){
 const map=new Map();
 for(const row of db.prepare("SELECT householdKey,year,status FROM khairat_memberships WHERE status IN('pending','approved')").all()){
  const s=map.get(row.householdKey)||{status:'bukan',year:null,lastYear:null,pendingYear:null};
  if(row.status==='approved'){if(row.year===year){s.status='aktif';s.year=year;}if(row.year<=year&&(s.lastYear===null||row.year>s.lastYear))s.lastYear=row.year;if(row.year>year)s.nextYear=row.year;}
  else if(row.year>=year&&(s.pendingYear===null||row.year<s.pendingYear))s.pendingYear=row.year;
  map.set(row.householdKey,s);
 }
 for(const s of map.values())if(s.status!=='aktif')s.status=s.pendingYear!==null?'menunggu':s.lastYear!==null?'tamat':'bukan';
 return map;
}
export const membershipFor=(map,householdKey)=>map.get(householdKey)||{status:'bukan',year:null,lastYear:null,pendingYear:null};
const own=(db,user)=>user.role==='ahli'?db.prepare('SELECT * FROM members WHERE id=? AND isActive=1').get(user.memberId):null;
export async function khairatMembershipRoutes({req,res,path,user,db,json,body,isSessionActive}){
 if(path==='/api/khairat/memberships'&&req.method==='GET'){
  const settings=db.prepare('SELECT feeCents,updatedAt FROM khairat_membership_settings WHERE id=1').get(),year=currentYear(),statuses=membershipStatuses(db,year);
  if(user.role==='ahli'){const m=own(db,user);json(res,200,{year,...settings,households:m?[{id:m.id,name:m.name,householdKey:m.householdKey,membership:membershipFor(statuses,m.householdKey)}]:[],rows:m?db.prepare('SELECT * FROM khairat_memberships WHERE householdKey=? ORDER BY year DESC,id DESC').all(m.householdKey):[]});return true;}
  const households=db.prepare('SELECT id,name,householdKey FROM members WHERE isActive=1 ORDER BY name,id').all().map(m=>({...m,membership:membershipFor(statuses,m.householdKey)}));
  json(res,200,{year,...settings,households,rows:db.prepare('SELECT * FROM khairat_memberships ORDER BY id DESC').all()});return true;
 }
 if(path==='/api/khairat/membership-fee'&&req.method==='PUT'){
  if(user.role!=='admin'){json(res,403,{error:'Yuran keahlian khairat hanya ditetapkan oleh pentadbir.'});return true;}
  const input=await body(req);if(!isSessionActive()){json(res,401,{error:'Sila log masuk semula.'});return true;}
  const old=db.prepare('SELECT * FROM khairat_membership_settings WHERE id=1').get();if(old.updatedAt!==input.expectedUpdatedAt){json(res,409,{error:'Yuran telah berubah. Muat semula sebelum menyimpan.'});return true;}
  const fee=khairatAmount(input.amount),now=new Date(Math.max(Date.now(),Date.parse(old.updatedAt)+1||0)).toISOString();
  withAudit(db,user,'Tetapkan yuran keahlian khairat','keahlian khairat','',()=>db.prepare('UPDATE khairat_membership_settings SET feeCents=?,updatedAt=? WHERE id=1').run(fee,now));json(res,200,{ok:true});return true;
 }
 if(path==='/api/khairat/memberships'&&req.method==='POST'){
  const input=await body(req);if(!isSessionActive()){json(res,401,{error:'Sila log masuk semula.'});return true;}
  const member=user.role==='ahli'?own(db,user):db.prepare('SELECT * FROM members WHERE id=? AND isActive=1').get(Number(input.memberId));
  if(!member){json(res,user.role==='ahli'?403:400,{error:user.role==='ahli'?'Akaun ini tidak dipautkan kepada ahli aktif.':'Sila pilih ahli aktif.'});return true;}
  const fee=db.prepare('SELECT feeCents FROM khairat_membership_settings WHERE id=1').get().feeCents;if(!fee){json(res,409,{error:'Pentadbir belum menetapkan yuran keahlian khairat tahunan.'});return true;}
  const year=Number(input.year),now=currentYear(),minYear=user.role==='ahli'?now:now-5;
  if(!Number.isInteger(year)||year<minYear||year>now+1)throw Error(user.role==='ahli'?'Sila pilih tahun semasa atau tahun hadapan.':`Tahun keahlian mesti antara ${minYear} dan ${now+1}.`);
  const date=input.paymentDate;if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date>todayInMalaysia())throw Error('Tarikh bayaran yuran mesti sah dan tidak pada masa hadapan.');
  if(!membershipMethods.includes(input.paymentMethod))throw Error('Sila pilih kaedah bayaran yang sah.');
  if(typeof input.paymentReference!=='string'||!input.paymentReference.trim()||input.paymentReference.length>200)throw Error('Sila isi nombor resit atau rujukan bayaran (maksimum 200 aksara).');
  if(typeof (input.note??'')!=='string'||(input.note??'').length>1000)throw Error('Catatan maksimum 1000 aksara.');
  if(input.confirm!==true)throw Error('Sila sahkan yuran keahlian telah dibayar.');
  if(db.prepare("SELECT id FROM khairat_memberships WHERE householdKey=? AND year=? AND status IN('pending','approved')").get(member.householdKey,year)){json(res,409,{error:`Keahlian khairat ${year} bagi isi rumah ini sudah dimohon atau aktif.`});return true;}
  // Pentadbir yang menerima yuran di kaunter boleh terus meluluskan; permohonan lain menunggu pengesahan.
  const approveNow=user.role==='admin'&&input.approveNow===true,stamp=new Date().toISOString();
  const r=withAudit(db,user,approveNow?'Rekod keahlian khairat':'Mohon keahlian khairat','keahlian khairat',member.id,()=>{const result=db.prepare('INSERT INTO khairat_memberships(householdKey,memberId,memberName,year,feeCents,status,paymentDate,paymentMethod,paymentReference,note,requestedBy,requesterName,reviewNote,reviewedBy,reviewedAt,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(member.householdKey,member.id,member.name,year,fee,approveNow?'approved':'pending',date,input.paymentMethod,input.paymentReference.trim(),(input.note??'').trim(),user.id,user.fullName,approveNow?'Bayaran diterima di kaunter':'',approveNow?user.username:'',approveNow?stamp:'',stamp,stamp);if(!approveNow)notify(db,{admin:true,title:'Keahlian khairat menunggu pengesahan',body:`${member.name} · ${year}`});return result;});
  json(res,approveNow?201:202,{id:Number(r.lastInsertRowid),status:approveNow?'approved':'pending'});return true;
 }
 const review=path.match(/^\/api\/khairat\/memberships\/(\d+)\/review$/);
 if(review&&req.method==='POST'){
  if(user.role!=='admin'){json(res,403,{error:'Pengesahan keahlian khairat hanya untuk pentadbir.'});return true;}
  const input=await body(req);if(!isSessionActive()){json(res,401,{error:'Sila log masuk semula.'});return true;}
  const row=db.prepare('SELECT * FROM khairat_memberships WHERE id=?').get(Number(review[1]));if(!row){json(res,404,{error:'Permohonan keahlian tidak ditemui.'});return true;}
  if(row.updatedAt!==input.expectedUpdatedAt||row.status!=='pending'){json(res,409,{error:'Permohonan telah berubah atau diproses. Muat semula.'});return true;}
  if(!['approve','reject'].includes(input.decision)||typeof (input.reviewNote??'')!=='string'||(input.reviewNote??'').length>1000)throw Error('Maklumat keputusan tidak sah.');
  const approve=input.decision==='approve',note=(input.reviewNote??'').trim();if(!approve&&!note)throw Error('Sila nyatakan sebab penolakan.');if(approve&&input.confirm!==true)throw Error('Sila sahkan yuran telah diterima.');
  const now=new Date(Math.max(Date.now(),Date.parse(row.updatedAt)+1)).toISOString();
  withAudit(db,user,approve?'Lulus keahlian khairat':'Tolak keahlian khairat','keahlian khairat',row.id,()=>{db.prepare('UPDATE khairat_memberships SET status=?,reviewNote=?,reviewedBy=?,reviewedAt=?,updatedAt=? WHERE id=?').run(approve?'approved':'rejected',note,user.username,now,now,row.id);notify(db,{userId:row.requestedBy,title:approve?'Keahlian khairat diluluskan':'Keahlian khairat ditolak',body:`${row.memberName} · ${row.year}${note?' · '+note:''}`});});
  json(res,200,{ok:true});return true;
 }
 return false;
}
