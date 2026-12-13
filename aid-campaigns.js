// Agihan bantuan (kempen): pilih penerima daripada profil isi rumah, kelulusan JK dan rekod penerimaan.
import {withAudit} from './accounts.js';
import {memberModules} from './access-settings.js';
import {readAsnafSettings,classifyAsnaf,incomeCents} from './asnaf.js';
import {deathLabels} from './deaths.js';
import {validateAid,distributionTypes,selectionRules,maxRecipientsValue,normalizeSelectionRule} from './aid.js';
import {todayInMalaysia,calculateAge} from './public/age.js';
import {checkProvider} from './housing.js';
import {initializeAidCampaignDocuments,aidCampaignDocumentRoutes,listDocuments} from './aid-campaign-documents.js';

export const campaignStatuses={draft:'Draf',submitted:'Menunggu kelulusan JK',approved:'Diluluskan JK',completed:'Selesai',cancelled:'Tidak aktif'};
const schoolLevels=['Sekolah rendah','Sekolah menengah'];

export function initializeAidCampaigns(db){
 db.exec(`CREATE TABLE IF NOT EXISTS aid_campaigns(id INTEGER PRIMARY KEY,aidTypeId INTEGER NOT NULL REFERENCES aid_types(id),title TEXT NOT NULL,provider TEXT NOT NULL,distributionType TEXT NOT NULL,selectionRule TEXT NOT NULL,maxRecipients INTEGER,zoneCode TEXT NOT NULL DEFAULT '',location TEXT NOT NULL DEFAULT '',startDate TEXT NOT NULL,endDate TEXT NOT NULL,amountCents INTEGER,quantity REAL,unit TEXT NOT NULL DEFAULT '',notes TEXT NOT NULL DEFAULT '',status TEXT NOT NULL CHECK(status IN ('draft','submitted','approved','completed','cancelled')),approvalNote TEXT NOT NULL DEFAULT '',approvedBy TEXT NOT NULL DEFAULT '',approvedAt TEXT NOT NULL DEFAULT '',createdBy TEXT NOT NULL,createdAt TEXT NOT NULL,updatedAt TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS aid_campaign_participants(id INTEGER PRIMARY KEY,campaignId INTEGER NOT NULL REFERENCES aid_campaigns(id) ON DELETE CASCADE,memberId INTEGER NOT NULL REFERENCES members(id) ON DELETE RESTRICT,addedBy TEXT NOT NULL,addedAt TEXT NOT NULL,aidId INTEGER REFERENCES aid_records(id) ON DELETE SET NULL,UNIQUE(campaignId,memberId));
  CREATE INDEX IF NOT EXISTS aid_campaign_participant_member ON aid_campaign_participants(memberId);`);
 // Tarikh masuk bantuan (stok/dana diterima daripada pemberi).
 if(!db.prepare('PRAGMA table_info(aid_campaigns)').all().some(c=>c.name==='arrivalDate'))db.exec("ALTER TABLE aid_campaigns ADD COLUMN arrivalDate TEXT NOT NULL DEFAULT ''");
 db.exec("UPDATE aid_campaigns SET selectionRule='Biasa' WHERE selectionRule='Umum'");
 // Masa majlis agihan (untuk kad jemputan) dan penerima sebenar dalam isi rumah ('' = ketua isi rumah, atau personKey ahli keluarga).
 if(!db.prepare('PRAGMA table_info(aid_campaigns)').all().some(c=>c.name==='eventTime'))db.exec("ALTER TABLE aid_campaigns ADD COLUMN eventTime TEXT NOT NULL DEFAULT ''");
 // Agihan tidak aktif (nyahaktif, contohnya dicipta tersilap): sebab, oleh dan tarikh.
 for(const col of ['inactiveReason','inactiveBy','inactiveAt'])if(!db.prepare('PRAGMA table_info(aid_campaigns)').all().some(c=>c.name===col))db.exec(`ALTER TABLE aid_campaigns ADD COLUMN ${col} TEXT NOT NULL DEFAULT ''`);
 // Tajuk khas pada kad jemputan (kosong = nama agihan).
 if(!db.prepare('PRAGMA table_info(aid_campaigns)').all().some(c=>c.name==='cardTitle'))db.exec("ALTER TABLE aid_campaigns ADD COLUMN cardTitle TEXT NOT NULL DEFAULT ''");
 if(!db.prepare('PRAGMA table_info(aid_campaign_participants)').all().some(c=>c.name==='recipientKey'))db.exec("ALTER TABLE aid_campaign_participants ADD COLUMN recipientKey TEXT NOT NULL DEFAULT ''");
 // Penggantian selepas kelulusan JK: penerima asal ditanda gugur (bukan dipadam) dan penerima ganti merujuk replacesId.
 const participantColumns=new Set(db.prepare('PRAGMA table_info(aid_campaign_participants)').all().map(c=>c.name));
 for(const [col,def] of [['status',"TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','forfeited'))"],['forfeitReason',"TEXT NOT NULL DEFAULT ''"],['forfeitedBy',"TEXT NOT NULL DEFAULT ''"],['forfeitedAt',"TEXT NOT NULL DEFAULT ''"],['replacesId','INTEGER REFERENCES aid_campaign_participants(id) ON DELETE SET NULL']])if(!participantColumns.has(col))db.exec(`ALTER TABLE aid_campaign_participants ADD COLUMN ${col} ${def}`);
 initializeAidCampaignDocuments(db);
}

const text=(value,max=200)=>{if(value==null)value='';if(typeof value!=='string'||value.length>max)throw Error('Maklumat agihan tidak sah atau terlalu panjang.');return value.trim();};
const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
function cents(value){
 if(value===''||value==null)return null;const amount=String(value).trim();
 if(!/^\d{1,8}(\.\d{1,2})?$/.test(amount))throw Error('Maklumat nilai RM setiap penerima mesti dengan maksimum dua tempat perpuluhan.');
 const [whole,fraction='']=amount.split('.'),result=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 if(result<=0)throw Error('Maklumat nilai RM setiap penerima mesti lebih daripada sifar.');return result;
}

export function validateCampaign(input,type,previous=null){
 if(!type)throw Error('Sila pilih jenis bantuan yang sah.');
 const title=text(input.title||type.title),provider=text(input.provider||type.provider),distributionType=text(input.distributionType??type.distributionType,50),selectionRule=normalizeSelectionRule(text(input.selectionRule||type.selectionRule||'',20));
 if(!title||!provider)throw Error('Sila lengkapkan nama agihan dan pemberi / agensi.');
 if(distributionType&&!distributionTypes.includes(distributionType))throw Error('Sila pilih jenis agihan yang sah.');
 if(!selectionRules.includes(selectionRule))throw Error('Sila pilih syarat pemilihan Ketat, Sederhana atau Biasa.');
 const startDate=text(input.startDate,10),endDate=text(input.endDate,10);
 if(!validDate(startDate)||!validDate(endDate)||endDate<startDate)throw Error('Sila isi tarikh agihan dan tarikh akhir tuntutan yang sah (tarikh akhir tidak lebih awal daripada tarikh agihan).');
 const arrivalDate=text(input.arrivalDate,10);if(arrivalDate&&!validDate(arrivalDate))throw Error('Sila isi tarikh masuk bantuan yang sah atau kosongkan.');
 const amountCents=cents(input.amount);let quantity=null,unit=text(input.unit,50);
 if(input.quantity!==''&&input.quantity!=null){if(!/^\d+(\.\d{1,3})?$/.test(String(input.quantity))||Number(input.quantity)<=0||Number(input.quantity)>1000000)throw Error('Maklumat kuantiti setiap penerima mesti lebih daripada sifar.');quantity=Number(input.quantity);if(!unit)throw Error('Sila isi unit bantuan, contohnya pek atau bakul.');}else unit='';
 if(amountCents===null&&quantity===null)throw Error('Sila isi nilai RM atau kuantiti yang diterima setiap penerima.');
 return {aidTypeId:type.id,title,provider,distributionType,selectionRule,maxRecipients:maxRecipientsValue(input.maxRecipients===undefined?type.maxRecipients:input.maxRecipients),zoneCode:text(input.zoneCode,30),location:text(input.location,300),eventTime:text(input.eventTime,50),cardTitle:text(input.cardTitle,200),arrivalDate,startDate,endDate,amountCents,quantity,unit,notes:text(input.notes,2000)};
}

// Kelayakan mengikut syarat pemilihan (status Asnaf penilaian jawatankuasa) dan zon agihan; senarai kosong bermaksud layak.
// Ketat: Asnaf disahkan sahaja · Sederhana: disahkan atau dalam siasatan · Biasa: semua isi rumah aktif.
export function eligibilityReasons(campaign,member){
 const reasons=[],status=member.asnafStatus||'';
 if(member.isActive!==1)reasons.push('Isi rumah tidak aktif');
 if(campaign.zoneCode&&member.zoneCode!==campaign.zoneCode)reasons.push('Di luar zon agihan');
 if(campaign.selectionRule==='Ketat'&&status!=='Disahkan')reasons.push(status==='Siasat'?'Asnaf masih dalam siasatan (syarat Ketat memerlukan Asnaf disahkan)':'Asnaf belum disahkan (syarat Ketat)');
 if(campaign.selectionRule==='Sederhana'&&!['Disahkan','Siasat'].includes(status))reasons.push(status==='Bukan asnaf'?'Bukan asnaf (syarat Sederhana)':'Status Asnaf belum dinilai (syarat Sederhana)');
 return reasons;
}

function householdProfile(member,{thresholdCents,zones,aidStats,conditions}){
 const asnaf=classifyAsnaf(member,thresholdCents),alive=[member,...member.household].filter(p=>!p.deathDate);
 let knownIncome=0;for(const p of [member,...member.household.filter(p=>p.livesWithMember==='Ya')].filter(p=>!p.deathDate)){const c=incomeCents(p.monthlyIncome);if(c!==null)knownIncome+=c;}
 const stats=aidStats.get(member.id);
 return {memberId:member.id,name:member.name,isActive:member.isActive,zoneCode:member.zoneCode||'',zoneName:zones.get(member.zoneCode)||'',identificationNumber:member.identificationNumber||'',phone:member.phone,age:calculateAge(member.birthDate),occupation:member.occupation||member.employmentStatus||'',
  householdIncome:(asnaf.totalIncomeCents??knownIncome)/100,incomeComplete:asnaf.totalIncomeCents!==null,perCapita:asnaf.averageIncome,residentCount:asnaf.residentCount,
  childrenCount:member.household.filter(p=>!p.deathDate&&p.relationship==='Anak').length,
  schoolChildren:member.household.filter(p=>!p.deathDate&&p.employmentStatus==='Pelajar'&&schoolLevels.includes(p.educationLevel)).length,
  disabilityCount:alive.filter(p=>p.disabilityStatus==='Ya').length,
  // incomeGuide ialah kiraan had per kapita (panduan sahaja); asnafStatus ialah keputusan jawatankuasa.
  incomeGuide:asnaf.state,asnafStatus:member.asnafStatus||'',asnafCategories:member.asnafCategories||'',
  conditions:(member.householdConditions||'').split(',').filter(Boolean).map(code=>({code,name:conditions.get(code)||code})),conditionsNote:member.householdConditionsNote||'',formReceivedDate:member.formReceivedDate||'',
  externalAid:member.externalAid||'',externalAidMonthly:member.externalAidMonthly||'',externalAidAmounts:member.externalAidAmounts||'',aidCount:stats?.n||0,lastAidDate:stats?.last||''};
}
function context(db){
 return {thresholdCents:readAsnafSettings(db).thresholdCents,zones:new Map(db.prepare('SELECT code,name FROM community_zones').all().map(z=>[z.code,z.name])),conditions:new Map(db.prepare('SELECT code,name FROM household_conditions').all().map(c=>[c.code,c.name])),aidStats:new Map(db.prepare('SELECT memberId,count(*) n,max(receivedDate) last FROM aid_records GROUP BY memberId').all().map(r=>[r.memberId,r]))};
}
const memberRow=(db,id)=>{const raw=db.prepare('SELECT * FROM members WHERE id=?').get(id);return raw?deathLabels(db,{...raw,household:JSON.parse(raw.household)}):null;};
const sortRows=(a,b)=>(a.zoneCode===''?1:0)-(b.zoneCode===''?1:0)||a.zoneCode.localeCompare(b.zoneCode)||a.name.localeCompare(b.name,'ms');

// Penerima sebenar: ketua isi rumah atau ahli keluarga yang masih hidup (dikenal pasti melalui personKey).
function recipientFor(member,key){
 const person=key?member.household.find(p=>p.personKey===key&&!p.deathDate):null;
 return person?{recipientKey:key,recipientKind:'keluarga',recipientName:person.name,recipientBirthDate:person.birthDate||'',recipientRelationship:person.relationship||'',recipientIdentificationNumber:person.identificationNumber||'',recipientPhone:person.phone||member.phone||''}
  :{recipientKey:'',recipientKind:'ahli',recipientName:member.name,recipientBirthDate:member.birthDate||'',recipientRelationship:'Ketua isi rumah',recipientIdentificationNumber:member.identificationNumber||'',recipientPhone:member.phone||''};
}
const recipientChoices=member=>[{personKey:'',name:member.name,relationship:'Ketua isi rumah'},...member.household.filter(p=>!p.deathDate&&p.personKey).map(p=>({personKey:p.personKey,name:p.name,relationship:p.relationship||''}))];
function campaignSummary(db,row){
 const counts=db.prepare("SELECT count(*) total,count(aidId) received FROM aid_campaign_participants WHERE campaignId=? AND status='active'").get(row.id),forfeited=db.prepare("SELECT count(*) n FROM aid_campaign_participants WHERE campaignId=? AND status='forfeited'").get(row.id).n,type=db.prepare('SELECT title,category,isActive FROM aid_types WHERE id=?').get(row.aidTypeId);
 return {...row,locked:row.status==='completed',statusLabel:campaignStatuses[row.status],typeTitle:type?.title||'',category:type?.category||'',participantCount:counts.total,receivedCount:counts.received,forfeitedCount:forfeited};
}

export async function aidCampaignRoutes({req,res,path,user,db,json,body}){
 if(!/^\/api\/aid-campaigns(\/|$)/.test(path))return false;
 if(user.role!=='admin'&&!(user.role==='petugas'&&memberModules(db,user).members)){json(res,403,{error:'Agihan memerlukan akses modul Bantuan serta Ahli & keluarga.'});return true;}
 const admin=user.role==='admin',now=()=>new Date().toISOString();
 const load=id=>db.prepare('SELECT * FROM aid_campaigns WHERE id=?').get(id);
 if(path==='/api/aid-campaigns'&&req.method==='GET'){
  const memberId=Number(new URL(req.url,'http://localhost').searchParams.get('memberId'))||null;
  json(res,200,db.prepare('SELECT * FROM aid_campaigns ORDER BY CASE status WHEN \'draft\' THEN 0 WHEN \'submitted\' THEN 1 WHEN \'approved\' THEN 2 ELSE 3 END,startDate DESC,id DESC').all().map(row=>{const summary=campaignSummary(db,row);if(memberId){const p=db.prepare('SELECT aidId,status FROM aid_campaign_participants WHERE campaignId=? AND memberId=?').get(row.id,memberId);summary.memberStatus={included:Boolean(p),received:Boolean(p?.aidId),forfeited:p?.status==='forfeited'};}return summary;}));return true;
 }
 if(path==='/api/aid-campaigns'&&req.method==='POST'){
  const input=await body(req),type=db.prepare('SELECT * FROM aid_types WHERE id=?').get(Number.isSafeInteger(input.aidTypeId)?input.aidTypeId:-1);
  if(type&&!type.isActive)throw Error('Sila pilih jenis bantuan yang aktif.');
  const record=validateCampaign(input,type);checkZone(db,record.zoneCode,null);checkProvider(db,record.provider,[type.provider]);const time=now();
  const result=withAudit(db,user,'Cipta agihan bantuan','agihan',null,()=>db.prepare('INSERT INTO aid_campaigns(aidTypeId,title,provider,distributionType,selectionRule,maxRecipients,zoneCode,location,eventTime,cardTitle,arrivalDate,startDate,endDate,amountCents,quantity,unit,notes,status,createdBy,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(record.aidTypeId,record.title,record.provider,record.distributionType,record.selectionRule,record.maxRecipients,record.zoneCode,record.location,record.eventTime,record.cardTitle,record.arrivalDate,record.startDate,record.endDate,record.amountCents,record.quantity,record.unit,record.notes,'draft',user.username,time,time),record.title);
  json(res,201,{id:Number(result.lastInsertRowid)});return true;
 }
 const match=path.match(/^\/api\/aid-campaigns\/(\d+)(?:\/(candidates|participants|status|receive)(?:\/(\d+)\/(remove|recipient|replace))?)?$/),docMatch=path.match(/^\/api\/aid-campaigns\/(\d+)\/(documents(?:\/\d+(?:\/remove)?)?)$/);
 if(docMatch){const target=load(Number(docMatch[1]));if(!target){json(res,404,{error:'Agihan tidak ditemui.'});return true;}if(await aidCampaignDocumentRoutes({req,res,user,db,json,body,campaign:target,rest:docMatch[2]}))return true;}
 if(!match){json(res,404,{error:'Halaman tidak ditemui.'});return true;}
 const campaign=load(Number(match[1]));if(!campaign){json(res,404,{error:'Agihan tidak ditemui.'});return true;}
 const action=match[2];
 if(!action&&req.method==='GET'){
  const ctx=context(db),raw=db.prepare('SELECT * FROM aid_campaign_participants WHERE campaignId=? ORDER BY id').all(campaign.id);
  const rows=raw.map(p=>{const member=memberRow(db,p.memberId),profile=householdProfile(member,ctx);return {...profile,...recipientFor(member,p.recipientKey),recipientChoices:recipientChoices(member),reasons:eligibilityReasons(campaign,member),participantId:p.id,status:p.status,forfeitReason:p.forfeitReason,forfeitedBy:p.forfeitedBy,forfeitedAt:p.forfeitedAt,replacesId:p.replacesId,addedBy:p.addedBy,addedAt:p.addedAt,aidId:p.aidId};});
  // Penerima ganti mengambil kedudukan (No. Bilangan) penerima asal supaya kad yang telah dicetak kekal sepadan.
  const byId=new Map(rows.map(r=>[r.participantId,r])),root=r=>{const seen=new Set();while(r.replacesId&&byId.has(r.replacesId)&&!seen.has(r.participantId)){seen.add(r.participantId);r=byId.get(r.replacesId);}return r;};
  for(const r of rows){const replaced=r.replacesId&&byId.get(r.replacesId);if(replaced){r.replacesName=replaced.recipientName;r.replacesMemberId=replaced.memberId;replaced.replacedByName=r.recipientName;replaced.replacedByMemberId=r.memberId;}}
  const participants=rows.filter(r=>r.status==='active').map(r=>({r,key:root(r)})).sort((a,b)=>sortRows(a.key,b.key)||a.key.participantId-b.key.participantId).map(x=>{x.r.slotZoneCode=x.key.zoneCode;x.r.slotZoneName=x.key.zoneName;return x.r;});participants.forEach((r,i)=>r.number=i+1);
  const forfeited=rows.filter(r=>r.status==='forfeited').sort((a,b)=>a.forfeitedAt.localeCompare(b.forfeitedAt));
  json(res,200,{campaign:campaignSummary(db,campaign),participants,forfeited,documents:listDocuments(db,campaign.id),thresholdCents:ctx.thresholdCents});return true;
 }
 if(!action&&req.method==='PUT'){
  const input=await body(req);if(input.expectedUpdatedAt!==campaign.updatedAt){json(res,409,{error:'Agihan telah berubah. Muat semula dan semak semula.'});return true;}
  if(campaign.status!=='draft'){json(res,409,{error:'Hanya agihan berstatus Draf boleh dikemas kini.'});return true;}
  const type=db.prepare('SELECT * FROM aid_types WHERE id=?').get(Number.isSafeInteger(input.aidTypeId)?input.aidTypeId:-1);
  if(type&&!type.isActive&&type.id!==campaign.aidTypeId)throw Error('Sila pilih jenis bantuan yang aktif.');
  const record=validateCampaign(input,type,campaign);checkZone(db,record.zoneCode,campaign.zoneCode);checkProvider(db,record.provider,[type?.provider,campaign.provider]);
  const count=db.prepare("SELECT count(*) n FROM aid_campaign_participants WHERE campaignId=? AND status='active'").get(campaign.id).n;
  if(record.maxRecipients!==null&&record.maxRecipients<count)throw Error(`Sila buang penerima dahulu: ${count} penerima sudah dipilih melebihi had ${record.maxRecipients}.`);
  withAudit(db,user,'Kemas kini agihan bantuan','agihan',campaign.id,()=>db.prepare('UPDATE aid_campaigns SET aidTypeId=?,title=?,provider=?,distributionType=?,selectionRule=?,maxRecipients=?,zoneCode=?,location=?,eventTime=?,cardTitle=?,arrivalDate=?,startDate=?,endDate=?,amountCents=?,quantity=?,unit=?,notes=?,updatedAt=? WHERE id=?').run(record.aidTypeId,record.title,record.provider,record.distributionType,record.selectionRule,record.maxRecipients,record.zoneCode,record.location,record.eventTime,record.cardTitle,record.arrivalDate,record.startDate,record.endDate,record.amountCents,record.quantity,record.unit,record.notes,new Date(Math.max(Date.now(),Date.parse(campaign.updatedAt)+1)).toISOString(),campaign.id),record.title);
  json(res,200,{ok:true});return true;
 }
 if(action==='candidates'&&req.method==='GET'){
  const ctx=context(db),included=new Set(db.prepare('SELECT memberId FROM aid_campaign_participants WHERE campaignId=?').all(campaign.id).map(r=>r.memberId));
  const rows=db.prepare('SELECT * FROM members WHERE isActive=1').all().map(raw=>{const member=deathLabels(db,{...raw,household:JSON.parse(raw.household)});if(member.deathDate)return null;const profile=householdProfile(member,ctx);return {...profile,reasons:eligibilityReasons(campaign,member),included:included.has(member.id),recipientChoices:recipientChoices(member)};}).filter(Boolean).sort(sortRows);
  json(res,200,{rows,thresholdCents:ctx.thresholdCents});return true;
 }
 if(action==='participants'&&!match[3]&&req.method==='POST'){
  const input=await body(req);if(campaign.status!=='draft'){json(res,409,{error:'Penerima hanya boleh ditambah semasa agihan berstatus Draf.'});return true;}
  const member=memberRow(db,Number.isSafeInteger(input.memberId)?input.memberId:-1);if(!member)throw Error('Sila pilih isi rumah yang sah.');
  if(member.deathDate)throw Error('Sila pilih isi rumah lain: ketua isi rumah ini telah direkodkan meninggal dunia.');
  const reasons=eligibilityReasons(campaign,member);
  if(reasons.length)throw Error('Sila semak kelayakan: '+reasons.join('; ')+'.');
  if(db.prepare('SELECT id FROM aid_campaign_participants WHERE campaignId=? AND memberId=?').get(campaign.id,member.id)){json(res,409,{error:'Isi rumah ini sudah berada dalam senarai agihan.'});return true;}
  const result=withAudit(db,user,'Tambah penerima agihan','agihan',campaign.id,()=>{
   const count=db.prepare("SELECT count(*) n FROM aid_campaign_participants WHERE campaignId=? AND status='active'").get(campaign.id).n;
   if(campaign.maxRecipients!==null&&count>=campaign.maxRecipients)throw Error(`Sila buang penerima lain dahulu: had ${campaign.maxRecipients} penerima telah dicapai.`);
   return db.prepare('INSERT INTO aid_campaign_participants(campaignId,memberId,addedBy,addedAt) VALUES(?,?,?,?)').run(campaign.id,member.id,user.username,now());
  },`${member.name} (#${member.id})`);
  json(res,201,{ok:true});return true;
 }
 if(action==='participants'&&match[4]==='recipient'&&req.method==='POST'){
  const input=await body(req);if(!['draft','submitted','approved'].includes(campaign.status)){json(res,409,{error:'Agihan telah dikunci. Penerima tidak boleh ditukar.'});return true;}
  const participant=db.prepare('SELECT * FROM aid_campaign_participants WHERE campaignId=? AND memberId=?').get(campaign.id,Number(match[3]));if(!participant){json(res,404,{error:'Penerima tidak ditemui dalam agihan ini.'});return true;}
  if(participant.aidId){json(res,409,{error:'Penerimaan telah direkodkan; penerima tidak boleh ditukar.'});return true;}
  if(participant.status!=='active'){json(res,409,{error:'Penerima ini telah gugur dan diganti.'});return true;}
  const member=memberRow(db,participant.memberId),key=typeof input.personKey==='string'?input.personKey:'';
  if(key&&!member.household.some(p=>p.personKey===key&&!p.deathDate))throw Error('Sila pilih ketua isi rumah atau ahli keluarga yang masih dalam isi rumah ini.');
  const chosen=recipientFor(member,key);
  withAudit(db,user,'Tukar penerima agihan','agihan',campaign.id,()=>db.prepare('UPDATE aid_campaign_participants SET recipientKey=? WHERE id=?').run(key,participant.id),`${member.name} (#${member.id}) → ${chosen.recipientName}`);
  json(res,200,{ok:true});return true;
 }
 // Ganti penerima selepas kelulusan JK (pentadbir sahaja): asal ditanda gugur dengan sebab, ganti mesti layak mengikut syarat agihan.
 if(action==='participants'&&match[4]==='replace'&&req.method==='POST'){
  if(!admin){json(res,403,{error:'Penggantian penerima terhad kepada pentadbir.'});return true;}
  const input=await body(req);if(campaign.status!=='approved'){json(res,409,{error:'Penerima hanya boleh diganti selepas agihan diluluskan JK dan sebelum ditanda Selesai.'});return true;}
  const original=db.prepare('SELECT * FROM aid_campaign_participants WHERE campaignId=? AND memberId=?').get(campaign.id,Number(match[3]));if(!original){json(res,404,{error:'Penerima tidak ditemui dalam agihan ini.'});return true;}
  if(original.status!=='active'){json(res,409,{error:'Penerima ini telah gugur dan diganti.'});return true;}
  if(original.aidId){json(res,409,{error:'Penerimaan telah direkodkan; penerima tidak boleh diganti.'});return true;}
  const reason=text(input.reason,300);if(!reason)throw Error('Sila isi sebab penggantian, contohnya tidak hadir hingga tarikh akhir tuntutan.');
  const member=memberRow(db,Number.isSafeInteger(input.memberId)?input.memberId:-1);if(!member)throw Error('Sila pilih isi rumah ganti yang sah.');
  if(member.deathDate)throw Error('Sila pilih isi rumah lain: ketua isi rumah ini telah direkodkan meninggal dunia.');
  const reasons=eligibilityReasons(campaign,member);if(reasons.length)throw Error('Sila semak kelayakan: '+reasons.join('; ')+'.');
  if(db.prepare('SELECT id FROM aid_campaign_participants WHERE campaignId=? AND memberId=?').get(campaign.id,member.id)){json(res,409,{error:'Isi rumah ini sudah berada dalam senarai agihan (termasuk penerima yang gugur).'});return true;}
  const key=typeof input.personKey==='string'?input.personKey:'';
  if(key&&!member.household.some(p=>p.personKey===key&&!p.deathDate))throw Error('Sila pilih ketua isi rumah atau ahli keluarga yang masih dalam isi rumah ini.');
  const originalMember=memberRow(db,original.memberId),from=recipientFor(originalMember,original.recipientKey).recipientName,to=recipientFor(member,key).recipientName;
  withAudit(db,user,'Ganti penerima agihan','agihan',campaign.id,()=>{const time=now();db.prepare("UPDATE aid_campaign_participants SET status='forfeited',forfeitReason=?,forfeitedBy=?,forfeitedAt=? WHERE id=?").run(reason,user.username,time,original.id);db.prepare('INSERT INTO aid_campaign_participants(campaignId,memberId,addedBy,addedAt,recipientKey,replacesId) VALUES(?,?,?,?,?,?)').run(campaign.id,member.id,user.username,time,key,original.id);},`${from} (#${original.memberId}) → ${to} (#${member.id}): ${reason}`);
  json(res,200,{ok:true});return true;
 }
 if(action==='participants'&&match[4]==='remove'&&req.method==='POST'){
  if(campaign.status!=='draft'){json(res,409,{error:'Penerima hanya boleh dibuang semasa agihan berstatus Draf.'});return true;}
  const memberId=Number(match[3]),result=withAudit(db,user,'Buang penerima agihan','agihan',campaign.id,()=>db.prepare('DELETE FROM aid_campaign_participants WHERE campaignId=? AND memberId=? AND aidId IS NULL').run(campaign.id,memberId),`Isi rumah #${memberId}`);
  json(res,result.changes?200:404,result.changes?{ok:true}:{error:'Penerima tidak ditemui dalam agihan ini.'});return true;
 }
 if(action==='status'&&req.method==='POST'){
  const input=await body(req),kind=input.action;if(input.expectedUpdatedAt!==campaign.updatedAt){json(res,409,{error:'Agihan telah berubah. Muat semula dan semak semula.'});return true;}
  const rules={submit:{from:['draft'],to:'submitted',admin:false,label:'Hantar agihan untuk kelulusan JK'},approve:{from:['submitted'],to:'approved',admin:true,label:'Luluskan agihan (JK)'},return:{from:['submitted','approved'],to:'draft',admin:true,label:'Kembalikan agihan kepada Draf'},complete:{from:['approved'],to:'completed',admin:true,label:'Tandakan agihan selesai'},cancel:{from:['draft','submitted','approved'],to:'cancelled',admin:true,label:'Nyahaktif agihan'},reactivate:{from:['cancelled'],to:'draft',admin:true,label:'Aktifkan semula agihan'}};
  const rule=rules[kind];if(!rule)throw Error('Sila pilih tindakan agihan yang sah.');
  if(rule.admin&&!admin){json(res,403,{error:'Tindakan ini terhad kepada pentadbir.'});return true;}
  if(!rule.from.includes(campaign.status)){json(res,409,{error:`Tindakan tidak dibenarkan semasa agihan berstatus ${campaignStatuses[campaign.status]}.`});return true;}
  const counts=db.prepare("SELECT count(*) total,count(aidId) received FROM aid_campaign_participants WHERE campaignId=? AND status='active'").get(campaign.id);
  if(kind==='submit'&&!counts.total)throw Error('Sila tambah sekurang-kurangnya seorang penerima sebelum menghantar untuk kelulusan.');
  if(['return','cancel'].includes(kind)&&counts.received)throw Error('Sila tandakan agihan Selesai: penerimaan bantuan telah direkodkan untuk sebahagian penerima.');
  const note=text(input.note,500);if(kind==='approve'&&!note)throw Error('Sila isi catatan kelulusan JK, contohnya tarikh mesyuarat.');
  if(kind==='cancel'&&!note)throw Error('Sila isi sebab nyahaktif, contohnya agihan dicipta tersilap.');
  const time=new Date(Math.max(Date.now(),Date.parse(campaign.updatedAt)+1)).toISOString(),approver=db.prepare('SELECT fullName,username FROM users WHERE id=?').get(user.id);
  withAudit(db,user,rule.label,'agihan',campaign.id,()=>kind==='approve'?db.prepare('UPDATE aid_campaigns SET status=?,approvalNote=?,approvedBy=?,approvedAt=?,updatedAt=? WHERE id=?').run(rule.to,note,approver?.fullName||approver?.username||user.username,time,time,campaign.id):kind==='return'?db.prepare("UPDATE aid_campaigns SET status=?,approvalNote='',approvedBy='',approvedAt='',updatedAt=? WHERE id=?").run(rule.to,time,campaign.id):kind==='cancel'?db.prepare('UPDATE aid_campaigns SET status=?,inactiveReason=?,inactiveBy=?,inactiveAt=?,updatedAt=? WHERE id=?').run(rule.to,note,approver?.fullName||approver?.username||user.username,time,time,campaign.id):kind==='reactivate'?db.prepare("UPDATE aid_campaigns SET status=?,approvalNote='',approvedBy='',approvedAt='',inactiveReason='',inactiveBy='',inactiveAt='',updatedAt=? WHERE id=?").run(rule.to,time,campaign.id):db.prepare('UPDATE aid_campaigns SET status=?,updatedAt=? WHERE id=?').run(rule.to,time,campaign.id),note);
  json(res,200,{ok:true});return true;
 }
 if(action==='receive'&&req.method==='POST'){
  const input=await body(req);if(campaign.status!=='approved'){json(res,409,{error:'Penerimaan hanya boleh direkodkan selepas agihan diluluskan JK.'});return true;}
  if(!Array.isArray(input.memberIds)||!input.memberIds.length||input.memberIds.length>20000||input.memberIds.some(id=>!Number.isSafeInteger(id)))throw Error('Sila pilih penerima yang telah menerima bantuan.');
  const receivedDate=text(input.receivedDate,10);if(!validDate(receivedDate)||receivedDate>todayInMalaysia())throw Error('Tarikh bantuan diterima tidak sah atau berada pada masa hadapan.');
  const type=db.prepare('SELECT * FROM aid_types WHERE id=?').get(campaign.aidTypeId),pending=[];
  for(const memberId of new Set(input.memberIds)){
   const participant=db.prepare('SELECT * FROM aid_campaign_participants WHERE campaignId=? AND memberId=?').get(campaign.id,memberId);
   if(!participant)throw Error('Maklumat penerima tiada dalam senarai agihan ini.');if(participant.aidId)continue;
   if(participant.status!=='active')throw Error('Penerima yang telah gugur dan diganti tidak boleh direkodkan menerima bantuan.');
   const member=memberRow(db,memberId);if(member.isActive!==1)throw Error(`Sila semak ${member.name}: isi rumah tidak aktif lagi.`);
   const chosen=recipientFor(member,participant.recipientKey);
   pending.push({participant,record:validateAid({memberId,recipientKind:participant.recipientKey&&chosen.recipientKind==='keluarga'?'keluarga':'isi_rumah',recipientName:chosen.recipientName,recipientBirthDate:chosen.recipientBirthDate,title:type.title,category:type.category,provider:campaign.provider,receivedDate,amount:campaign.amountCents===null?'':(campaign.amountCents/100).toFixed(2),quantity:campaign.quantity??'',unit:campaign.unit,notes:`Agihan #${campaign.id}: ${campaign.title}`,aidTypeId:type.id},member,null)});
  }
  withAudit(db,user,'Rekod penerimaan agihan','agihan',campaign.id,()=>{const time=now();for(const {participant,record} of pending){const result=db.prepare('INSERT INTO aid_records(memberId,recipientKind,recipientName,recipientBirthDate,title,category,provider,receivedDate,amountCents,quantity,unit,notes,aidTypeId,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(record.memberId,record.recipientKind,record.recipientName,record.recipientBirthDate,record.title,record.category,record.provider,record.receivedDate,record.amountCents,record.quantity,record.unit,record.notes,record.aidTypeId,time,time);db.prepare('UPDATE aid_campaign_participants SET aidId=? WHERE id=?').run(Number(result.lastInsertRowid),participant.id);}},`${pending.length} penerima · ${receivedDate}`);
  json(res,200,{ok:true,recorded:pending.length});return true;
 }
 json(res,405,{error:'Kaedah tidak disokong.'});return true;
}
function checkZone(db,code,previous){
 if(!code)return;const zone=db.prepare('SELECT isActive FROM community_zones WHERE code=?').get(code);
 if(!zone)throw Error('Sila pilih zon yang terdapat dalam katalog.');if(zone.isActive!==1&&code!==previous)throw Error(`Sila pilih zon yang aktif: ${code} tidak aktif lagi.`);
}
