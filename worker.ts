interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  APP_ENV?: 'preview';
}

/**
 * Exact pathname allowlist.
 * Cloudflare Worker Routes require trailing '*' to match query strings ('?v=...'),
 * so this Worker strictly rejects any similar-prefix path outside this allowlist with 404.
 */
const ALLOWED_EXACT_PATHS = new Set<string>([
  '/LICENSE',
  '/assets/analytics.js',
  '/assets/base.css',
  '/assets/checklist.css',
  '/assets/crafting-navigation.js',
  '/assets/crafting.css',
  '/assets/endgame.css',
  '/assets/guide-config.js',
  '/assets/guide-content.css',
  '/assets/leveling-hub.css',
  '/assets/progress.js',
  '/assets/support-widget.css',
  '/assets/theme-init.js',
  '/assets/theme.js',
  '/img/card-crafting.jpg',
  '/img/card-endgame.jpg',
  '/img/card-leveling.jpg',
  '/og-image.png',
  '/poe2_act1_guide.html',
  '/poe2_act2_guide.html',
  '/poe2_act3_guide.html',
  '/poe2_act4_guide.html',
  '/poe2_crafting_codex.html',
  '/poe2_endgame_guide.html',
  '/poe2_interludes_guide.html',
  '/poe2_leveling_guide.html',
  '/robots.txt',
  '/sitemap.xml',
]);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const isPreview = env?.APP_ENV === 'preview';
    const url = new URL(request.url);
    const p = url.pathname;

    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response('Method not allowed', {
        status: 405,
        headers: { Allow: 'GET, HEAD' },
      });
    }

    let response: Response;
    if (isPreview && p === '/robots.txt') {
      response = new Response('User-agent: *\nDisallow: /\n', {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    } else if (p === '/' || p === '/index.html') {
      url.pathname = '/poe2_leveling_guide.html';
      response = await env.ASSETS.fetch(new Request(url, request));
    } else if (ALLOWED_EXACT_PATHS.has(p)) {
      response = await env.ASSETS.fetch(request);
    } else {
      response = new Response('Not found', { status: 404 });
    }

    if (!isPreview) return response;
    const previewResponse = new Response(response.body, response);
    previewResponse.headers.set('X-Robots-Tag', 'noindex, nofollow');
    previewResponse.headers.set('X-Poe2-Environment', 'preview');
    return previewResponse;
  },
};
