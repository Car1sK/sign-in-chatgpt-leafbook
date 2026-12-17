// LeafBook integration. This download and our changes to the devkit use the license in LICENSE.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = file => readFileSync(resolve(root, file), 'utf8').replaceAll('\r\n', '\n');
const json = file => JSON.parse(read(file));
const pkg = json('package.json');
const lock = json('package-lock.json');
const filename = 'sign-in-chatgpt-leafbook-' + pkg.version + '.sb-login';
const verify = process.argv.includes('--check');
function publish(file, content) {
  const dest = resolve(root, file);
  if (verify) {
    assert.ok(readFileSync(dest).equals(Buffer.from(content)), 'Rebuild and review ' + file);
    return;
  }
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content);
}
const changes = [
  'LeafBook ChatGPT component ' + pkg.version,
  'Derived from the OpenAI Sign-in with ChatGPT Devkit, commit 0a36fefeb913055c8c7a1a29b63d82b96b2e841a.',
  'Modified for LeafBook: check the selected profile at credential read time, support search sources,',
  'usage reporting, idle timeouts and partial responses. The original devkit license applies to these changes.',
  'Source and notices: https://github.com/Car1sK/sign-in-chatgpt-leafbook',
];
for (const name of ['src/index.ts', 'src/types.ts', 'src/responses.ts', 'test/storage.test.mjs']) {
  assert.match(read('packages/local/' + name), /^\/\/ Modified for LeafBook:/);
}
const { outputFiles, metafile } = await build({
  absWorkingDir: root,
  stdin: { contents: "export * from './packages/local/src/index.ts'; export { streamResponse } from './packages/local/src/responses.ts';",
    sourcefile: 'entry.ts', resolveDir: root },
  platform: 'node', target: 'node24', format: 'esm', bundle: true, write: false, metafile: true,
  charset: 'utf8', legalComments: 'inline', treeShaking: true,
  banner: { js: "import { createRequire as __kitRequire } from 'node:module'; const require = __kitRequire(process.execPath);" },
});
for (const output of Object.values(metafile.outputs)) {
  for (const item of output.imports) assert.ok(item.external && isBuiltin(item.path), 'Unexpected runtime import ' + item.path);
}
// A package may contain other libraries. Follow only the modules that contribute
// bytes, including their JS-to-src mirrors, so unused SDK features stay out.
const contributingFiles = new Set();
for (const output of Object.values(metafile.outputs)) {
  for (const [file, info] of Object.entries(output.inputs)) {
    if (info.bytesInOutput > 0 && file.startsWith('node_modules/')) contributingFiles.add(file);
  }
}

function licenseFiles(dir) {
  const directories = new Set(['']);
  for (const file of contributingFiles) {
    if (!file.startsWith(dir + '/')) continue;
    const parts = file.slice(dir.length+1).split('/').slice(0,-1);
    assert(parts.every(part => part && part !== '.' && part !== '..' && !part.includes('\\')));
    for (let i=1; i<=parts.length; i++) {
      const parent=parts.slice(0,i).join('/');
      directories.add(parent);
      if (parts[0] !== 'src') directories.add('src/' + parent);
    }
  }
  const list = [];
  for (const folder of directories) {
    const path=resolve(root, dir, folder);
    if (!lstatSync(path,{throwIfNoEntry:false})?.isDirectory()) continue;
    for (const item of readdirSync(path,{withFileTypes:true})) {
      if(item.isFile() && /^(?:licen[cs]e|copying|notice|third[-_ ]?party|copyright)/i.test(item.name)) {
        list.push(folder ? folder + '/' + item.name : item.name);
      }
    }
  }
  assert.ok(list.some(file=>!file.includes('/')), 'Missing top-level notice for ' + dir);
  return list.sort();
}

const inventory = [];
const notices = ['Third-party packages supplied with this component', ''];
const pins = Object.entries(lock.packages).filter(([key, p]) => key.startsWith('node_modules/') && !p.link && !p.dev);
for (const file of Object.keys(metafile.inputs)) {
  if (!file.startsWith('node_modules/')) continue;
  assert.ok(pins.some(([dir]) => file.startsWith(dir + '/')), 'Unrecorded bundle dependency: ' + file);
}
for (const [dir, pin] of pins) {
  assert.match(dir, /^node_modules\/(?:@[\w.-]+\/)?[\w.-]+$/);
  const {name, version, license} = json(dir + '/package.json');
  assert.deepEqual([name, version, license], [dir.slice(13), pin.version, pin.license]);
  assert.match(pin.integrity, /^sha512-/);
  const files = licenseFiles(dir);
  inventory.push({ name, version, license, source: pin.resolved, integrity: pin.integrity, notices: files });
  for (const file of files) notices.push('=== ' + name + '@' + version + ' / ' + file + ' ===', '', read(dir + '/' + file).trimEnd(), '');
}
const text = notices.join('\n').replace(/[ \t]+$/gm, '') + '\n';
publish('docs/runtime-notices.txt', text);
publish('docs/runtime-dependencies.json', JSON.stringify(inventory,null,2) + '\n');
// Keep the original notices as well as the current component's actual dependency licenses.
const preamble = [...changes, '', read('LICENSE'), text, 'Unmodified upstream notices follow.', read('THIRD_PARTY_NOTICES.md')].join('\n')
  .split(/[\n\r\u2028\u2029]/).map(line => '// ' + line).join('\n');
const download = Buffer.from(preamble + '\n' + outputFiles[0].text);
const hash = createHash('sha256').update(download).digest('hex');
publish('download/' + filename, download);
publish('download/SHA256SUMS', hash + '  ' + filename + '\n');
console.log('Verified component', filename, download.length, hash);
