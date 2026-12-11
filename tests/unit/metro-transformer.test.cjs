const assert=require('node:assert/strict');
const {test}=require('node:test');const {readFileSync}=require('node:fs');const {resolve}=require('node:path');
test('Expo-owned SVG adapter transforms the official logo and lazy native map/media SDKs after deduplication',async()=>{
 const adapter=require('../../scripts/svg-transformer.cjs');
 for(const relative of ['assets/maps/maptiler-logo.svg','node_modules/@maplibre/maplibre-react-native/lib/module/index.js','node_modules/@livekit/react-native/src/index.tsx','node_modules/@livekit/react-native-webrtc/src/index.ts']){
  const filename=resolve(relative);const result=await adapter.transform({src:readFileSync(filename,'utf8'),filename,options:{dev:false,platform:'android',projectRoot:process.cwd(),type:'module',hot:false,inlineRequires:false,experimentalImportSupport:false,customTransformOptions:{engine:'hermes',isServer:false}}});
  assert.ok(result.ast);assert.ok(['File','Program'].includes(result.ast.type));
 }
});
