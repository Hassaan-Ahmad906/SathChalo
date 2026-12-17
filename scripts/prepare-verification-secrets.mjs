import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Write directly to an ignored file. Never print values or overwrite existing keys.
const directory = new URL('../.cache/supabase/', import.meta.url);
const target = new URL('verification-secrets.env', directory);
await mkdir(directory, { recursive: true });
const contents = [
  `IDENTITY_ENCRYPTION_KEY=${randomBytes(32).toString('base64')}`,
  `IDENTITY_DIGEST_KEY=${randomBytes(32).toString('base64')}`,
  'IDENTITY_KEY_VERSION=1',
  'VERIFICATION_ALLOWED_ORIGINS=http://localhost:8083',
  '',
].join('\n');
try {
  await writeFile(target, contents, { flag: 'wx', mode: 0o600 });
  console.log(`Server secret file created at ${fileURLToPath(target)}. Values were not printed.`);
} catch (error) {
  if (error.code !== 'EEXIST') throw new Error('Could not prepare server secrets. Check local directory access.');
  console.log('Existing server secret file retained. Do not regenerate keys for an existing project.');
}
