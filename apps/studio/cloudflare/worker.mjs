export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      console.log(
        JSON.stringify({
          level: 'info',
          event: 'health_check',
          method: request.method,
          pathname: url.pathname,
        }),
      );
      return Response.json(
        { ok: true, service: 'vespra-canvas', runtime: 'cloudflare-workers' },
        { headers: { 'Cache-Control': 'no-store' } },
      );
    }

    try {
      return await env.ASSETS.fetch(request);
    } catch (error) {
      console.error(
        JSON.stringify({
          level: 'error',
          event: 'asset_fetch_failed',
          pathname: url.pathname,
          message: error instanceof Error ? error.message : 'unknown_error',
        }),
      );
      return Response.json({ ok: false, error: 'internal_error' }, { status: 500 });
    }
  },
};
