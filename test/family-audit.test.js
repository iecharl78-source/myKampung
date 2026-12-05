import test from 'node:test';
import assert from 'node:assert/strict';
import {familyAudit,stampFamilyAudit} from '../family-identities.js';

const key='a'.repeat(32), other='b'.repeat(32);
test('Audit keluarga: daftar baharu, kemas kini hanya jika berubah, dan tidak diterima daripada pelayar',()=>{
  const created=stampFamilyAudit([{personKey:key,name:'Ali',phone:''}],[],'Admin','2026-01-01T00:00:00.000Z');
  assert.deepEqual(created[0],{personKey:key,name:'Ali',phone:'',createdAt:'2026-01-01T00:00:00.000Z',createdBy:'Admin'});
  const unchanged=stampFamilyAudit([{...created[0]}],created,'Petugas','2026-02-01T00:00:00.000Z');
  assert.equal(unchanged[0].updatedAt,undefined);
  const edited=stampFamilyAudit([{...created[0],phone:'0123456789'},{personKey:other,name:'Siti'}],created,'Petugas','2026-02-01T00:00:00.000Z');
  assert.equal(edited[0].createdBy,'Admin');assert.equal(edited[0].updatedBy,'Petugas');assert.equal(edited[0].updatedAt,'2026-02-01T00:00:00.000Z');
  assert.equal(edited[1].createdBy,'Petugas');
  // Nilai audit dari pelayar diabaikan; nilai sedia ada dibawa dari rekod tersimpan.
  assert.deepEqual(familyAudit({personKey:key,createdBy:'Palsu'},created),{createdAt:'2026-01-01T00:00:00.000Z',createdBy:'Admin'});
  assert.deepEqual(familyAudit({personKey:other,createdBy:'Palsu'},created),{});
  assert.deepEqual(familyAudit({createdBy:'Pemulihan',createdAt:'2026-01-01T00:00:00.000Z'},[],true),{createdBy:'Pemulihan',createdAt:'2026-01-01T00:00:00.000Z'});
  assert.throws(()=>familyAudit({createdAt:'bukan tarikh'},[],true));
});
