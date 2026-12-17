import { AccessToken, RoomServiceClient, TrackSource } from 'livekit-server-sdk';

export function createCallMedia() {
  const url = new URL(Deno.env.get('LIVEKIT_URL') ?? '');
  if (url.protocol !== 'wss:' || !url.hostname.endsWith('.livekit.cloud') || url.username || url.password
    || url.port || url.pathname !== '/' || url.search || url.hash) throw new Error('Invalid media configuration');
  const key = Deno.env.get('LIVEKIT_API_KEY')!;
  const secret = Deno.env.get('LIVEKIT_API_SECRET')!;
  const service = new RoomServiceClient('https://' + url.hostname, key, secret, { requestTimeout: 1.5, failover: false });
  // Room creation may pay the provider's cold connection cost. Give this one
  // admission request bounded headroom inside the existing 20-second ticket;
  // do not extend the cleanup worker's per-request budget or retry admission.
  const admission = new RoomServiceClient('https://' + url.hostname, key, secret, { requestTimeout: 4, failover: false });
  return {
    publicUrl: 'wss://' + url.hostname,
    ping: async () => { await service.listRooms(['sc-health']); },
    createRoom: async (room: string) => {
      const result = await admission.createRoom({ name: room, maxParticipants: 2, emptyTimeout: 20, departureTimeout: 15, agents: [] });
      if (result.name !== room || result.maxParticipants !== 2) throw new Error('Invalid room configuration');
    },
    sign: async (room: string, identity: string, kind: string, ttl: number) => {
      if (!/^sc-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(room)
        || !['p0', 'p1'].includes(identity) || !['voice', 'video'].includes(kind)
        || !Number.isInteger(ttl) || ttl < 2 || ttl > 20) throw new Error('Invalid media grant');
      const token = new AccessToken(key, secret, { identity, ttl });
      token.addGrant({
        roomJoin: true, room, canSubscribe: true, canPublish: true, canPublishData: false,
        canPublishSources: kind === 'video' ? [TrackSource.MICROPHONE, TrackSource.CAMERA] : [TrackSource.MICROPHONE],
        canUpdateOwnMetadata: false,
      });
      return await token.toJwt();
    },
    participants: async (room: string) => {
      try {
        const participants = await service.listParticipants(room);
        const identities = participants.map(p => p.identity);
        if (identities.length > 2 || identities.some(id => !['p0', 'p1'].includes(id))) throw new Error('Unexpected participant');
        return identities;
      } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && error.code === 'not_found') return [];
        throw error;
      }
    },
    removeRoom: async (room: string) => {
      // Explicit cutoff also revokes absent participants. Repeat for twelve
      // minutes to cover the provider's automatically refreshed ten-minute JWTs.
      const revokeTokenTs = BigInt(Math.floor(Date.now() / 1000) + 45);
      await Promise.all(['p0', 'p1'].map(identity => service.removeParticipant(room, identity, { revokeTokenTs })));
      try { await service.deleteRoom(room); }
      catch (error) {
        if (!(error && typeof error === 'object' && 'code' in error && error.code === 'not_found')) throw error;
      }
    },
  };
}
