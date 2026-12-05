import test from 'node:test';
import assert from 'node:assert/strict';
import {partialNameMatch,duplicateMatches} from '../data-tools.js';

test('Nama ringkas/separa: dikesan dalam borang, tanpa memadankan bapa dengan anak atau kembar berlainan nama',()=>{
  assert.equal(partialNameMatch('Afi','Afi Zahin'),true);
  assert.equal(partialNameMatch('Ali','Ali Bin Abu'),true);
  assert.equal(partialNameMatch('Ravi','Ravi a/l Kumar'),true);
  assert.equal(partialNameMatch('Afiqah Zahra','Afi Zahin'),false);
  assert.equal(partialNameMatch('Abu','Ali Bin Abu'),false);
  assert.equal(partialNameMatch('Ali Bin Abu','ALI BIN ABU'),false); // nama sama sepenuhnya disemak oleh peraturan sedia ada
  const twins=[{name:'Afiqah Zahra',birthDate:'2009-07-23'},{name:'Afi Zahin',birthDate:'2009-07-23'}];
  assert.equal(duplicateMatches({name:'Ahmad',phone:'0123456789',household:twins},[],null).length,0);
  const withShort=duplicateMatches({name:'Ahmad',phone:'0123456789',household:[...twins,{name:'Afi',birthDate:'2009-07-23'}]},[],null);
  assert.equal(withShort.length,1);assert.match(withShort[0].reasons[0],/Nama hampir sama/);
  assert.equal(duplicateMatches({name:'Abu Bakar',phone:'0123456789',household:[{name:'Ali Bin Abu Bakar'}]},[],null).length,0);
  // Isi rumah lain: hanya jika tarikh lahir sama.
  const other=[{id:9,name:'Hassan',phone:'0199999999',household:[{name:'Afi Zahin',birthDate:'2009-07-23'}]}];
  assert.equal(duplicateMatches({name:'Ahmad',phone:'0123456789',household:[{name:'Afi',birthDate:'2010-01-01'}]},other,null).length,0);
  assert.equal(duplicateMatches({name:'Ahmad',phone:'0123456789',household:[{name:'Afi',birthDate:'2009-07-23'}]},other,null).length,1);
});
