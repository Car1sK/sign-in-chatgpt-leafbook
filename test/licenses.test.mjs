import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = async name =>
  (await readFile(new URL('../' + name, import.meta.url), 'utf8'))
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .trimEnd();

test('download contains the actual nested licenses of the bundled OpenAI client', async () => {
  const { version } = JSON.parse(await read('package.json'));
  const binary = (await read('download/sign-in-chatgpt-leafbook-' + version + '.sb-login')).replace(/^\/\/ ?/gm, '');
  const inventory = JSON.parse(await read('docs/runtime-dependencies.json'));
  const generated = await read('docs/runtime-notices.txt');
  const sdk = inventory.find(entry => entry.name === 'openai');
  for (const [prefix, name] of [
    ['internal/qs', 'LICENSE.md'],
    ['_vendor/partial-json-parser', 'LICENSE'],
  ]) {
    const source = 'src/' + prefix + '/' + name;
    const upstream = await read('node_modules/openai/' + source);
    assert.ok(upstream.includes('Copyright'));
    assert.ok(sdk.notices.includes(source), source);
    assert.ok(generated.includes(upstream), prefix + ' missing from notices');
    assert.ok(binary.includes(upstream), prefix + ' missing in download');
  }
  // The package contains a third license, but tree shaking excludes this implementation.
  if (!binary.includes('node_modules/openai/_vendor/zod-to-json-schema/')) {
    assert.ok(!sdk.notices.includes('src/_vendor/zod-to-json-schema/LICENSE'));
  }
});
