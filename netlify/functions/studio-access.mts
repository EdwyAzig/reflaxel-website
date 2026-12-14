import { createRebitesManagementHandler } from '../../server/rebites-management.mjs';

const handle = createRebitesManagementHandler();
export default function studioAccess(request: Request) {
  if (['deploy-preview', 'branch-deploy'].includes(process.env.CONTEXT ?? '')) {
    const checking = request.method === 'GET' && new URL(request.url).pathname.endsWith('/session');
    return Response.json({ configured: false, authenticated: false }, { status: checking ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
  }
  return handle(request);
}

export const config = { path: '/api/management/rebites/*' };
