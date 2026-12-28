// Local synthetic QA only. No provider proxy, real sessions or hosted settings.
import { createServer } from 'node:http';
import { createReadStream, existsSync, realpathSync, statSync, readFileSync, writeFileSync, openSync, closeSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.map': 'application/json', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.wasm': 'application/wasm' };
export function createExportServer(directory) {
  const root = realpathSync(directory);
  return createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cache-Control', 'no-store');
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return; }
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      if (pathname.includes('\0') || pathname.includes('\\') || pathname.split('/').some(p => p === '..' || p.startsWith('.'))) throw Error();
      const candidates = [pathname === '/' ? '/index.html' : pathname, pathname + '.html', pathname.replace(/\/$/, '') + '/index.html'];
      if (/^\/(rides|chat|feedback)\/[0-9a-f-]{36}$/i.test(pathname)) candidates.push('/' + pathname.split('/')[1] + (pathname.startsWith('/rides/') ? '/[id].html' : '/[booking].html'));
      const file = candidates.map(p => resolve(root, '.' + p)).find(p => p.startsWith(root + sep) && Object.hasOwn(mime, extname(p)) && existsSync(p) && statSync(p).isFile() && realpathSync(p).startsWith(root + sep));
      if (!file) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': mime[extname(file)], 'Content-Length': statSync(file).size });
      if (req.method === 'HEAD') res.end(); else { const stream = createReadStream(file); stream.on('error', () => res.destroy()); stream.pipe(res); }
    } catch { res.writeHead(404); res.end(); }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const configured = process.argv.includes('--configured'), portArg = process.argv.find(p => p.startsWith('--port=')), port = Number(portArg?.slice(7) ?? (configured ? 8092 : 8091));
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Invalid QA port');
  const directory = '.cache/ui-export-' + (configured ? 'configured' : 'public');
  const metadata = resolve(directory, '.sathchalo-qa-build.json');
  let reuse = false;
  if (process.env.SATHCHALO_UI_STATIC_REUSE === '1') { try {
    const m = JSON.parse(readFileSync(metadata, 'utf8'));
    reuse = m.configured === configured && /^[a-f0-9]{40}$/.test(m.source) && spawnSync('git', ['diff', '--quiet', m.source, '--', 'src', 'app', 'app.json', 'package.json', 'package-lock.json', 'plugins', 'assets'], { stdio: 'ignore', windowsHide: true }).status === 0;
  } catch {} }
  if (!reuse) {
  const log = openSync('.cache/ui-export-' + (configured ? 'configured' : 'public') + '-build.log', 'w');
  const build = spawnSync(process.execPath, ['node_modules/expo/bin/cli', 'export', '--platform', 'web', '--output-dir', directory, '--max-workers', '1'], {
    windowsHide: true, stdio: ['ignore', log, log], env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1', NODE_OPTIONS: '--max-old-space-size=3072',
      EXPO_PUBLIC_SUPABASE_URL: configured ? 'https://sathchalo-browser-test.supabase.co' : '', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: configured ? 'sb_publishable_synthetic_browser_tests_only' : '', EXPO_PUBLIC_MAPTILER_API_KEY: '', EXPO_PUBLIC_MAPTILER_WEB_API_KEY: '' },
  });
  closeSync(log);
  if (build.status !== 0) { console.error('Synthetic QA export failed; inspect the local build log.'); process.exit(build.status ?? 1); }
  const source = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }).stdout?.trim();
  if (!/^[a-f0-9]{40}$/.test(source ?? '')) throw Error('QA source unavailable');
  writeFileSync(metadata, JSON.stringify({ source, configured }));
  }
  const server = createExportServer(directory);
  server.listen(port, '127.0.0.1', () => console.log('Synthetic QA export ready on loopback port ' + port));
  const close = () => { server.closeAllConnections(); server.close(() => process.exit(0)); };
  process.on('SIGINT', close); process.on('SIGTERM', close);
}
