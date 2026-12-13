// Tetapan kad jemputan agihan: kepala surat (logo kiri/kanan, nama organisasi, alamat, hubungan) dan teks kad yang boleh diubah pentadbir.
import {withAudit} from './accounts.js';
import {memberModules} from './access-settings.js';
import {validateDocument} from './aid-campaign-documents.js';

// Teks boleh mengandungi {agihan}, {pemberi}, {tarikh}, {tempat} dan {masa}; **teks** dicetak tebal.
export const cardDefaults={
 orgName:'',address:'',contact:'',
 numberLabel:'No. Bilangan',
 heading:'Penyampaian bantuan\n{agihan}',
 greeting:'Dengan segala hormatnya tuan/puan:',
 invitation:'dijemput hadir untuk menerima sumbangan pada ketetapan berikut:',
 timeNote:'',
 note:'Tuan/puan penerima atau ketua keluarga wajib hadir sendiri ke majlis ini. **Sila bawa kad ini bersama kad pengenalan** pada hari majlis. Kegagalan hadir tanpa sebab munasabah boleh menyebabkan sumbangan diserahkan kepada penerima lain.',
 signLabel:'Disahkan oleh:'
};
const limits={orgName:150,address:300,contact:200,numberLabel:40,heading:200,greeting:200,invitation:300,timeNote:100,note:1500,signLabel:100};
export const logoLimit=1024*1024;
const positions=['left','right'];

export function initializeAidCardSettings(db){
 db.exec(`CREATE TABLE IF NOT EXISTS aid_card_settings(id INTEGER PRIMARY KEY CHECK(id=1),data TEXT NOT NULL,updatedBy TEXT NOT NULL,updatedAt TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS aid_card_logos(position TEXT PRIMARY KEY CHECK(position IN('left','right')),fileName TEXT NOT NULL,mimeType TEXT NOT NULL,byteLength INTEGER NOT NULL,sha256 TEXT NOT NULL,data BLOB NOT NULL,uploadedBy TEXT NOT NULL,uploadedAt TEXT NOT NULL);`);
}

export function readCardSettings(db){
 const row=db.prepare('SELECT data,updatedBy,updatedAt FROM aid_card_settings WHERE id=1').get();let saved={};
 try{saved=row?JSON.parse(row.data):{};}catch{saved={};}
 const settings={};for(const key of Object.keys(cardDefaults))settings[key]=typeof saved[key]==='string'?saved[key]:cardDefaults[key];
 const logos={left:null,right:null};for(const l of db.prepare('SELECT position,fileName,byteLength,sha256,uploadedBy,uploadedAt FROM aid_card_logos').all())logos[l.position]={fileName:l.fileName,byteLength:l.byteLength,version:l.sha256.slice(0,16),uploadedBy:l.uploadedBy,uploadedAt:l.uploadedAt};
 return {settings,logos,defaults:cardDefaults,updatedBy:row?.updatedBy||'',updatedAt:row?.updatedAt||''};
}

export function validateCardSettings(input){
 const result={};
 for(const [key,max] of Object.entries(limits)){
  const value=input?.[key]??'';if(typeof value!=='string'||value.length>max)throw Error(`Teks kad terlalu panjang atau tidak sah (maksimum ${max} aksara).`);
  result[key]=value.replace(/\r\n/g,'\n').trim();
 }
 if(!result.heading)throw Error('Sila isi tajuk kad jemputan.');
 return result;
}

function validateLogo(file){
 const doc=validateDocument(file);
 if(doc.mimeType==='application/pdf')throw Error('Logo mesti fail gambar PNG atau JPG.');
 if(doc.byteLength>logoLimit)throw Error('Saiz logo melebihi 1 MB. Sila kecilkan gambar.');
 return doc;
}

export async function aidCardSettingsRoutes({req,res,path,user,db,json,body}){
 if(!/^\/api\/aid-card-settings(\/|$)/.test(path))return false;
 // Petugas yang boleh mencetak kad (akses agihan) boleh membaca tetapan; hanya pentadbir boleh mengubahnya.
 if(user.role!=='admin'&&!(user.role==='petugas'&&memberModules(db,user).members)){json(res,403,{error:'Kad jemputan memerlukan akses agihan bantuan.'});return true;}
 const admin=user.role==='admin',denied=()=>{json(res,403,{error:'Tetapan kad jemputan hanya boleh diubah oleh pentadbir.'});return true;};
 if(path==='/api/aid-card-settings'&&req.method==='GET'){json(res,200,readCardSettings(db));return true;}
 if(path==='/api/aid-card-settings'&&req.method==='PUT'){
  if(!admin)return denied();
  const input=await body(req),current=readCardSettings(db);
  if((input.expectedUpdatedAt??'')!==current.updatedAt){json(res,409,{error:'Tetapan kad telah diubah oleh pengguna lain. Muat semula dan semak semula.'});return true;}
  const data=validateCardSettings(input),time=new Date(Math.max(Date.now(),(Date.parse(current.updatedAt)||0)+1)).toISOString();
  withAudit(db,user,'Kemas kini tetapan kad jemputan','agihan',null,()=>db.prepare('INSERT INTO aid_card_settings(id,data,updatedBy,updatedAt) VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,updatedBy=excluded.updatedBy,updatedAt=excluded.updatedAt').run(JSON.stringify(data),user.fullName||user.username,time),'');
  json(res,200,readCardSettings(db));return true;
 }
 const m=path.match(/^\/api\/aid-card-settings\/logo\/(left|right)(?:\/(remove))?$/);
 if(!m||!positions.includes(m[1])){json(res,404,{error:'Halaman tidak ditemui.'});return true;}
 const label=m[1]==='left'?'kiri':'kanan';
 if(!m[2]&&req.method==='GET'){
  const logo=db.prepare('SELECT mimeType,byteLength,data FROM aid_card_logos WHERE position=?').get(m[1]);if(!logo){json(res,404,{error:'Logo belum dimuat naik.'});return true;}
  res.writeHead(200,{'Content-Type':logo.mimeType,'Content-Length':logo.byteLength,'Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'"});res.end(Buffer.from(logo.data));return true;
 }
 if(!m[2]&&req.method==='POST'){
  if(!admin)return denied();
  const input=await body(req,2*1024*1024),logo=validateLogo(input.file),time=new Date().toISOString();
  withAudit(db,user,`Muat naik logo kad jemputan (${label})`,'agihan',null,()=>db.prepare('INSERT INTO aid_card_logos(position,fileName,mimeType,byteLength,sha256,data,uploadedBy,uploadedAt) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(position) DO UPDATE SET fileName=excluded.fileName,mimeType=excluded.mimeType,byteLength=excluded.byteLength,sha256=excluded.sha256,data=excluded.data,uploadedBy=excluded.uploadedBy,uploadedAt=excluded.uploadedAt').run(m[1],logo.fileName,logo.mimeType,logo.byteLength,logo.sha256,logo.data,user.fullName||user.username,time),logo.fileName);
  json(res,200,readCardSettings(db));return true;
 }
 if(m[2]==='remove'&&req.method==='POST'){
  if(!admin)return denied();
  withAudit(db,user,`Buang logo kad jemputan (${label})`,'agihan',null,()=>db.prepare('DELETE FROM aid_card_logos WHERE position=?').run(m[1]),'');
  json(res,200,readCardSettings(db));return true;
 }
 json(res,405,{error:'Kaedah tidak disokong.'});return true;
}
