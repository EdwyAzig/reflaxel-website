const DEBUG_ENDPOINT = 'http://127.0.0.1:7709/ingest/34344774-7748-42bf-b545-8b53c04ab74e';
const SESSION_ID = '028736';

export function perfLog(
  location: string,
  message: string,
  data: Record<string, unknown> = {},
  hypothesisId?: string,
): void {
  // #region agent log
  fetch(DEBUG_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': SESSION_ID },
    body: JSON.stringify({
      sessionId: SESSION_ID,
      location,
      message,
      data,
      hypothesisId,
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
}
