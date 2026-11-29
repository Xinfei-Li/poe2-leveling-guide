import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../worker.ts';

test('guide wrangler.json uses production routes with trailing wildcards and no preview environment', async () => {
  const cfg = JSON.parse(readFileSync(new URL('../wrangler.json', import.meta.url), 'utf8'));
  assert.equal(cfg.preview_urls, false);
  assert.equal(cfg.env?.preview, undefined);
  assert.ok(cfg.routes.length > 0);
  for (const r of cfg.routes) {
    assert.ok(r.pattern.endsWith('*'), `route must end with * to match query strings: ${r.pattern}`);
    assert.ok(!r.pattern.includes('?'), `route must not contain ?: ${r.pattern}`);
    assert.ok(r.pattern.startsWith('poe2.page/'), `route must target poe2.page: ${r.pattern}`);
  }
});

test('guide worker serves allowlisted HTML/CSS/JS/img with and without query strings and rejects similar-prefix illegal paths', async () => {
  const fetched = [];
  const env = {
    ASSETS: {
      fetch: async (req) => {
        const u = new URL(req.url);
        fetched.push(u.pathname + u.search);
        return new Response(u.pathname);
      },
    },
  };

  for (const okPath of [
    '/poe2_leveling_guide.html',
    '/poe2_leveling_guide.html?source=bookmark',
    '/poe2_act1_guide.html?v=2',
    '/poe2_crafting_codex.html?tab=essences',
    '/assets/base.css',
    '/assets/base.css?v=2',
    '/assets/progress.js?v=3',
    '/assets/guide-config.js?t=1',
    '/img/card-leveling.jpg',
    '/img/card-leveling.jpg?v=1',
    '/og-image.png',
    '/og-image.png?v=1',
  ]) {
    const res = await worker.fetch(new Request('https://poe2.page' + okPath), env);
    assert.equal(res.status, 200, okPath);
  }

  const fetchedBeforeIllegal = fetched.length;
  for (const illegal of [
    '/poe2_leveling_guide.html.bak',
    '/poe2_leveling_guide.html-extra',
    '/assets/base.css.map',
    '/assets/base.css2',
    '/assets/progress.js.bak',
    '/assets/home/Home-abc.js',
    '/og-image.png.bak',
    '/img/unknown.jpg',
    '/admin',
    '/api/navigation/catalog',
  ]) {
    const res = await worker.fetch(new Request('https://poe2.page' + illegal), env);
    assert.equal(res.status, 404, illegal);
    const resQ = await worker.fetch(new Request('https://poe2.page' + illegal + '?v=1'), env);
    assert.equal(resQ.status, 404, illegal + '?v=1');
  }
  assert.equal(fetched.length, fetchedBeforeIllegal, 'illegal paths must never touch ASSETS');

  const postRes = await worker.fetch(
    new Request('https://poe2.page/poe2_leveling_guide.html', { method: 'POST' }),
    env,
  );
  assert.equal(postRes.status, 405);
});
