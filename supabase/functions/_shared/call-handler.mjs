import { readReviewJson, ReviewError } from './staff-review-handler.mjs';

const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const fields = {
  request: ['action', 'bookingId', 'operationId', 'kind'],
  respond: ['action', 'callId', 'operationId', 'accept'],
  end: ['action', 'callId', 'operationId'],
  join: ['action', 'callId'],
};
function parse(input) {
  const allowed = input && Object.hasOwn(fields, input.action) ? fields[input.action] : null;
  if (!allowed || Array.isArray(input) || Object.keys(input).length !== allowed.length
    || Object.keys(input).some(key => !allowed.includes(key))
    || !uuid(input.action === 'request' ? input.bookingId : input.callId)
    || (input.action !== 'join' && !uuid(input.operationId))
    || (input.action === 'request' && !['voice', 'video'].includes(input.kind))
    || (input.action === 'respond' && typeof input.accept !== 'boolean')) {
    throw new ReviewError(400, 'Check the call request.');
  }
  return input;
}
async function rpc(client, name, args) {
  const result = await client.rpc(name, args);
  if (result.error) {
    const code = result.error.code;
    throw new ReviewError(code === '42501' ? 403 : code === '54000' ? 429 : code === '55000' || code === '23505' ? 409 : 503,
      code === '54000' ? 'Calling is busy. Try again shortly.' : 'This call is unavailable. Refresh and try again.');
  }
  return result.data;
}
function headers(request, allowedOrigins) {
  const origin = request.headers.get('origin');
  if (origin && !allowedOrigins.includes(origin)) throw new ReviewError(403, 'This origin is unavailable.');
  return {
    'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
    vary: 'Origin', ...(origin ? { 'access-control-allow-origin': origin } : {}),
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
  };
}
export function createCallHandler({ admin, userClient, media, allowedOrigins = /** @type {string[]} */ ([]), now = Date.now,
  pause = ms => new Promise(resolve => setTimeout(resolve, ms)) }) {
  return async request => {
    let responseHeaders = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin' };
    try {
      responseHeaders = headers(request, allowedOrigins);
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: responseHeaders });
      if (request.method !== 'POST') throw new ReviewError(405, 'Use a call request.');
      const authorization = request.headers.get('authorization') ?? '';
      const match = /^Bearer ([^\s]+)$/.exec(authorization);
      if (!match || match[1].length > 8192) throw new ReviewError(401, 'Sign in again to continue.');
      const { data, error } = await admin.auth.getUser(match[1]);
      const account = data?.user;
      if (error || !uuid(account?.id) || account.is_anonymous === true || !account.email_confirmed_at) {
        throw new ReviewError(401, 'Sign in with your confirmed account.');
      }
      const input = parse(await readReviewJson(request, 1024));
      const client = userClient(match[1]);
      let result;
      if (input.action === 'request') {
        // Check booking authority before spending any provider request.
        let availability = await rpc(client, 'get_call_availability', { p_booking_id: input.bookingId });
        if (availability?.available !== true) {
          await rpc(admin, 'warm_call_worker', {});
          for (let attempt = 0; attempt < 6 && availability?.available !== true; attempt++) {
            await pause(1000);
            availability = await rpc(client, 'get_call_availability', { p_booking_id: input.bookingId });
          }
          if (availability?.available !== true) throw new ReviewError(503, 'Calling is temporarily unavailable.');
        }
        result = await rpc(client, 'request_call', {
          p_booking_id: input.bookingId, p_operation_id: input.operationId, p_kind: input.kind,
        });
      } else if (input.action === 'respond') {
        result = await rpc(client, 'respond_to_call', {
          p_call_id: input.callId, p_operation_id: input.operationId, p_accept: input.accept,
        });
      } else if (input.action === 'end') {
        result = await rpc(client, 'end_call', { p_call_id: input.callId, p_operation_id: input.operationId });
      } else {
        const ticket = await rpc(admin, 'prepare_call_ticket', { p_actor: account.id, p_call_id: input.callId });
        // Validate the narrow internal contract before handing anything to the SDK.
        if (!uuid(ticket?.ticketId) || ticket.callId !== input.callId || ticket.room !== 'sc-' + input.callId
          || !['p0', 'p1'].includes(ticket.identity) || !['voice', 'video'].includes(ticket.kind)
          || !Number.isFinite(Date.parse(ticket.expiresAt)) || Date.parse(ticket.expiresAt) <= now()) {
          throw new Error('Invalid admission contract');
        }
        await media.createRoom(ticket.room);
        const ttl = Math.min(20, Math.floor((Date.parse(ticket.expiresAt) - now()) / 1000));
        if (ttl < 2) throw new ReviewError(409, 'Reconnect to the call.');
        const token = await media.sign(ticket.room, ticket.identity, ticket.kind, ttl);
        if (await rpc(admin, 'confirm_call_ticket', { p_actor: account.id, p_ticket_id: ticket.ticketId }) !== true) {
          throw new ReviewError(409, 'This call has ended.');
        }
        result = { callId: input.callId, url: media.publicUrl, token, expiresAt: ticket.expiresAt };
      }
      return new Response(JSON.stringify(result), { headers: responseHeaders });
    } catch (error) {
      const known = error instanceof ReviewError;
      return new Response(JSON.stringify({ error: known ? error.message : 'Calling is temporarily unavailable.' }), {
        status: known ? error.status : 503, headers: responseHeaders,
      });
    }
  };
}

export function createCallWorker({ admin, media }) {
  return async request => {
    const responseHeaders = { 'content-type': 'application/json', 'cache-control': 'no-store' };
    let lease = null, key = null;
    try {
      if (request.method !== 'POST' || request.headers.has('origin')) throw new ReviewError(403, 'Worker authorization required.');
      key = request.headers.get('x-call-worker-key');
      if (!key || !/^[a-f0-9]{64}$/.test(key)) throw new ReviewError(403, 'Worker authorization required.');
      const work = await rpc(admin, 'claim_call_work', { p_key: key });
      if (!work || !Array.isArray(work.jobs) || work.jobs.length > 2) throw new Error('Invalid work contract');
      if (work.lease == null) return new Response('{"busy":true}', { status: 202, headers: responseHeaders });
      if (!uuid(work.lease)) throw new Error('Invalid lease');
      lease = work.lease;
      await media.ping();
      for (const job of work.jobs) {
        if (!uuid(job.callId) || job.room !== 'sc-' + job.callId || typeof job.cleanup !== 'boolean'
          || (job.cleanup && !/^[1-9][0-9]{0,15}$/.test(job.revision))) throw new Error('Invalid job');
        let present = null;
        if (job.cleanup) await media.removeRoom(job.room);
        else present = await media.participants(job.room);
        const recorded = await rpc(admin, 'record_call_work', {
          p_key: key, p_lease: lease, p_call_id: job.callId,
          p_revision: job.cleanup ? job.revision : null, p_present: present,
        });
        if (recorded !== true) throw new Error('Work state changed');
      }
      if (await rpc(admin, 'finish_call_work', { p_key: key, p_lease: lease, p_success: true }) !== true) throw new Error('Lease expired');
      lease = null;
      return new Response(JSON.stringify({ checked: work.jobs.length }), { headers: responseHeaders });
    } catch (error) {
      if (lease && key) await rpc(admin, 'finish_call_work', { p_key: key, p_lease: lease, p_success: false }).catch(() => {});
      return new Response('{"error":"Worker unavailable."}', { status: error instanceof ReviewError ? error.status : 503, headers: responseHeaders });
    }
  };
}
