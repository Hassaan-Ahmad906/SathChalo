const assert=require('node:assert/strict');const {test}=require('node:test');const {readFileSync}=require('node:fs');const ts=require('typescript');
const api={};new Function('exports',ts.transpileModule(readFileSync(require('node:path').resolve(__dirname,'../../src/features/rides/fuelEstimate.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(api);
const base={distanceKm:'20',efficiencyKmPerLitre:'15',pricePerLitre:'270',occupants:'3'};
test('approved formula shares fuel cost with the driver and never looks up a live price',()=>{
  const quote=api.estimateFuelShare(base,3);assert.equal(quote.totalPkr,360);assert.equal(quote.perPersonPkr,120);assert.deepEqual(quote.inputs,base);
  assert.equal(api.estimateFuelShare({...base,occupants:'2'},2).perPersonPkr,180);
});
test('decimal estimates round half up to cents without floating-point price errors',()=>{
  assert.equal(api.estimateFuelShare({distanceKm:'1',efficiencyKmPerLitre:'1',pricePerLitre:'1.01',occupants:'2'},2).perPersonPkr,0.51);
  const quote=api.estimateFuelShare({distanceKm:'0.10',efficiencyKmPerLitre:'0.30',pricePerLitre:'0.05',occupants:'3'},3);
  assert.equal(quote.totalPkr,0.02);assert.equal(quote.perPersonPkr,0.01);
});
test('invalid/unsafe inputs, impossible occupancy and excessive money fail closed',()=>{
  for(const patch of [{distanceKm:'0'},{distanceKm:'-1'},{distanceKm:'10001'},{efficiencyKmPerLitre:'0'},{efficiencyKmPerLitre:'101'},
    {pricePerLitre:'NaN'},{pricePerLitre:'Infinity'},{pricePerLitre:'1e3'},{pricePerLitre:'270.001'},{pricePerLitre:'10001'},
    {occupants:'1'},{occupants:'4'},{occupants:'2.5'},{distanceKm:'10000',efficiencyKmPerLitre:'0.01',pricePerLitre:'10000'}])
    assert.throws(()=>api.estimateFuelShare({...base,...patch},3),api.FuelInputError);
  for(const max of [0,1,10,NaN])assert.throws(()=>api.estimateFuelShare(base,max),api.FuelInputError);
});
