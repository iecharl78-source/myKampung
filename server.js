import {initializeAidCampaigns,aidCampaignRoutes} from './aid-campaigns.js';
import {initializeAidCardSettings,aidCardSettingsRoutes} from './aid-card-settings.js';
import {initializeAidAcknowledgements,aidAcknowledgementRoutes} from './aid-acknowledgements.js';
import {initializeAsnaf,readAsnafSettings,classifyAsnaf,asnafSettingsRoute} from './asnaf.js';
import {backupMonitorRoute} from './backup-monitor.js';
import {dataQualityRoute} from './data-quality.js';
import {historyReason,initializeMemberHistory,recordMemberChange,memberHistoryRoutes} from './member-history.js';
import {initializeTaskHub,taskHubRoutes} from './task-hub.js';
import {activeSession,initializeSecurity,securityBlocked,securityFailure,securityClear,verifyMfa,securityRoutes} from './security.js';
import {initializeAccessSettings,memberModules,moduleForPath,accessSettingsRoutes} from './access-settings.js';
import {initializeKhairat,khairatRoutes} from './khairat.js';
import {membershipStatuses,membershipFor} from './khairat-membership.js';
import {initializeDeaths,deathRoutes,deathLabels,deceasedAccount} from './deaths.js';
import http from 'node:http';
import {initializeHeadChanges,headChangeRoutes,pendingHeadChange} from './household-head-changes.js';
import {familyIdentity,familyAudit,stampFamilyAudit,auditActor} from './family-identities.js';
import {normalizeFamilyResidence} from './public/family-residence.js';
import {initializeHousing,housingCatalog,housingRoutes,readHousing,checkHousing} from './housing.js';
import {normalizeResident} from './public/resident-fields.js';
import {fullBackupRoute} from './full-backup-route.js';
import {dashboardData} from './dashboard.js';
import {initializeAidRequests,aidRequestRoutes} from './aid-requests.js';
import { runtimeConfig,clientAddress,identityNumberRequired } from './runtime-config.js';
const runtime=runtimeConfig();
import { DatabaseSync } from './sqlite.js';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrateAddress, migrateMemberDetails, migrateMemberStatus, migrateEmployerAddress, migrateMemberIdentity } from './migrations.js';
import { formatAddress } from './public/address.js';
import { normalizeEducation } from './public/education.js';
import { normalizeMemberDetails, memberDetailFields } from './public/member-details.js';
import { memberColumns, digest, duplicateMatches, identityConflicts, identityConflictMessage, createBackup, readBackup } from './data-tools.js';
import { initializeRegistrations,registrationRoutes,publicRegistrationRoutes,readRegistrations,registrationColumns } from './registrations.js';
import { initializeCommunity,communityRoutes,communityState as bulletinState,readCommunity } from './community.js';
import { reportRoute } from './reports.js';
import { initializeAid,aidRoutes,aidColumns,readAidBackup,aidTypeColumns,readAidTypes } from './aid.js';
import { initializeAccounts, publicUser, verifyPassword, audit, withAudit, accountRoutes } from './accounts.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const data = process.env.DATA_DIR || join(root, 'data');
mkdirSync(data, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(data, 'kampung.sqlite'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS members (id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, birthDate TEXT NOT NULL DEFAULT '', gender TEXT NOT NULL DEFAULT '', occupation TEXT NOT NULL DEFAULT '', address TEXT NOT NULL, household TEXT NOT NULL, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL);`);
migrateAddress(db);
migrateMemberDetails(db);
migrateMemberStatus(db);
migrateEmployerAddress(db);
migrateMemberIdentity(db);
initializeHousing(db);
initializeAccounts(db,process.env.ADMIN_PASSWORD);initializeSecurity(db);
initializeAid(db);initializeAidAcknowledgements(db);initializeAidCampaigns(db);initializeAidCardSettings(db);
initializeRegistrations(db);
initializeCommunity(db);
initializeAidRequests(db);
initializeHeadChanges(db);initializeDeaths(db);initializeKhairat(db);initializeAccessSettings(db);initializeTaskHub(db);initializeMemberHistory(db);initializeAsnaf(db);
const sessions = new Map(), attempts = new Map(), restorePreviews = new Map();
const allMembers = () => db.prepare('SELECT * FROM members ORDER BY id DESC').all().map(x=>({...x,household:JSON.parse(x.household)}));
const allAid=()=>db.prepare('SELECT * FROM aid_records ORDER BY id').all();
const allAidTypes=()=>db.prepare('SELECT * FROM aid_types ORDER BY id').all();
const allRegistrations=()=>db.prepare('SELECT * FROM registrations ORDER BY id').all().map(row=>({...row,data:JSON.parse(row.data)}));
const communityState=()=>({members:allMembers(),aid:allAid(),aidTypes:allAidTypes(),registrations:allRegistrations(),community:bulletinState(db),housing:housingCatalog(db)});
function safetySnapshot(prefix) {
  const backupDir=join(data,'backups'); mkdirSync(backupDir,{recursive:true,mode:0o700});
  const filename=`${prefix}-${Date.now()}-${randomBytes(4).toString('hex')}.json`;
  writeFileSync(join(backupDir,filename),JSON.stringify(createBackup(allMembers(),allAid(),allAidTypes(),allRegistrations(),bulletinState(db),housingCatalog(db))),{mode:0o600,flag:'wx'});
  return filename;
}
function revokeSessions(userId) {
  for(const [key,session] of sessions) if(session.userId===userId) { sessions.delete(key);restorePreviews.delete(key); }
}
function duplicateWarning(res, member, input, excludedId) {
  // No. pengenalan berganda disekat terus; tiada pilihan "simpan sebagai rekod berasingan".
  const conflicts=identityConflicts(member,allMembers(),excludedId);
  if(conflicts.length){json(res,409,{error:identityConflictMessage(conflicts),code:'IDENTITY_CONFLICT',conflicts});return true;}
  const matches=duplicateMatches(member,allMembers(),excludedId);
  const confirmation=digest({member,matches});
  if (matches.length && input.duplicateConfirmation!==confirmation) {
    json(res,409,{error:'Rekod ahli atau keluarga yang serupa ditemui. Semak sebelum menyimpan sebagai rekod berasingan.',code:'DUPLICATE',matches,confirmation});
    return true;
  }
  return false;
}
const json = (res, status, body) => { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'}); res.end(JSON.stringify(body)); };
async function body(req, limit=262144) {
  const chunks=[]; let size=0;
  for await (const chunk of req) { size+=chunk.length; if (size>limit) throw Error('Data terlalu besar.'); chunks.push(chunk); }
  const raw=Buffer.concat(chunks).toString('utf8');
  try { return JSON.parse(raw); } catch { throw Error('Format data tidak sah.'); }
}
function validate(input,{catalog=true,existingMember=null,housingBase=existingMember,keepFamilyAudit=false,requireIdentity=false}={}) {
  const text = (v, max = 200) => { if (typeof v !== 'string' || v.length > max) throw Error('Maklumat tidak sah atau terlalu panjang.'); return v.trim(); };
  const name = text(input.name), phone = text(input.phone, 30);
  const addressParts = {
    address1: text(input.address1 ?? input.address ?? '', 1000),
    address2: text(input.address2 ?? '', 500), district: text(input.district ?? '', 100),
    postcode: text(input.postcode ?? '', 20), state: text(input.state ?? '', 100), country: text(input.country ?? '', 100),
  };
  if (addressParts.postcode && addressParts.country.toLowerCase() === 'malaysia' && !/^\d{5}$/.test(addressParts.postcode)) throw Error('Sila masukkan poskod Malaysia 5 digit atau kosongkan jika belum diketahui.');
  const address = formatAddress(addressParts);
  if (!name || !addressParts.address1 || !/^[+\d\s()-]{7,30}$/.test(phone)) throw Error('Sila isi nama, alamat dan nombor telefon yang sah.');
  const date = value => { const s = text(value || '', 10); if (s && (!/^\d{4}-\d{2}-\d{2}$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0,10) !== s || s > new Date().toISOString().slice(0,10))) throw Error('Tarikh lahir tidak sah.'); return s; };
  const gender = text(input.gender || '', 20);
  if (!['','Lelaki','Perempuan'].includes(gender)) throw Error('Jantina tidak sah.');
  if (!Array.isArray(input.household) || input.household.length > 30) throw Error('Maksimum 30 ahli keluarga.');
  const existingFamily=existingMember?JSON.parse(existingMember.household):[];
  const household = input.household.map(person => {
    const name = text(person.name), relationship = text(person.relationship, 30);
    if (!name || !['Pasangan','Anak','Ibu','Bapa','Penjaga','Lain-lain'].includes(relationship)) throw Error('Lengkapkan nama dan hubungan ahli keluarga.');
    const familyPhone = person.phone===undefined ? undefined : text(person.phone, 30);
    if (familyPhone && !/^[+\d\s()-]{7,30}$/.test(familyPhone)) throw Error('Sila masukkan nombor telefon ahli keluarga yang sah.');
    const identity = familyIdentity(person,existingFamily);
    return {name, relationship,...identity,...(familyPhone===undefined?{}:{phone:familyPhone}), birthDate: date(person.birthDate), ...normalizeEducation(person),...normalizeFamilyResidence(person),...(Object.keys(person).some(k=>['identificationNumber','nickname','email','maritalStatus','monthlyIncome','disabilityStatus','disabilityCardNumber','disabilityBenefit','disabilityIncome'].includes(k))?normalizeResident(person):{}),...familyAudit({...person,...identity},existingFamily,keepFamilyAudit)};
  });
  const keys=household.map(p=>p.personKey).filter(Boolean);if(new Set(keys).size!==keys.length)throw Error('Maklumat identiti keluarga berulang dalam borang.');
  const isActive=input.isActive ?? 1;
  if(isActive!==0 && isActive!==1) throw Error('Maklumat status ahli tidak sah.');
  const deactivatedAt=isActive===0 ? text(input.deactivatedAt ?? '',50) : '';
  if(deactivatedAt && !Number.isFinite(Date.parse(deactivatedAt))) throw Error('Tarikh nyahaktif tidak sah.');
  const inactivityReason=isActive===0 ? text(input.inactivityReason ?? '',500) : '';
  const details=normalizeMemberDetails(input);if(catalog)checkHousing(db,details,housingBase);
  if(requireIdentity){
    if(!details.identificationNumber)throw Error('Sila isi No. pengenalan (MyKad/pasport/surat beranak) ahli utama.');
    const missing=household.filter(p=>!p.identificationNumber).map(p=>p.name);
    if(missing.length)throw Error(`Sila isi No. pengenalan (MyKad/pasport/surat beranak) bagi ahli keluarga: ${missing.join(', ')}.`);
  }
  return {name, phone, address, ...addressParts, ...details, birthDate:date(input.birthDate), gender, occupation:text(input.occupation || ''), household,isActive,deactivatedAt,inactivityReason};
}
const staticFiles = {'/':['index.html','text/html'], '/daftar':['registration.html','text/html'], '/daftar/':['registration.html','text/html'], '/registration.js':['registration.js','text/javascript'], '/registrations-ui.js':['registrations-ui.js','text/javascript'], '/portal-ui.js':['portal-ui.js','text/javascript'], '/dashboard-ui.js':['dashboard-ui.js','text/javascript'], '/dashboard-analysis-ui.js':['dashboard-analysis-ui.js','text/javascript'], '/security-ui.js':['security-ui.js','text/javascript'], '/task-hub-ui.js':['task-hub-ui.js','text/javascript'], '/member-history-ui.js':['member-history-ui.js','text/javascript'], '/data-quality-ui.js':['data-quality-ui.js','text/javascript'], '/backup-monitor-ui.js':['backup-monitor-ui.js','text/javascript'], '/portal-aid.js':['portal-aid.js','text/javascript'], '/asnaf-settings-ui.js':['asnaf-settings-ui.js','text/javascript'], '/administration-ui.js':['administration-ui.js','text/javascript'], '/khairat-ui.js':['khairat-ui.js','text/javascript'], '/khairat-membership-ui.js':['khairat-membership-ui.js','text/javascript'], '/deaths-ui.js':['deaths-ui.js','text/javascript'], '/head-changes-ui.js':['head-changes-ui.js','text/javascript'], '/ui-icons.js':['ui-icons.js','text/javascript'], '/navigation.js':['navigation.js','text/javascript'], '/app.js':['app.js','text/javascript'], '/reports-ui.js':['reports-ui.js','text/javascript'], '/acknowledgement-status.js':['acknowledgement-status.js','text/javascript'], '/aid-acknowledgements-ui.js':['aid-acknowledgements-ui.js','text/javascript'], '/aid-ui.js':['aid-ui.js','text/javascript'], '/aid-campaigns-ui.js':['aid-campaigns-ui.js','text/javascript'],'/aid-card-ui.js':['aid-card-ui.js','text/javascript'],'/table-pager.js':['table-pager.js','text/javascript'], '/password-tools.js':['password-tools.js','text/javascript'], '/form-state.js':['form-state.js','text/javascript'], '/age.js':['age.js','text/javascript'], '/address.js':['address.js','text/javascript'], '/education.js':['education.js','text/javascript'], '/family-residence.js':['family-residence.js','text/javascript'], '/resident-fields.js':['resident-fields.js','text/javascript'], '/phase-one-ui.js':['phase-one-ui.js','text/javascript'], '/member-details.js':['member-details.js','text/javascript'], '/style.css':['style.css','text/css']};
// Panduan pengguna awam: halaman, gaya dan fail dalam public/panduan (imej/PDF) disenarai putih semasa mula.
Object.assign(staticFiles,{'/panduan-ahli':['panduan-ahli.html','text/html'],'/panduan-ahli.css':['panduan-ahli.css','text/css']});
const guideTypes={jpg:'image/jpeg',png:'image/png',pdf:'application/pdf',css:'text/css'};
if(existsSync(join(root,'public','panduan')))for(const file of readdirSync(join(root,'public','panduan'))){const ext=/^[\w.-]+\.(jpg|png|pdf)$/i.exec(file)?.[1]?.toLowerCase();if(ext)staticFiles['/panduan/'+file]=['panduan/'+file,guideTypes[ext]];}
// Manual pengguna penuh: hanya untuk Pentadbir/Petugas yang log masuk (disemak selepas sesi dibaca).
const staffGuideFiles={};
if(existsSync(join(root,'public','panduan-penuh'))){staffGuideFiles['/panduan-penuh']=['panduan-penuh/index.html','text/html'];for(const file of readdirSync(join(root,'public','panduan-penuh'))){const ext=/^[\w.-]+\.(jpg|png|pdf|css)$/i.exec(file)?.[1]?.toLowerCase();if(ext)staffGuideFiles['/panduan-penuh/'+file]=['panduan-penuh/'+file,guideTypes[ext]];}}
const server = http.createServer(async (req,res) => {
  res.setHeader('Cache-Control','no-store'); res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  res.setHeader('Referrer-Policy','no-referrer');
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    if(['POST','PUT','DELETE'].includes(req.method)&&req.headers['sec-fetch-site']==='cross-site')return json(res,403,{error:'Asal permintaan tidak dibenarkan.'});
    if(runtime.publicOrigin)res.setHeader('Strict-Transport-Security','max-age=31536000');
    if(path==='/healthz' && req.method==='GET'){db.prepare('SELECT 1').get();return json(res,200,{ok:true});}
    if (req.method === 'GET' && staticFiles[path]) { const [file,type] = staticFiles[path]; res.writeHead(200, {'Content-Type':/^(text\/|application\/javascript)/.test(type)?`${type}; charset=utf-8`:type}); return res.end(readFileSync(join(root,'public',file))); }
    if (['POST','PUT','DELETE'].includes(req.method) && req.headers.origin && req.headers.origin !== (runtime.publicOrigin || `${process.env.COOKIE_SECURE === '1' ? 'https' : 'http'}://${req.headers.host}`)) return json(res,403,{error:'Asal permintaan tidak dibenarkan.'});
    if(path==='/api/housing/catalog'&&req.method==='GET')return json(res,200,housingCatalog(db));
    if(await publicRegistrationRoutes({req,res,path,db,json,body,validate,clientIp:clientAddress(req,runtime)})) return;
    if (path === '/api/login' && req.method === 'POST') {
      const key = clientAddress(req,runtime), now = Date.now();
      if (attempts.size > 10000) for (const [k,v] of attempts) if (v.until < now) attempts.delete(k);
      const rate = attempts.get(key);
      if (rate && rate.until > now && rate.count >= 5) return json(res,429,{error:'Terlalu banyak percubaan. Cuba lagi selepas 15 minit.'});
      const input = await body(req);
      if(!db.prepare('SELECT id FROM users LIMIT 1').get()) return json(res,503,{error:'Pentadbir belum disediakan. Tetapkan ADMIN_PASSWORD pada pelayan.'});
      const username=typeof input.username==='string' ? input.username.trim().toLowerCase() : 'admin';
      if(securityBlocked(db,'login:'+username))return json(res,429,{error:'Terlalu banyak percubaan untuk akaun ini. Cuba selepas 15 minit.'});
      const user=db.prepare('SELECT * FROM users WHERE username=?').get(username);
      const password = typeof input.password === 'string' && input.password.length <= 1000 ? input.password : '';
      if (!verifyPassword(user,password) || user.isActive!==1 || (user.role==='ahli' && deceasedAccount(db,user.memberId)) || (user.role==='ahli' && !db.prepare('SELECT id FROM members WHERE id=? AND isActive=1').get(user.memberId))) {
        securityFailure(db,'login:'+username);attempts.set(key,{count:rate && rate.until > now ? rate.count+1 : 1,until:rate && rate.until > now ? rate.until : now+900000});
        return json(res,401,{error:'Nama pengguna atau kata laluan tidak tepat, atau akaun tidak aktif.'});
      }
      if(!verifyMfa(db,user,input.code)){securityFailure(db,'login:'+username);attempts.set(key,{count:rate&&rate.until>now?rate.count+1:1,until:rate&&rate.until>now?rate.until:now+900000});return json(res,401,{error:'Masukkan kod aplikasi pengesah atau kod pemulihan 2FA yang sah.',mfaRequired:true});}
      securityClear(db,'login:'+username);attempts.delete(key);
      for (const [k,v] of sessions) if (v.expires<=now||v.lastSeen<=now-1800000){sessions.delete(k);restorePreviews.delete(k);}
      const previous=[...sessions.entries()].filter(([,s])=>s.userId===user.id).sort((a,b)=>a[1].createdAt-b[1].createdAt);while(previous.length>=10){const [key]=previous.shift();sessions.delete(key);restorePreviews.delete(key);}
      const token = randomBytes(32).toString('hex'); sessions.set(token,{userId:user.id,id:randomBytes(16).toString('hex'),createdAt:now,lastSeen:now,expires:now+8*3600000});
      res.setHeader('Set-Cookie',`session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${process.env.COOKIE_SECURE === '1' ? '; Secure' : ''}`);
      audit(db,user,'Log masuk','akaun',user.id);
      return json(res,200,{ok:true,user:{...publicUser(user),modules:memberModules(db,user)}});
    }
    const token = (req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith('session='))?.slice(8);
    const session=sessions.get(token);
    const user=activeSession(session) ? db.prepare('SELECT * FROM users WHERE id=? AND isActive=1').get(session.userId) : null;
    if(req.method==='GET'&&staffGuideFiles[path]){
      if(!user||user.role==='ahli'){res.writeHead(302,{Location:user?'/panduan-ahli':'/','Cache-Control':'no-store'});return res.end();}
      const [file,type]=staffGuideFiles[path];res.writeHead(200,{'Content-Type':/^text\//.test(type)?`${type}; charset=utf-8`:type,'Cache-Control':'private, no-store'});return res.end(readFileSync(join(root,'public',file)));
    }
    if(!user || (user.role==='ahli' && deceasedAccount(db,user.memberId)) || (user.role==='ahli' && !db.prepare('SELECT id FROM members WHERE id=? AND isActive=1').get(user.memberId))) { if(token) { sessions.delete(token);restorePreviews.delete(token); } return json(res,401,{error:'Sila log masuk.'}); }
    session.lastSeen=Date.now();
    if(await aidAcknowledgementRoutes({req,res,path,user,db,json,body,isSessionActive:()=>sessions.get(token)===session&&session.expires>Date.now()}))return;
    if(await asnafSettingsRoute({req,res,path,user,db,json,body,isSessionActive:()=>sessions.get(token)===session&&session.expires>Date.now()}))return;
    if(await backupMonitorRoute({req,res,path,user,db,json,isSessionActive:()=>sessions.get(token)===session&&session.expires>Date.now()&&db.prepare("SELECT id FROM users WHERE id=? AND role='admin' AND isActive=1").get(user.id)}))return;
    if(dataQualityRoute({req,res,path,user,db,json}))return;
    if(await memberHistoryRoutes({req,res,path,user,db,json}))return;
    if(await taskHubRoutes({req,res,path,user,db,json,body,isSessionActive:()=>sessions.get(token)===session&&session.expires>Date.now()&&db.prepare("SELECT id FROM users WHERE id=? AND role='admin' AND isActive=1").get(user.id)}))return;
    if(await securityRoutes({req,res,path,user,db,json,body,sessions,token,restorePreviews}))return;
    if (path === '/api/session' && req.method === 'GET') return json(res,200,{ok:true,user:{...publicUser(user),modules:memberModules(db,user)}});
    const requestedModule=moduleForPath(path);if(user.role!=='admin'&&requestedModule&&!memberModules(db,user)[requestedModule])return json(res,403,{error:'Akses modul ini telah dinyahaktifkan oleh pentadbir.'});
    if(path==='/api/module-households'&&req.method==='GET'){const module=new URL(req.url,'http://localhost').searchParams.get('module');if(!['aid','headChanges','deaths'].includes(module)||user.role==='ahli'||!memberModules(db,user)[module])return json(res,403,{error:'Akses modul ini tidak dibenarkan.'});return json(res,200,allMembers().map(m=>({id:m.id,name:m.name,isActive:m.isActive,...(module==='aid'?{birthDate:m.birthDate,household:m.household.map(p=>({name:p.name,birthDate:p.birthDate}))}:{})})));}
    if(await accessSettingsRoutes({req,res,path,user,db,json,body,isSessionActive:()=>sessions.get(token)===session&&session.expires>Date.now()&&db.prepare("SELECT id FROM users WHERE id=? AND role='admin' AND isActive=1").get(user.id)}))return;
    if(await fullBackupRoute({req,res,path,user,db,json,body,dataDir:data,isSessionActive:()=>sessions.get(token)===session&&session.expires>Date.now()&&db.prepare("SELECT id FROM users WHERE id=? AND role='admin' AND isActive=1").get(user.id)}))return;
    if(await khairatRoutes({req,res,path,user,db,json,body,isSessionActive:()=>sessions.get(token)===session&&session.expires>Date.now()&&db.prepare('SELECT id FROM users WHERE id=? AND isActive=1').get(user.id)}))return;
    if(await deathRoutes({req,res,path,user,db,json,body,revokeSessions,isSessionActive:()=>sessions.get(token)===session&&session.expires>Date.now()&&db.prepare('SELECT id FROM users WHERE id=? AND isActive=1').get(user.id)}))return;
    if(await headChangeRoutes({req,res,path,user,db,json,body,validate,revokeSessions,isSessionActive:()=>sessions.get(token)===session&&session.expires>Date.now()&&db.prepare('SELECT id FROM users WHERE id=? AND isActive=1').get(user.id)}))return;
    if(user.role==='ahli'&&((path==='/api/portal/profile'&&req.method==='PUT')||(path==='/api/aid-requests'&&req.method==='POST'))&&pendingHeadChange(db,user.memberId))return json(res,409,{error:'Sila tunggu keputusan pertukaran ketua keluarga sebelum menghantar perubahan profil/bantuan.'});
    if(path==='/api/dashboard' && req.method==='GET')return json(res,200,dashboardData(db,{...user,modules:memberModules(db,user)}));
    if(await housingRoutes({req,res,path,user,db,json,body}))return;
    if(await aidRequestRoutes({req,res,path,user,db,json,body}))return;
    if(await communityRoutes({req,res,path,user,db,json,body,validate})) return;
    if(user.role==='ahli' && !['/api/password','/api/logout'].includes(path))return json(res,403,{error:'Akaun ahli hanya boleh mengakses portal sendiri.'});
    if(await aidCampaignRoutes({req,res,path,user,db,json,body})) return;
    if(await aidCardSettingsRoutes({req,res,path,user,db,json,body})) return;
    if(await registrationRoutes({req,res,path,user,db,json,body,validate})) return;
    if(await accountRoutes({req,res,path,user,db,json,body,revokeSessions})) return;
    const adminOnly=path==='/api/backup' || path.startsWith('/api/restore/') || req.method==='DELETE';
    if(adminOnly && user.role!=='admin') return json(res,403,{error:'Akses ini terhad kepada pentadbir.'});
    if(reportRoute({req,res,path,user,db,json,members:allMembers,aid:allAid})) return;
    if(await aidRoutes({req,res,path,user,db,json,body,safetySnapshot})) return;
    if (path === '/api/logout' && req.method === 'POST') { audit(db,user,'Log keluar','akaun',user.id); sessions.delete(token); restorePreviews.delete(token); res.setHeader('Set-Cookie','session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'); return json(res,200,{ok:true}); }
    if (path === '/api/members' && req.method === 'GET') {const {thresholdCents}=readAsnafSettings(db),khairat=membershipStatuses(db);return json(res,200,allMembers().map(m=>{const member=deathLabels(db,m);return {...member,asnaf:classifyAsnaf(member,thresholdCents),khairatMembership:membershipFor(khairat,m.householdKey)};}));}
    if (path === '/api/backup' && req.method === 'GET') {
      res.setHeader('Content-Disposition',`attachment; filename="myKampung-sandaran-${new Date().toISOString().replace(/[:.]/g,'-')}.json"`);
      const backup=createBackup(allMembers(),allAid(),allAidTypes(),allRegistrations(),bulletinState(db),housingCatalog(db));audit(db,user,'Muat turun sandaran','sistem','');
      return json(res,200,backup);
    }
    if (path === '/api/restore/preview' && req.method === 'POST') {
      restorePreviews.delete(token);
      for (const [key,value] of restorePreviews) if(value.expires<Date.now() || !sessions.has(key)) restorePreviews.delete(key);
      if (restorePreviews.size>=20) return json(res,429,{error:'Terlalu banyak pratonton pemulihan. Cuba lagi kemudian.'});
      const input=await body(req,10*1024*1024);
      if(db.prepare('SELECT id FROM aid_acknowledgements LIMIT 1').get())return json(res,409,{error:'Pengakuan bantuan memerlukan sandaran/pemulihan penuh SQLite. Pemulihan JSON disekat supaya bukti dan sejarah tidak hilang.'});
      if(db.prepare('SELECT id FROM aid_campaigns LIMIT 1').get())return json(res,409,{error:'Agihan bantuan memerlukan sandaran/pemulihan penuh SQLite. Pemulihan JSON disekat supaya senarai penerima dan kelulusan JK tidak hilang.'});
      const records=readBackup(input,row=>validate(row,{catalog:false,keepFamilyAudit:true})), aid=readAidBackup(input,records), aidTypes=readAidTypes(input),registrations=readRegistrations(input,records,row=>validate(row,{catalog:false})),community=readCommunity(input),housing=readHousing(input), current=allMembers();
      if(input.version===1 && allAid().length) return json(res,409,{error:'Sandaran lama tidak mengandungi bantuan. Gunakan sandaran versi baharu supaya rekod bantuan tidak hilang.'});
      if(input.version<3 && allAidTypes().length) return json(res,409,{error:'Sandaran lama tidak mengandungi jenis bantuan. Gunakan sandaran versi terkini supaya senarai jenis bantuan tidak hilang.'});
      const typeIds=new Set(aidTypes.map(type=>type.id));
      if(aid.some(record=>record.aidTypeId!==null && !typeIds.has(record.aidTypeId))) return json(res,400,{error:'Maklumat pautan jenis bantuan dalam sandaran tidak sah.'});
      if(input.version<4 && allRegistrations().length) return json(res,409,{error:'Sandaran lama tidak mengandungi permohonan pendaftaran. Gunakan sandaran terkini supaya permohonan tidak hilang.'});
      if(input.version<5 && (bulletinState(db).announcements.length||bulletinState(db).events.length))return json(res,409,{error:'Sandaran lama tidak mengandungi pengumuman dan aktiviti. Gunakan sandaran terkini.'});
      if(input.version<6&&(housingCatalog(db).zones.length||housingCatalog(db).housingTypes.length))return json(res,409,{error:'Sandaran lama tiada katalog zon/rumah. Gunakan sandaran terkini (versi 7).'});
      const codes={zoneCode:new Set(housing.zones.map(r=>r.code)),housingTypeCode:new Set(housing.housingTypes.map(r=>r.code))};
      for(const row of [...records,...registrations.map(r=>r.data)])for(const key of Object.keys(codes))if(row[key]&&!codes[key].has(row[key]))throw Error('Maklumat zon atau jenis rumah dalam sandaran tidak sepadan dengan katalog.');
      const previewToken=randomBytes(24).toString('hex');
      restorePreviews.set(token,{previewToken,records,aid,aidTypes,registrations,community,housing,current:digest(communityState()),expires:Date.now()+10*60000});
      return json(res,200,{previewToken,createdAt:input.createdAt,records:records.length,aid:aid.length,family:records.reduce((n,m)=>n+m.household.length,0),currentRecords:current.length});
    }
    if (path === '/api/restore/confirm' && req.method === 'POST') {
      const input=await body(req), preview=restorePreviews.get(token);
      if(db.prepare('SELECT id FROM aid_acknowledgements LIMIT 1').get())return json(res,409,{error:'Pengakuan bantuan memerlukan sandaran/pemulihan penuh SQLite. Pemulihan JSON disekat supaya bukti dan sejarah tidak hilang.'});
      if(db.prepare('SELECT id FROM aid_campaigns LIMIT 1').get())return json(res,409,{error:'Agihan bantuan memerlukan sandaran/pemulihan penuh SQLite. Pemulihan JSON disekat supaya senarai penerima dan kelulusan JK tidak hilang.'});
      if (!preview || preview.expires<Date.now() || preview.previewToken!==input.previewToken) return json(res,409,{error:'Pratonton tamat atau tidak sah. Pilih fail sandaran semula.'});
      if (!verifyPassword(user,input.password)) {
        restorePreviews.delete(token);
        return json(res,400,{error:'Kata laluan tidak tepat. Pilih fail semula untuk mencuba.'});
      }
      if (input.confirmation!=='PULIHKAN') return json(res,400,{error:'Sila taip PULIHKAN untuk mengesahkan penggantian data.'});
      if (digest(communityState())!==preview.current) { restorePreviews.delete(token); return json(res,409,{error:'Data telah berubah sejak pratonton. Pilih fail semula untuk menyemak keadaan terkini.'}); }
      const safetyBackup=safetySnapshot('sebelum-pemulihan'),beforeRestore=allMembers();
      db.exec('BEGIN IMMEDIATE');
      try {
        const links=db.prepare("SELECT u.id,m.identityKey FROM users u JOIN members m ON m.id=u.memberId WHERE u.role='ahli'").all();
        db.exec('DELETE FROM registrations');
        db.exec('DELETE FROM aid_records');
        db.exec('DELETE FROM aid_types');
        db.exec('DELETE FROM members');
        db.exec('DELETE FROM community_zones; DELETE FROM housing_types');
        for(const [key,table] of [['zones','community_zones'],['housingTypes','housing_types']])for(const row of preview.housing[key])db.prepare(`INSERT INTO ${table}(id,code,name,isActive,updatedAt) VALUES(?,?,?,?,?)`).run(row.id,row.code,row.name,row.isActive,row.updatedAt);
        for(const [key,table] of [['conditions','household_conditions'],['providers','aid_providers']])if(preview.housing[key]){db.exec(`DELETE FROM ${table}`);for(const row of preview.housing[key])key==='providers'?db.prepare('INSERT INTO aid_providers(id,code,name,isActive,showInAid,showInMember,updatedAt) VALUES(?,?,?,?,?,?,?)').run(row.id,row.code,row.name,row.isActive,row.showInAid,row.showInMember,row.updatedAt):db.prepare(`INSERT INTO ${table}(id,code,name,isActive,updatedAt) VALUES(?,?,?,?,?)`).run(row.id,row.code,row.name,row.isActive,row.updatedAt);}
        const insert=db.prepare(`INSERT INTO members (${memberColumns.join(',')}) VALUES (${memberColumns.map(()=>'?').join(',')})`);
        for(const member of preview.records) insert.run(...memberColumns.map(key=>key==='household'?JSON.stringify(member.household):member[key]));
        for(const link of links){const restored=db.prepare('SELECT id FROM members WHERE identityKey=?').get(link.identityKey);if(restored)db.prepare('UPDATE users SET memberId=? WHERE id=?').run(restored.id,link.id);}
        db.prepare('UPDATE profile_requests SET memberId=(SELECT id FROM members WHERE members.identityKey=profile_requests.identityKey)').run();
        db.prepare('UPDATE aid_requests SET memberId=(SELECT id FROM members WHERE members.identityKey=aid_requests.identityKey)').run();
        db.prepare('UPDATE household_head_changes SET memberId=(SELECT id FROM members WHERE members.householdKey=household_head_changes.householdKey)').run();
        for(const kind of ['announcements','events']){db.exec(`DELETE FROM ${kind}`);for(const record of preview.community[kind]){const keys=Object.keys(record);db.prepare(`INSERT INTO ${kind} (${keys.join(',')}) VALUES (${keys.map(()=>'?').join(',')})`).run(...keys.map(key=>record[key]));}}
        const insertType=db.prepare(`INSERT INTO aid_types (${aidTypeColumns.join(',')}) VALUES (${aidTypeColumns.map(()=>'?').join(',')})`);
        for(const record of preview.aidTypes) insertType.run(...aidTypeColumns.map(key=>record[key]));
        const insertAid=db.prepare(`INSERT INTO aid_records (${aidColumns.join(',')}) VALUES (${aidColumns.map(()=>'?').join(',')})`);
        for(const record of preview.aid) insertAid.run(...aidColumns.map(key=>record[key]));
        const insertRegistration=db.prepare(`INSERT INTO registrations (${registrationColumns.join(',')}) VALUES (${registrationColumns.map(()=>'?').join(',')})`);
        for(const record of preview.registrations) insertRegistration.run(...registrationColumns.map(key=>key==='data'?JSON.stringify(record.data):record[key]));
        db.prepare('UPDATE member_history SET memberId=(SELECT id FROM members WHERE members.householdKey=member_history.householdKey)').run();
        const restoredMembers=allMembers(),oldByKey=new Map(beforeRestore.map(m=>[m.householdKey,m])),newByKey=new Map(restoredMembers.map(m=>[m.householdKey,m]));
        for(const key of new Set([...oldByKey.keys(),...newByKey.keys()]))recordMemberChange(db,user,'Pulihkan sandaran JSON',oldByKey.get(key)||null,newByKey.get(key)||null,{reason:'Pemulihan sandaran JSON'});
        audit(db,user,'Pulihkan sandaran','sistem','',`${preview.records.length} rekod ahli`);
        db.exec('COMMIT');
      } catch(error) { db.exec('ROLLBACK'); throw error; }
      restorePreviews.clear();
      for(const key of sessions.keys()) if(key!==token) sessions.delete(key);
      return json(res,200,{ok:true,records:preview.records.length,safetyBackup});
    }
    if (path === '/api/members' && req.method === 'POST') {
      const input=await body(req), m = validate(input,{requireIdentity:identityNumberRequired()}), now = new Date().toISOString(), reason=historyReason(input);
      if(duplicateWarning(res,m,input)) return;
      const columns = ['name','phone','birthDate','gender','occupation','address','household','createdAt','updatedAt','address1','address2','district','postcode','state','country',...memberDetailFields];
      const record = {...m,household:JSON.stringify(stampFamilyAudit(m.household,[],auditActor(user),now)),createdAt:now,updatedAt:now};
      const result = withAudit(db,user,'Daftar ahli','ahli',null,()=>{const result=db.prepare(`INSERT INTO members (${columns.join(',')}) VALUES (${columns.map(()=>'?').join(',')})`).run(...columns.map(key=>record[key]));recordMemberChange(db,user,'Daftar ahli',null,db.prepare('SELECT * FROM members WHERE id=?').get(Number(result.lastInsertRowid)),{reason});return result;});
      return json(res,201,{id:Number(result.lastInsertRowid)});
    }
    const match = path.match(/^\/api\/members\/(\d+)$/);
    const statusMatch=path.match(/^\/api\/members\/(\d+)\/status$/);
    if(statusMatch && req.method==='POST') {
      const input=await body(req), row=db.prepare('SELECT * FROM members WHERE id=?').get(Number(statusMatch[1]));
      if(!row) return json(res,404,{error:'Rekod tidak ditemui.'});
      if(input.expectedUpdatedAt!==row.updatedAt) return json(res,409,{error:'Rekod telah berubah. Muat semula direktori dan cuba lagi.'});
      if(typeof input.active!=='boolean' || typeof input.reason!=='string' || input.reason.length>500) return json(res,400,{error:'Maklumat status ahli tidak sah.'});
      const now=new Date().toISOString(), isActive=input.active?1:0;
      if(row.isActive!==isActive) withAudit(db,user,isActive?'Aktifkan ahli':'Nyahaktif ahli','ahli',row.id,()=>{const result=db.prepare('UPDATE members SET isActive=?,deactivatedAt=?,inactivityReason=?,updatedAt=? WHERE id=?').run(isActive,isActive?'':now,isActive?'':input.reason.trim(),now,row.id);recordMemberChange(db,user,isActive?'Aktifkan ahli':'Nyahaktif ahli',row,db.prepare('SELECT * FROM members WHERE id=?').get(row.id),{reason:input.reason.trim()});return result;});
      return json(res,200,{ok:true});
    }
    if(match && req.method==='DELETE') {
      const input=await body(req), row=db.prepare('SELECT * FROM members WHERE id=?').get(Number(match[1]));
      if(!row) return json(res,404,{error:'Rekod tidak ditemui.'});
      if(input.expectedUpdatedAt!==row.updatedAt || input.expectedName!==row.name) return json(res,409,{error:'Rekod telah berubah. Muat semula direktori dan semak semula sebelum memadam.'});
      if(input.confirmation!=='PADAM') return json(res,400,{error:'Sila taip PADAM untuk mengesahkan pemadaman ahli dan keluarga.'});
      if(!verifyPassword(user,input.password)) return json(res,400,{error:'Kata laluan pentadbir tidak tepat.'});
      if(db.prepare('SELECT id FROM aid_records WHERE memberId=? LIMIT 1').get(row.id)) return json(res,409,{error:'Ahli mempunyai rekod bantuan. Gunakan Nyahaktif untuk mengekalkan sejarah bantuan.'});
      if(db.prepare('SELECT id FROM aid_campaign_participants WHERE memberId=? LIMIT 1').get(row.id)) return json(res,409,{error:'Ahli berada dalam senarai agihan bantuan. Gunakan Nyahaktif untuk mengekalkan sejarah agihan.'});
      const safetyBackup=safetySnapshot('sebelum-padam');
      withAudit(db,user,'Padam ahli','ahli',row.id,()=>{const result=db.prepare('DELETE FROM members WHERE id=?').run(row.id);recordMemberChange(db,user,'Padam ahli',row,null);return result;});
      return json(res,200,{ok:true,safetyBackup});
    }
    if (match && req.method === 'PUT') {
      const input=await body(req), previous=db.prepare('SELECT * FROM members WHERE id=?').get(Number(match[1])), m = validate(input,{existingMember:previous,requireIdentity:identityNumberRequired()});
      if(!db.prepare('SELECT id FROM members WHERE id=?').get(Number(match[1]))) return json(res,404,{error:'Rekod tidak ditemui.'});
      if(duplicateWarning(res,m,input,Number(match[1]))) return;
      const columns = ['name','phone','birthDate','gender','occupation','address','household','updatedAt','address1','address2','district','postcode','state','country',...memberDetailFields];
      const savedAt=new Date().toISOString(), record = {...m,household:JSON.stringify(stampFamilyAudit(m.household,JSON.parse(previous?.household||'[]'),auditActor(user),savedAt)),updatedAt:savedAt};
      const reason=historyReason(input);
      const result = withAudit(db,user,'Kemas kini ahli / keluarga','ahli',Number(match[1]),()=>{const result=db.prepare(`UPDATE members SET ${columns.map(key=>`${key}=?`).join(',')} WHERE id=?`).run(...columns.map(key=>record[key]),Number(match[1]));recordMemberChange(db,user,'Kemas kini ahli / keluarga',previous,db.prepare('SELECT * FROM members WHERE id=?').get(previous.id),{reason});return result;});
      return json(res,result.changes ? 200 : 404,result.changes ? {ok:true} : {error:'Rekod tidak ditemui.'});
    }
    return json(res,404,{error:'Halaman tidak ditemui.'});
  } catch (e) { return json(res,400,{error:e.message === 'Format data tidak sah.' || /^(Data|Maklumat|Sila|Tarikh|Jantina|Maksimum|Lengkapkan|Format|Semakan|Kata laluan)/.test(e.message) ? e.message : 'Permintaan gagal. Sila cuba lagi.'}); }
});
server.listen(Number(process.env.PORT || 3000),process.env.HOST || '127.0.0.1',()=>console.log(`myKampung berjalan pada port ${server.address().port}`));

for(const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>{server.close(()=>{db.close();process.exit(0);});server.closeIdleConnections();setTimeout(()=>process.exit(1),15000).unref();});
