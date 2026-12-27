const assert = require('node:assert/strict');
const { test } = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const native = tag => ({ children, accessibilityRole, accessibilityLabel, disabled }) => React.createElement(tag,
  { role: accessibilityRole, 'aria-label': accessibilityLabel, disabled }, children);
const api = {}, imports = {
  'react/jsx-runtime': require('react/jsx-runtime'),
  'react-native': { ActivityIndicator: native('div'), Linking: {}, Modal: native('div'), Platform: { OS: 'android' },
    Pressable: native('button'), ScrollView: native('div'), StyleSheet: { create: value => value }, View: native('div'), useWindowDimensions: () => ({ height: 852 }) },
  'react-native-safe-area-context': { SafeAreaView: native('div') }, 'expo-status-bar': { StatusBar: () => null },
  '@/components/BrandMark': { BrandMark: () => null }, '@/components/AppText': { AppText: native('span') }, '@/components/MotionView': { MotionView: native('div') }, './CallAudio': { CallAudio: () => null }, './CallVideo': { CallVideo: () => null },
};
new Function('exports', 'require', ts.transpileModule(readFileSync(require('node:path').resolve(__dirname,
  '../../src/features/calls/CallModal.tsx'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText)(api, name => {
  if (name.startsWith('lucide-react-native/')) return { __esModule: true, default: () => null };
  assert.ok(Object.hasOwn(imports, name)); return imports[name];
});

test('connected video offers explicit audio choice before a weak-quality warning, without offering it for ringing or voice', () => {
  const noop = () => {}, media = { phase: 'connected', room: {}, version: 0, microphone: true, camera: true,
    speaker: true, weak: false, notice: '', audioOnlyMode: false, audioBlocked: false };
  const props = { visible: true, kind: 'video', busy: false, pending: null, remaining: 200, notice: '', media,
    call: { status: 'accepted', kind: 'video', displayName: 'Synthetic Partner', connectedAt: '2026-12-14T12:00:00Z' },
    end: noop, accept: noop, check: noop, retry: noop, join: noop };
  const render = value => renderToStaticMarkup(React.createElement(api.CallModal, value));
  assert.match(render(props), /aria-label="Continue with audio"/);
  assert.doesNotMatch(render({ ...props, call: { ...props.call, status: 'ringing' } }), /aria-label="Continue with audio"/);
  assert.doesNotMatch(render({ ...props, kind: 'voice' }), /aria-label="Continue with audio"/);
  assert.doesNotMatch(render({ ...props, media: { ...media, audioOnlyMode: true } }), /aria-label="Continue with audio"/);
});
