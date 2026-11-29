interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  APP_ENV?: 'preview';
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const isPreview = env?.APP_ENV === 'preview';
    const url = new URL(request.url);
    let response: Response;
    if (isPreview && url.pathname === '/robots.txt') {
      response = new Response('User-agent: *\nDisallow: /\n', {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    } else if (url.pathname === '/' || url.pathname === '/index.html') {
      url.pathname = '/poe2_leveling_guide.html';
      response = await env.ASSETS.fetch(new Request(url, request));
    } else {
      response = await env.ASSETS.fetch(request);
    }
    if (!isPreview) return response;
    const previewResponse = new Response(response.body, response);
    previewResponse.headers.set('X-Robots-Tag', 'noindex, nofollow');
    previewResponse.headers.set('X-Poe2-Environment', 'preview');
    return previewResponse;
  },
};
