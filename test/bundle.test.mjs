import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('self-contained download starts without any application, credentials or network', async t => {
  const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url),'utf8'));
  const bytes = await readFile(new URL('../download/sign-in-chatgpt-leafbook-' + version + '.sb-login', import.meta.url));
  const digest = (await readFile(new URL('../download/SHA256SUMS', import.meta.url), 'utf8')).split(' ')[0];
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
  const text = bytes.toString('utf8');
  for (const notice of ['NONCOMMERCIAL LICENSE','Blue Oak Model License','Apache License','Modified for LeafBook','Source and notices: https://github.com/Car1sK/sign-in-chatgpt-leafbook']) {
    assert.ok(text.includes(notice), notice);
  }
  t.mock.method(globalThis,'fetch', () => { throw new Error('No network permitted'); });
  const mod = await import('data:text/javascript;base64,' + bytes.toString('base64')).catch(error => {
    throw Error(error.message.slice(0,150));
  });
  for (const key of ['createChatGPT','ChatGPTError','streamResponse']) assert.equal(typeof mod[key],'function');
  const dir = await mkdtemp(join(tmpdir(),'sb-component-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const config = { appName:'Test', appId:'study-book', redirectPort:0, storageDir:dir,
    credentialEncryption:{id:'test',isAvailable:()=>true,encrypt:()=>assert.fail(),decrypt:()=>assert.fail()},
    openBrowser:()=>assert.fail() };
  const first = mod.createChatGPT(config);
  const second = mod.createChatGPT(config);
  const [info,profiles]=await Promise.all([first.getSession(),second.listProfiles()]);
  assert.equal(info.status,'disconnected');
  assert.deepEqual(profiles,[]);
  assert.equal(globalThis.fetch.mock.callCount(),0);
});

test('both setup guides point to this release and its original download', async () => {
  const {version} = JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
  const guide = await readFile(new URL('../README.md',import.meta.url),'utf8');
  const links = [...guide.matchAll(/\]\((download\/[^)]+\.sb-login)\)/g)].map(match => match[1]);
  const current = 'download/sign-in-chatgpt-leafbook-' + version + '.sb-login';
  assert.deepEqual(links, [current,current]);
  assert.ok(guide.includes('Download raw file'));
});
