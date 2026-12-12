import {familyResidenceFields} from './public/family-residence.js';
import {residentFields,housingFields,welfareFields} from './public/resident-fields.js';
import {withAudit} from './accounts.js';
export function initializeHousing(db){
 db.exec('BEGIN IMMEDIATE');try{
  const existing=new Set(db.prepare('PRAGMA table_info(members)').all().map(c=>c.name));for(const col of ['householdKey',...residentFields,...housingFields,...welfareFields])if(!existing.has(col))db.exec(`ALTER TABLE members ADD COLUMN ${col} TEXT NOT NULL DEFAULT ''`);
  db.exec(`CREATE TABLE IF NOT EXISTS community_zones(id INTEGER PRIMARY KEY,code TEXT NOT NULL UNIQUE,name TEXT NOT NULL,isActive INTEGER NOT NULL CHECK(isActive IN(0,1)),updatedAt TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS housing_types(id INTEGER PRIMARY KEY,code TEXT NOT NULL UNIQUE,name TEXT NOT NULL,isActive INTEGER NOT NULL CHECK(isActive IN(0,1)),updatedAt TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS households(id INTEGER PRIMARY KEY,headMemberId INTEGER NOT NULL UNIQUE REFERENCES members(id) ON DELETE CASCADE,zoneId INTEGER REFERENCES community_zones(id),housingTypeId INTEGER REFERENCES housing_types(id),houseReference TEXT NOT NULL,latitude TEXT NOT NULL,longitude TEXT NOT NULL,address1 TEXT NOT NULL,address2 TEXT NOT NULL,district TEXT NOT NULL,postcode TEXT NOT NULL,state TEXT NOT NULL,country TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS family_members(id INTEGER PRIMARY KEY AUTOINCREMENT,householdId INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,position INTEGER NOT NULL,name TEXT NOT NULL,relationship TEXT NOT NULL,birthDate TEXT NOT NULL,employmentStatus TEXT NOT NULL,educationLevel TEXT NOT NULL,studyLevel TEXT NOT NULL,${residentFields.map(k=>`${k} TEXT NOT NULL DEFAULT ''`).join(',')},UNIQUE(householdId,position));`);
  const houseExisting=new Set(db.prepare('PRAGMA table_info(households)').all().map(c=>c.name));if(!houseExisting.has('householdKey'))db.exec("ALTER TABLE households ADD COLUMN householdKey TEXT NOT NULL DEFAULT ''");
  const familyExisting=new Set(db.prepare('PRAGMA table_info(family_members)').all().map(c=>c.name));for(const column of ['personKey',...familyResidenceFields])if(!familyExisting.has(column))db.exec(`ALTER TABLE family_members ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
  const houseCols=['houseReference','latitude','longitude','address1','address2','district','postcode','state','country'];
  const familyCols=['name','relationship','birthDate','employmentStatus','educationLevel','studyLevel','personKey',...residentFields,...familyResidenceFields];
  const sync=`UPDATE members SET householdKey=CASE WHEN householdKey='' THEN lower(hex(randomblob(16))) ELSE householdKey END,
   household=CASE WHEN EXISTS(SELECT 1 FROM json_each(household) WHERE coalesce(json_extract(value,'$.personKey'),'')='') THEN (SELECT coalesce(json_group_array(json_set(value,'$.personKey',CASE WHEN coalesce(json_extract(value,'$.personKey'),'')='' THEN lower(hex(randomblob(16))) ELSE json_extract(value,'$.personKey') END)),'[]') FROM json_each(household)) ELSE household END
   WHERE id=NEW.id AND (householdKey='' OR EXISTS(SELECT 1 FROM json_each(household) WHERE coalesce(json_extract(value,'$.personKey'),'')=''));
   INSERT INTO households(headMemberId,householdKey,zoneId,housingTypeId,${houseCols.join(',')}) VALUES(NEW.id,(SELECT householdKey FROM members WHERE id=NEW.id),(SELECT id FROM community_zones WHERE code=NEW.zoneCode),(SELECT id FROM housing_types WHERE code=NEW.housingTypeCode),${houseCols.map(k=>'NEW.'+k).join(',')}) ON CONFLICT(headMemberId) DO UPDATE SET householdKey=excluded.householdKey,zoneId=excluded.zoneId,housingTypeId=excluded.housingTypeId,${houseCols.map(k=>`${k}=excluded.${k}`).join(',')};
   DELETE FROM family_members WHERE householdId=(SELECT id FROM households WHERE headMemberId=NEW.id) AND NOT EXISTS(SELECT 1 FROM json_each((SELECT household FROM members WHERE id=NEW.id)) j WHERE CAST(j.key AS INTEGER)=family_members.position AND ${familyCols.map(k=>`coalesce(json_extract(j.value,'$.${k}'),'')=family_members.${k}`).join(' AND ')});
   INSERT INTO family_members(householdId,position,${familyCols.join(',')}) SELECT (SELECT id FROM households WHERE headMemberId=NEW.id),CAST(j.key AS INTEGER),${familyCols.map(k=>`coalesce(json_extract(j.value,'$.${k}'),'')`).join(',')} FROM json_each((SELECT household FROM members WHERE id=NEW.id)) j WHERE NOT EXISTS(SELECT 1 FROM family_members f WHERE f.householdId=(SELECT id FROM households WHERE headMemberId=NEW.id) AND f.position=CAST(j.key AS INTEGER));`;
  for(const [name,event] of [['resident_insert','INSERT'],['resident_update','UPDATE OF household,householdKey,zoneCode,housingTypeCode,houseReference,latitude,longitude,address1,address2,district,postcode,state,country']])db.exec(`DROP TRIGGER IF EXISTS ${name};CREATE TRIGGER ${name} AFTER ${event} ON members BEGIN ${sync} END;`);
  db.exec("UPDATE members SET household=household;CREATE UNIQUE INDEX IF NOT EXISTS household_identity ON members(householdKey) WHERE householdKey!='';CREATE UNIQUE INDEX IF NOT EXISTS family_person_identity ON family_members(personKey) WHERE personKey!='';");db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
 initializeConditions(db);
 initializeProviders(db);
}
// Katalog keadaan isi rumah (contoh: IT ibu tunggal, SU susah); dimulakan dengan kod yang digunakan komuniti.
export const defaultConditions=[['IT','Ibu tunggal'],['BT','Bapa tunggal'],['SU','Susah'],['OKU','OKU'],['SA','Sakit'],['SATUA','Sakit tua'],['POSKRO','Penjaga sakit kronik']];
// Entri tambahan (selepas pelancaran): dimasukkan sekali jika kod dan nama belum wujud; pentadbir boleh menyahaktifkannya.
const addedConditions=[['TERLANTAR','Sakit terlantar']];
const addedProviders=[['LZNK-BLN','LZNK Bulanan'],['LZNK-RMH','LZNK Rumah'],['SWASTA','Agensi Swasta'],['NGO','NGO'],['SOCSO','PERKESO (SOCSO)']];
function addMissing(db,table,items){const rows=db.prepare(`SELECT code,name FROM ${table}`).all(),now=new Date().toISOString();for(const [code,name] of items)if(!rows.some(r=>r.code===code||r.name.trim().toLocaleLowerCase('ms')===name.toLocaleLowerCase('ms')))db.prepare(`INSERT INTO ${table}(code,name,isActive,updatedAt) VALUES(?,?,1,?)`).run(code,name,now);}
function initializeConditions(db){
 db.exec('CREATE TABLE IF NOT EXISTS household_conditions(id INTEGER PRIMARY KEY,code TEXT NOT NULL UNIQUE,name TEXT NOT NULL,isActive INTEGER NOT NULL CHECK(isActive IN(0,1)),updatedAt TEXT NOT NULL)');
 if(!db.prepare('SELECT id FROM household_conditions LIMIT 1').get()){const now=new Date().toISOString(),insert=db.prepare('INSERT INTO household_conditions(code,name,isActive,updatedAt) VALUES(?,?,1,?)');for(const [code,name] of defaultConditions)insert.run(code,name,now);}
 addMissing(db,'household_conditions',addedConditions);
}
// Katalog pemberi bantuan / agensi. Rekod bantuan menyimpan nama pemberi sebagai teks (sejarah); katalog menyeragamkan pilihan.
export const defaultProviders=[['JKM','Jabatan Kebajikan Masyarakat (JKM)'],['EKASIH','e-Kasih'],['ZAKAT','Zakat'],['KHAIRAT','Khairat'],['MADA','Lembaga Kemajuan Pertanian Muda (MADA)'],['KPKM','Kementerian Pertanian dan Keterjaminan Makanan (KPKM)'],['LAIN','Lain-lain']];
function initializeProviders(db){
 db.exec('CREATE TABLE IF NOT EXISTS aid_providers(id INTEGER PRIMARY KEY,code TEXT NOT NULL UNIQUE,name TEXT NOT NULL,isActive INTEGER NOT NULL CHECK(isActive IN(0,1)),updatedAt TEXT NOT NULL)');
 // Borang yang memaparkan pemberi: showInAid (jenis bantuan, agihan, rekod bantuan) dan showInMember (Bantuan agensi lain pada Maklumat ahli & keluarga).
 const providerColumns=new Set(db.prepare('PRAGMA table_info(aid_providers)').all().map(c=>c.name));for(const col of ['showInAid','showInMember'])if(!providerColumns.has(col))db.exec(`ALTER TABLE aid_providers ADD COLUMN ${col} INTEGER NOT NULL DEFAULT 1 CHECK(${col} IN(0,1))`);
 if(!db.prepare('SELECT id FROM aid_providers LIMIT 1').get()){const now=new Date().toISOString(),insert=db.prepare('INSERT INTO aid_providers(code,name,isActive,updatedAt) VALUES(?,?,1,?)');for(const [code,name] of defaultProviders)insert.run(code,name,now);}
 addMissing(db,'aid_providers',addedProviders);
}
const sameName=(a,b)=>String(a??'').trim().toLocaleLowerCase('ms')===String(b??'').trim().toLocaleLowerCase('ms');
// Pemberi untuk jenis bantuan/agihan mesti daripada katalog aktif; nilai lama pada rekod yang sama dikekalkan.
export function checkProvider(db,provider,allowed=[]){
 if(allowed.some(value=>value&&sameName(value,provider)))return;
 const row=db.prepare('SELECT name,isActive,showInAid FROM aid_providers').all().find(p=>sameName(p.name,provider));
 if(!row)throw Error('Sila pilih pemberi / agensi daripada katalog pemberi bantuan.');if(row.isActive!==1)throw Error(`Sila pilih pemberi yang aktif: ${row.name} tidak aktif lagi.`);if(row.showInAid!==1)throw Error(`${row.name} tidak dipaparkan dalam borang bantuan. Tandakan borang bantuan pada katalog pemberi bantuan.`);
}
export function housingCatalog(db){return {zones:db.prepare('SELECT * FROM community_zones ORDER BY code').all(),housingTypes:db.prepare('SELECT * FROM housing_types ORDER BY code').all(),conditions:db.prepare('SELECT * FROM household_conditions ORDER BY code').all(),providers:db.prepare('SELECT * FROM aid_providers ORDER BY code').all()};}
// Nilai tiada (sandaran/klien lama) bermaksud dipaparkan dalam kedua-dua borang; sekurang-kurangnya satu borang mesti ditanda.
function providerForms(input){const flag=v=>v===undefined?1:v,showInAid=flag(input.showInAid),showInMember=flag(input.showInMember);if(![0,1].includes(showInAid)||![0,1].includes(showInMember))throw Error('Pilihan borang pemberi tidak sah.');if(!showInAid&&!showInMember)throw Error('Tandakan sekurang-kurangnya satu borang untuk memaparkan pemberi ini.');return {showInAid,showInMember};}
function validateItem(input){const code=typeof input.code==='string'?input.code.trim().toUpperCase():'',name=typeof input.name==='string'?input.name.trim():'';if(!/^[A-Z0-9_-]{1,30}$/.test(code)||!name||name.length>150||![0,1].includes(input.isActive))throw Error('Sila isi kod (huruf/nombor/_/-), nama dan status yang sah.');return {code,name,isActive:input.isActive};}
// conditions/providers bernilai null jika sandaran lama tiada katalog tersebut: katalog semasa dikekalkan.
export function readHousing(input){
 if(input.version<6)return {zones:[],housingTypes:[],conditions:null,providers:null};const result={conditions:null,providers:null};for(const kind of ['zones','housingTypes','conditions','providers']){if(['conditions','providers'].includes(kind)&&input.housing?.[kind]===undefined)continue;const ids=new Set(),codes=new Set();if(!Array.isArray(input.housing?.[kind])||input.housing[kind].length>20000)throw Error('Maklumat katalog rumah dalam sandaran tidak sah.');result[kind]=input.housing[kind].map(r=>{const v=validateItem(r);if(!Number.isSafeInteger(r.id)||r.id<1||ids.has(r.id)||codes.has(v.code)||!Number.isFinite(Date.parse(r.updatedAt)))throw Error('Maklumat katalog rumah berganda atau tidak sah.');ids.add(r.id);codes.add(v.code);return kind==='providers'?{...v,...providerForms(r),id:r.id,updatedAt:r.updatedAt}:{...v,id:r.id,updatedAt:r.updatedAt};});}return result;
}
// Kod tidak aktif hanya diterima jika sama dengan nilai sedia ada rekod (base), supaya rekod lama tidak tersekat.
export function checkHousing(db,data,base=null){for(const [k,table,label] of [['zoneCode','community_zones','Kod zon'],['housingTypeCode','housing_types','Kod jenis rumah']]){if(!data[k])continue;const row=db.prepare(`SELECT isActive FROM ${table} WHERE code=?`).get(data[k]);if(!row)throw Error('Sila pilih zon dan jenis rumah yang terdapat dalam katalog.');if(row.isActive!==1&&data[k]!==base?.[k])throw Error(`Sila pilih kod yang aktif: ${label} ${data[k]} tidak aktif lagi.`);}
 const previous=new Set((base?.householdConditions||'').split(',').filter(Boolean));
 for(const code of (data.householdConditions||'').split(',').filter(Boolean)){const row=db.prepare('SELECT isActive FROM household_conditions WHERE code=?').get(code);if(!row)throw Error('Sila pilih keadaan isi rumah yang terdapat dalam katalog.');if(row.isActive!==1&&!previous.has(code))throw Error(`Sila pilih keadaan yang aktif: ${code} tidak aktif lagi.`);}
 // Bantuan agensi lain: kod daripada katalog pemberi.
 const previousAid=new Set((base?.externalAid||'').split(',').filter(Boolean));
 for(const code of (data.externalAid||'').split(',').filter(Boolean)){const row=db.prepare('SELECT isActive,showInMember FROM aid_providers WHERE code=?').get(code);if(!row)throw Error('Sila pilih bantuan agensi lain daripada katalog pemberi bantuan.');if(row.isActive!==1&&!previousAid.has(code))throw Error(`Sila pilih agensi yang aktif: ${code} tidak aktif lagi.`);if(row.showInMember!==1&&!previousAid.has(code))throw Error(`Agensi ${code} tidak dipaparkan dalam borang Maklumat ahli & keluarga.`);}
}
export async function housingRoutes({req,res,path,user,db,json,body}){
 if(path==='/api/housing/catalog'&&req.method==='GET'){json(res,200,housingCatalog(db));return true;}
 // Nama pemberi teks bebas dalam rekod yang belum sepadan dengan katalog, untuk dipadankan oleh pentadbir.
 if(path==='/api/housing/providers/unmatched'&&req.method==='GET'){
  if(user.role!=='admin'){json(res,403,{error:'Katalog hanya boleh diurus oleh pentadbir.'});return true;}
  const names=db.prepare('SELECT name FROM aid_providers').all().map(p=>p.name),found=new Map();
  for(const [table,label] of [['aid_types','jenis bantuan'],['aid_records','rekod bantuan'],['aid_campaigns','agihan']])for(const row of db.prepare(`SELECT provider,count(*) n FROM ${table} WHERE trim(provider)!='' GROUP BY provider`).all()){if(names.some(n=>sameName(n,row.provider)))continue;const key=row.provider.trim().toLocaleLowerCase('ms'),item=found.get(key)||{name:row.provider.trim(),total:0,sources:[]};item.total+=row.n;item.sources.push(`${row.n} ${label}`);found.set(key,item);}
  json(res,200,[...found.values()].sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'ms')));return true;
 }
 const match=path.match(/^\/api\/housing\/(zones|types|conditions|providers)(?:\/(\d+))?$/);if(!match)return false;
 if(user.role!=='admin'){json(res,403,{error:'Katalog rumah hanya boleh diurus oleh pentadbir.'});return true;}
 const table={zones:'community_zones',types:'housing_types',conditions:'household_conditions',providers:'aid_providers'}[match[1]];
 if((req.method==='POST'&&!match[2])||(req.method==='PUT'&&match[2])){const input=await body(req),data=validateItem(input),old=match[2]?db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(Number(match[2])):null;
  if(match[2]&&!old){json(res,404,{error:'Rekod katalog tidak ditemui.'});return true;}
  if(old&&(old.updatedAt!==input.expectedUpdatedAt||old.code!==data.code)){json(res,409,{error:'Kod tidak boleh diubah; muat semula katalog dan semak rekod.'});return true;}
  if(!old&&db.prepare(`SELECT id FROM ${table} WHERE code=?`).get(data.code)){json(res,409,{error:'Kod sudah digunakan.'});return true;}
  if(table==='aid_providers'&&db.prepare('SELECT id,name FROM aid_providers WHERE id!=?').all(old?.id??-1).some(p=>sameName(p.name,data.name))){json(res,409,{error:'Nama pemberi sudah wujud dalam katalog.'});return true;}
  // Nama pemberi yang ditukar dikemas kini pada jenis bantuan dan agihan Draf; rekod bantuan kekal dengan nama asal (sejarah).
  const renamed=table==='aid_providers'&&old&&!sameName(old.name,data.name)?old.name:null;
  const now=new Date().toISOString(),result=withAudit(db,user,old?'Kemas kini katalog':'Tambah katalog',table,old?.id,()=>{if(renamed){db.prepare('UPDATE aid_types SET provider=? WHERE provider=?').run(data.name,renamed);db.prepare("UPDATE aid_campaigns SET provider=? WHERE provider=? AND status='draft'").run(data.name,renamed);}if(table==='aid_providers'){const forms=providerForms(input);return old?db.prepare('UPDATE aid_providers SET name=?,isActive=?,showInAid=?,showInMember=?,updatedAt=? WHERE id=?').run(data.name,data.isActive,forms.showInAid,forms.showInMember,now,old.id):db.prepare('INSERT INTO aid_providers(code,name,isActive,showInAid,showInMember,updatedAt) VALUES(?,?,?,?,?,?)').run(data.code,data.name,data.isActive,forms.showInAid,forms.showInMember,now);}
  return old?db.prepare(`UPDATE ${table} SET name=?,isActive=?,updatedAt=? WHERE id=?`).run(data.name,data.isActive,now,old.id):db.prepare(`INSERT INTO ${table}(code,name,isActive,updatedAt) VALUES(?,?,?,?)`).run(data.code,data.name,data.isActive,now);},renamed?`${renamed} → ${data.name}`:'');json(res,old?200:201,{id:old?.id||Number(result.lastInsertRowid)});return true;
 }json(res,405,{error:'Kaedah tidak disokong. Gunakan status tidak aktif untuk mengekalkan sejarah.'});return true;
}
