import { useCallback, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import { uuid } from 'expo';
import { ChatError, listChats, loadConversation, markRead, sendMessage, setBlock, type ChatContext, type ChatOperation, type Message } from './chatRepository';

type View = { chats: ChatContext[]; context: ChatContext | null; messages: Message[] };
const empty = (): View => ({ chats: [], context: null, messages: [] });
export function useChatFeed(client: SupabaseClient, who: string, booking?: string) {
  const [view, setView] = useState<View | null>(null), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false);
  const [readNotice, setReadNotice] = useState(''), [writeNotice, setWriteNotice] = useState(''), [connected, setConnected] = useState(false), [pending, setPending] = useState<ChatOperation | null>(null), [draft, setDraft] = useState('');
  const operation = useRef<ChatOperation | null>(null), writing = useRef(false), generation = useRef(0), active = useRef(false);
  const atBottom = useRef(true);
  const writeAbort = useRef<AbortController | null>(null), refreshRef = useRef<() => void>(() => {});
  useFocusEffect(useCallback(() => {
    let stopCurrent = () => {};
    function start() {
      stopCurrent(); const version = ++generation.current; active.current = true;
      let stopped = false, fetching = false, queued = false;
      let readAbort: AbortController | null = null;
      const channel = client.channel('sathchalo:user:' + who, { config: { private: true } });
      const current = () => !stopped && version === generation.current;
      const refresh = async () => {
        if (!current()) return;
        if (fetching) { queued = true; return; }
        fetching = true; setLoading(true); readAbort = new AbortController();
        const signal = readAbort.signal, timeout = setTimeout(() => readAbort?.abort(), 15000);
        try {
          const result: View = booking ? { chats: [], ...await loadConversation(client, who, booking, signal) } : { ...empty(), chats: await listChats(client, who, signal) };
          if (!current()) return;
          const op = operation.current;
          if (op && ((op.kind === 'send' && result.messages.some(m => m.mine && m.clientId === op.id && m.body === op.body.replace(/^ +| +$/g, '')))
            || (op.kind === 'block' && result.context?.blockedByYou === op.blocked))) {
            operation.current = null; setPending(null); setWriteNotice(''); if (op.kind === 'send') setDraft('');
          }
          setView(result); setReadNotice('');
          if (booking && atBottom.current && result.context && result.context.unread > 0 && result.messages.length) {
            await markRead(client, who, booking, result.messages[result.messages.length - 1]!.seq, signal);
          }
        } catch (error) {
          if (current()) { setView(null); setReadNotice(error instanceof ChatError ? error.message : 'Messages could not be loaded. Please refresh.'); }
        } finally {
          clearTimeout(timeout); fetching = false;
          if (current()) { setLoading(false); if (queued) { queued = false; void refresh(); } }
        }
      };
      refreshRef.current = () => { void refresh(); }; setView(null); setConnected(false); void refresh();
      channel.on('broadcast', { event: 'refresh' }, () => { void refresh(); });
      void client.auth.getSession().then(async result => {
        if (!current() || result.error || result.data.session?.user.id !== who) return;
        await client.realtime.setAuth(); if (!current()) return;
        channel.subscribe(status => { if (current()) { setConnected(status === 'SUBSCRIBED'); if (status === 'SUBSCRIBED') void refresh(); } });
      }).catch(() => { if (current()) setConnected(false); });
      // Hints contain no bodies. Polling also recovers missed hints, time-based
      // approval/departure changes, and a free-tier transport outage.
      const poll = setInterval(() => { void refresh(); }, 15000);
      stopCurrent = () => {
        stopped = true; active.current = false; generation.current++; clearInterval(poll);
        readAbort?.abort(); writeAbort.current?.abort(); writing.current = false; setBusy(false);
        void client.removeChannel(channel); setView(null); setConnected(false); setLoading(false);
        if (operation.current) { setPending(operation.current); setWriteNotice('The last action is unconfirmed. Check messages before retrying.'); }
        refreshRef.current = () => {};
      };
    }
    function stop() { stopCurrent(); }
    start();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') start(); else stop(); });
    const visibility = () => { if (document.visibilityState === 'visible') start(); else stop(); };
    const hide = () => stop();
    if (Platform.OS === 'web') { document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', hide); }
    return () => { stop(); listener.remove(); if (Platform.OS === 'web') { document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', hide); } };
  }, [client, who, booking]));

  async function execute(op: ChatOperation) {
    if (!booking || !active.current || writing.current) return;
    writing.current = true; operation.current = op; setPending(op); setBusy(true); setWriteNotice('');
    const version = generation.current, controller = new AbortController(); writeAbort.current = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      if (op.kind === 'send') await sendMessage(client, who, booking, op, controller.signal);
      else await setBlock(client, who, booking, op, controller.signal);
      if (active.current && generation.current === version) { operation.current = null; setPending(null); if (op.kind === 'send') setDraft(''); }
    } catch (error) {
      if (active.current && generation.current === version) {
        setWriteNotice(error instanceof ChatError ? error.message : 'This action is unconfirmed. Check messages.');
        if (error instanceof ChatError && !error.uncertain) { operation.current = null; setPending(null); }
        setView(null);
      }
    } finally {
      clearTimeout(timeout);
      if (generation.current === version) { writing.current = false; setBusy(false); writeAbort.current = null; refreshRef.current(); }
    }
  }
  return { view, loading, busy, notice: readNotice || writeNotice, connected, pending, draft, setDraft, refresh: () => refreshRef.current(),
    setAtBottom: (value: boolean) => { const previous = atBottom.current; atBottom.current = value; if (value && !previous) refreshRef.current(); },
    send: () => { if (!operation.current && draft.trim() && view?.context?.canSend) void execute({ kind: 'send', id: uuid.v4(), body: draft }); },
    block: (blocked: boolean) => { if (!operation.current) void execute({ kind: 'block', id: uuid.v4(), blocked }); },
    retry: () => { if (operation.current) void execute(operation.current); } };
}
