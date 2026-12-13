// Dokumen agihan bantuan: Delivery Order / dokumen terima barang dan senarai penerima bertandatangan.
import {createHash} from 'node:crypto';
import {withAudit,audit} from './accounts.js';

export const documentLimit=5*1024*1024;
export const documentKinds={delivery:'Delivery Order / dokumen terima barang',signed:'Senarai penerima bertandatangan'};
export function initializeAidCampaignDocuments(db){
 db.exec(`CREATE TABLE IF NOT EXISTS aid_campaign_documents(id INTEGER PRIMARY KEY,campaignId INTEGER NOT NULL REFERENCES aid_campaigns(id) ON DELETE RESTRICT,kind TEXT NOT NULL CHECK(kind IN('delivery','signed')),fileName TEXT NOT NULL,mimeType TEXT NOT NULL,byteLength INTEGER NOT NULL,sha256 TEXT NOT NULL,data BLOB NOT NULL,uploadedBy TEXT NOT NULL,uploadedAt TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS aid_campaign_document_campaign ON aid_campaign_documents(campaignId,id);`);
}
export function validateDocument(input){
 const bad=()=>Error('Sila lampirkan dokumen PDF, JPG atau PNG yang sah (maksimum 5 MB).');
 if(!input||typeof input.fileName!=='string'||!input.fileName.trim()||input.fileName.length>180||/[\x00-\x1f\x7f/\\]/.test(input.fileName)||typeof input.base64!=='string'||input.base64.length>Math.ceil(documentLimit/3)*4||input.base64.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(input.base64))throw bad();
 const data=Buffer.from(input.base64,'base64');if(data.toString('base64')!==input.base64||!data.length||data.length>documentLimit)throw bad();
 let mimeType,ext;if(data.subarray(0,5).toString()==='%PDF-'){mimeType='application/pdf';ext=/\.pdf$/i;}else if(data[0]===255&&data[1]===216&&data[2]===255){mimeType='image/jpeg';ext=/\.jpe?g$/i;}else if(data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))){mimeType='image/png';ext=/\.png$/i;}
 if(!mimeType||!ext.test(input.fileName))throw Error('Format dokumen tidak sepadan. Gunakan PDF, JPG atau PNG.');
 return {fileName:input.fileName.trim(),mimeType,data,byteLength:data.length,sha256:createHash('sha256').update(data).digest('hex')};
}
export const listDocuments=(db,campaignId)=>db.prepare('SELECT id,kind,fileName,mimeType,byteLength,uploadedBy,uploadedAt FROM aid_campaign_documents WHERE campaignId=? ORDER BY id').all(campaignId);
// DO boleh dimuat naik sepanjang agihan; senarai bertandatangan selepas kelulusan JK (termasuk selepas Selesai).
// Agihan Selesai dikunci: dokumen boleh ditambah tetapi tidak boleh dibuang.
export async function aidCampaignDocumentRoutes({req,res,user,db,json,body,campaign,rest}){
 const m=rest.match(/^documents(?:\/(\d+)(?:\/(remove))?)?$/);if(!m)return false;
 if(!m[1]&&req.method==='POST'){
  const input=await body(req,8*1024*1024);
  if(!Object.hasOwn(documentKinds,input.kind))throw Error('Sila pilih jenis dokumen yang sah.');
  if(campaign.status==='cancelled'){json(res,409,{error:'Dokumen tidak boleh ditambah pada agihan yang tidak aktif.'});return true;}
  if(input.kind==='signed'&&!['approved','completed'].includes(campaign.status)){json(res,409,{error:'Senarai bertandatangan hanya boleh dimuat naik selepas agihan diluluskan JK.'});return true;}
  const file=validateDocument(input.file),now=new Date().toISOString();
  const result=withAudit(db,user,'Muat naik dokumen agihan','agihan',campaign.id,()=>db.prepare('INSERT INTO aid_campaign_documents(campaignId,kind,fileName,mimeType,byteLength,sha256,data,uploadedBy,uploadedAt) VALUES(?,?,?,?,?,?,?,?,?)').run(campaign.id,input.kind,file.fileName,file.mimeType,file.byteLength,file.sha256,file.data,user.fullName||user.username,now),`${documentKinds[input.kind]} · ${file.fileName}`);
  json(res,201,{id:Number(result.lastInsertRowid)});return true;
 }
 const doc=m[1]?db.prepare('SELECT * FROM aid_campaign_documents WHERE id=? AND campaignId=?').get(Number(m[1]),campaign.id):null;
 if(m[1]&&!doc){json(res,404,{error:'Dokumen tidak ditemui.'});return true;}
 if(doc&&!m[2]&&req.method==='GET'){
  audit(db,user,'Muat turun dokumen agihan','agihan',campaign.id);
  const ext=doc.mimeType==='application/pdf'?'pdf':doc.mimeType==='image/png'?'png':'jpg';
  res.writeHead(200,{'Content-Type':doc.mimeType,'Content-Disposition':`attachment; filename="agihan-${campaign.id}-dokumen-${doc.id}.${ext}"; filename*=UTF-8''${encodeURIComponent(doc.fileName).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16))}`,'Content-Length':doc.byteLength,'Content-Security-Policy':"sandbox; default-src 'none'",'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(Buffer.from(doc.data));return true;
 }
 if(doc&&m[2]==='remove'&&req.method==='POST'){
  if(['completed','cancelled'].includes(campaign.status)){json(res,409,{error:'Agihan telah dikunci. Dokumen tidak boleh dibuang.'});return true;}
  if(user.role!=='admin'&&doc.uploadedBy!==(user.fullName||user.username)){json(res,403,{error:'Hanya pentadbir atau pemuat naik boleh membuang dokumen ini.'});return true;}
  withAudit(db,user,'Buang dokumen agihan','agihan',campaign.id,()=>db.prepare('DELETE FROM aid_campaign_documents WHERE id=?').run(doc.id),`${documentKinds[doc.kind]} · ${doc.fileName}`);
  json(res,200,{ok:true});return true;
 }
 json(res,405,{error:'Kaedah tidak disokong.'});return true;
}
