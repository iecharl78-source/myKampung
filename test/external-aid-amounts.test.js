import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWelfare} from '../public/resident-fields.js';

test('Bantuan agensi: amaun setiap agensi dijumlahkan, agensi tidak ditanda diabaikan, rekod lama dikekalkan',()=>{
  const r=normalizeWelfare({externalAid:'LZNK-BLN,JKM',externalAidAmounts:'LZNK-BLN:1000,JKM:300.5,ZAKAT:50',externalAidMonthly:'1'});
  assert.equal(r.externalAid,'JKM,LZNK-BLN');
  assert.equal(r.externalAidAmounts,'JKM:300.50,LZNK-BLN:1000.00');
  assert.equal(r.externalAidMonthly,'1300.50');
  const legacy=normalizeWelfare({externalAid:'JKM',externalAidMonthly:'700'});
  assert.equal(legacy.externalAidAmounts,'');assert.equal(legacy.externalAidMonthly,'700.00');
  for(const bad of ['JKM:-5','JKM:1.234','jkm:5','JKM:5,JKM:6'])assert.throws(()=>normalizeWelfare({externalAid:'JKM',externalAidAmounts:bad}),/Amaun bantuan agensi/);
});
