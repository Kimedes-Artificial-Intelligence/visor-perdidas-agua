const test=require('node:test');const assert=require('node:assert');const fs=require('fs');
const D=JSON.parse(fs.readFileSync('data/diputaciones.json')).prov,M=JSON.parse(fs.readFileSync('data/esmun.json')),E=JSON.parse(fs.readFileSync('data/espmun.json'));
test('hay 38 diputaciones de régimen común y 3 forales, y las 52 provincias tienen institución',()=>{
  const n=t=>Object.values(D).filter(x=>x[0]===t).length;assert.equal(n('D'),38);assert.equal(n('F'),3);assert.equal(n('U'),6);assert.deepEqual(Object.keys(D).sort(),Object.keys(E.prov).sort());});
test('las 50 provincias tienen contorno y las diputaciones suman 7.124 municipios',()=>{
  assert.equal(Object.keys(M.pv).length,50);const ok=new Set(Object.keys(D).filter(p=>'DF'.includes(D[p][0])));
  assert.equal(Object.keys(E.mun).filter(id=>ok.has(id.slice(0,2))).length,7124);});
