// Usage: node scripts/build-partiii.mjs /path/to/seymour-stacking-game
// Supply the passcode via stdin. Never commit the passcode or plaintext bundle.
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes, webcrypto} from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2];
const passcode = readFileSync(0, 'utf8').replace(/\r?\n$/, '');
if (!source || !passcode) throw new Error('A source directory and passcode on stdin are required.');
let html = readFileSync(resolve(source, 'index.html'), 'utf8');
for (const name of ['styles.css', 'extras.css']) {
  html = html.replace(`<link rel="stylesheet" href="${name}">`, () => `<style>${readFileSync(resolve(source, name), 'utf8')}</style>`);
}
html = html.replace('src="assets/seymour2026_reproduction_diagnostic.png"', `src="data:image/png;base64,${readFileSync(resolve(source, 'assets/seymour2026_reproduction_diagnostic.png')).toString('base64')}"`);
html = html.replace('<script src="app.js"></script>', () => `<script>${readFileSync(resolve(source, 'app.js'), 'utf8')}</script>`);
html = html.replace('<span class="xp">', '<a href="supervising-students.html">Supervision</a><button class="button" id="lock-lab" type="button">Lock 🔒</button><span class="xp">');
html = html.replace('</body>', '<script>document.querySelector("#lock-lab").addEventListener("click", () => location.reload());</script></body>');
const salt = randomBytes(16), iv = randomBytes(12), iterations = 600000;
const material = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(passcode), 'PBKDF2', false, ['deriveKey']);
const key = await webcrypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations, hash: 'SHA-256'}, material, {name: 'AES-GCM', length: 256}, false, ['encrypt']);
const encrypted = await webcrypto.subtle.encrypt({name: 'AES-GCM', iv}, key, new TextEncoder().encode(html));
const payload = JSON.stringify({salt: salt.toString('base64'), iv: iv.toString('base64'), iterations, ciphertext: Buffer.from(encrypted).toString('base64')});
const template = readFileSync(resolve(root, 'assets/partiii/gate.html'), 'utf8');
writeFileSync(resolve(root, 'partiii-2026-2027.html'), template.replace('PAYLOAD_PLACEHOLDER', payload));
console.log('Built encrypted PartIII page.');
