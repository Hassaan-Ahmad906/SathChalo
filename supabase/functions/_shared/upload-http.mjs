export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export async function boundedForm(request, limit = 2600000) {
  if (!request.headers.get('content-type')?.startsWith('multipart/form-data;')) throw new HttpError(415, 'Use a photo upload form.');
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > limit)) throw new HttpError(413, 'The upload is too large.');
  if (!request.body) throw new HttpError(400, 'Add the required documents.');
  const reader = request.body.getReader(), parts = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) throw new HttpError(413, 'The upload is too large.');
      parts.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  try { return await new Response(new Blob(parts), { headers: { 'content-type': request.headers.get('content-type') } }).formData(); }
  catch { throw new HttpError(400, 'The upload form is invalid.'); }
}
