type Context = { next(): Promise<Response> };

const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };

export default async function studioAssets(request: Request, context: Context) {
  const cookie = request.headers.get('Cookie')?.split(';').map(value => value.trim())
    .find(value => value.startsWith('reflaxel_studio_session='));
  if (!cookie) {
    return new Response(null, { status: 401, headers });
  }
  try {
    const session = await fetch(new URL('/api/management/rebites/session', request.url), {
      headers: { Cookie: cookie },
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    });
    if (!session.ok || (await session.json()).authenticated !== true) {
      return new Response(null, { status: 401, headers });
    }
    const asset = await context.next();
    const responseHeaders = new Headers(asset.headers);
    for (const [name, value] of Object.entries(headers)) responseHeaders.set(name, value);
    return new Response(asset.body, { status: asset.status, statusText: asset.statusText, headers: responseHeaders });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
