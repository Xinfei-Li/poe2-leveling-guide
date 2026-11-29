import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../worker.ts';

test('guide preview environment isolates headers, robots.txt and wrangler.json routes', async () => {
  const env = {
    APP_ENV: 'preview',
    ASSETS: { fetch: async (req) => new Response(new URL(req.url).pathname) },
  };
  const page = await worker.fetch(new Request('https://preview.poe2.page/poe2_leveling_guide.html'), env);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(page.headers.get('x-poe2-environment'), 'preview');

  const robots = await worker.fetch(new Request('https://preview.poe2.page/robots.txt'), env);
  assert.equal(await robots.text(), 'User-agent: *\nDisallow: /\n');

  const cfg = JSON.parse(readFileSync(new URL('../wrangler.json', import.meta.url), 'utf8'));
  assert.equal(cfg.preview_urls, false);
  assert.ok(cfg.env?.preview, 'env.preview must exist');
  assert.notEqual(cfg.env.preview.name, cfg.name);
  assert.equal(cfg.env.preview.vars.APP_ENV, 'preview');
  assert.equal(cfg.env.preview.routes.length, cfg.routes.length);
  assert.ok(cfg.env.preview.routes.every((r) => r.pattern.startsWith('preview.poe2.page/')));
});
