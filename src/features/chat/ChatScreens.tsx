import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import type { SupabaseClient } from '@supabase/supabase-js';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Flag from 'lucide-react-native/icons/flag';
import Send from 'lucide-react-native/icons/send';
import ShieldBan from 'lucide-react-native/icons/shield-ban';
import Route from 'lucide-react-native/icons/route';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { DetailSheet } from '@/components/DetailSheet';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FormCard } from '@/components/FormCard';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { typography } from '@/theme/tokens';
import { elevation } from '@/theme/elevation';
import { type Message } from './chatRepository';
import { useChatFeed } from './useChatFeed';
import { CallActions } from '@/features/calls/CallActions';

export function ChatScreen({ booking }: { booking?: string }) {
  const { ready, account, client } = useAuth();
  if (!ready) return <Screen title="Messages"><ActivityIndicator accessibilityLabel="Loading account" /></Screen>;
  if (!account) return <Redirect href="/sign-in" />;
  if (!client) return <Screen title="Messages"><AppText>Messages are temporarily unavailable.</AppText></Screen>;
  return <ChatContent key={account.id + ':' + (booking ?? 'inbox')} client={client} who={account.id} booking={booking} />;
}
const clock = (value: string) => new Date(value).toLocaleTimeString('en-PK', { timeZone: 'Asia/Karachi', hour: 'numeric', minute: '2-digit' });
const day = (value: string) => new Date(value).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short' });
const when = (value: string) => new Date(value).toLocaleString('en-PK', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
function ChatContent({ client, who, booking }: { client: SupabaseClient; who: string; booking?: string }) {
  const router = useRouter(), { colors } = useTheme(), feed = useChatFeed(client, who, booking);
  const [confirmBlock, setConfirmBlock] = useState(false), [details, setDetails] = useState(false), list = useRef<FlatList<Message>>(null), bottom = useRef(true);
  const context = feed.view?.context;
  const notice = !!feed.notice && <AppText accessibilityRole="alert" tone="red">{feed.notice}</AppText>;
  const controls = <View style={styles.tools}>
    {feed.loading && !feed.view && <ActivityIndicator accessibilityLabel="Loading messages" color={colors.brand} />}
    <View accessible accessibilityLabel={feed.connected ? 'Messages connected' : 'Messages reconnecting'} style={[styles.dot, { backgroundColor: feed.connected ? colors.brand : colors.muted }]} />
    <IconButton icon={RefreshCw} label="Refresh messages" disabled={feed.loading} onPress={feed.refresh} />
  </View>;
  if (booking === undefined) return <Screen title="Messages" testID="screen-inbox" onBack={() => router.dismissTo('/home')} headerAction={controls}>
    {notice}
    {feed.view?.chats.length === 0 && <FormCard><MessageCircle size={32} color={colors.brandDark} aria-hidden /><AppText variant="heading">Your travel conversations</AppText><AppText tone="muted">Your ride conversations appear here.</AppText><Button label="Find a ride" onPress={() => router.push('/rides')} /></FormCard>}
    {feed.view?.chats.map(chat => <Pressable key={chat.bookingId} accessibilityRole="button" accessibilityLabel={'Conversation with ' + chat.displayName + (chat.unread ? ', ' + chat.unread + ' unread' : '')} onPress={() => router.push({ pathname: '/chat/[booking]', params: { booking: chat.bookingId } })}
      style={({ pressed }) => [styles.thread, elevation.card, { backgroundColor: colors.surface, borderColor: colors.line, opacity: pressed ? 0.75 : 1 }]}>
      <View style={[styles.avatar, { backgroundColor: colors.tint }]}><AppText variant="heading" tone="brandDark">{chat.displayName.slice(0, 1).toUpperCase()}</AppText></View>
      <View style={styles.copy}><View style={styles.threadHeading}><AppText variant="label" numberOfLines={1} style={styles.fill}>{chat.displayName}</AppText>{chat.lastAt && <AppText tone="muted" style={styles.timestamp}>{new Date(chat.lastAt).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi' }) === new Date().toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi' }) ? clock(chat.lastAt) : day(chat.lastAt)}</AppText>}</View><View style={styles.threadHeading}><AppText numberOfLines={1} tone="muted" style={styles.preview}>{chat.lastBody ?? chat.destination}</AppText>{chat.unread > 0 && <View style={[styles.unread, { backgroundColor: colors.brand }]}><AppText style={styles.badgeText} tone="onBrand">{chat.unread}</AppText></View>}</View></View>
    </Pressable>)}
    {!feed.view && !feed.loading && <Button label="Check approval requests" kind="secondary" onPress={() => router.push('/requests')} />}
  </Screen>;

  const readOnly = context?.reason === 'blocked' ? 'Messaging is blocked. Previous messages remain available.' : context?.reason === 'driving' ? 'Messaging is paused while you are driving.'
    : context?.reason === 'closed' ? 'This trip is closed. You can read previous messages.' : 'Messaging needs current approval and an active booking.';
  const disabled = !context?.canSend || feed.busy || !!feed.pending;
  return <Screen title={context?.displayName ?? 'Conversation'} testID="screen-conversation" scrollable={false} appearance={false} onBack={() => router.dismissTo('/inbox')}
    headerAction={context && <CallActions client={client} who={who} booking={booking} canSend={context.canSend} />} footer={
    <View style={styles.stack}>
      {notice}
      {feed.pending && !feed.busy && <><AppText tone="muted">{feed.pending.kind === 'send' ? 'Your message may not have sent. Check before retrying.' : 'This change is not confirmed. Check before retrying.'}</AppText><Button label="Check last action" kind="secondary" onPress={feed.refresh} disabled={feed.loading} />
        <Button label={feed.pending.kind === 'send' ? 'Retry message' : 'Retry change'} kind="ghost" disabled={feed.loading} onPress={feed.retry} /></>}
      {context && !context.canSend && <AppText tone="muted">{readOnly}</AppText>}
      {context?.canSend && <View style={[styles.composer, { borderColor: colors.line, backgroundColor: colors.surface }]}>
        <TextInput accessibilityLabel="Message" placeholder="Message" placeholderTextColor={colors.muted} value={feed.draft} onChangeText={feed.setDraft} maxLength={2000} multiline editable={!disabled}
          style={[styles.input, { color: colors.ink }]} />
        <View style={[styles.send, { backgroundColor: disabled || !feed.draft.trim() ? colors.line : colors.tint }]}><IconButton icon={Send} label="Send message" disabled={disabled || !feed.draft.trim()} onPress={feed.send} /></View>
      </View>}
      {feed.busy && <ActivityIndicator accessibilityLabel="Saving chat action" color={colors.brand} />}
    </View>
  }>
    {context && <View style={styles.details}>
      <Pressable accessibilityRole="button" accessibilityLabel="Trip details" onPress={() => setDetails(true)} style={({ pressed }) => [styles.tripCard, { backgroundColor: colors.tint, opacity: pressed ? 0.8 : 1 }]}>
        <View style={styles.routeIcon}><Route size={20} color={colors.brandDark} aria-hidden /></View><View style={styles.fill}><AppText numberOfLines={1} variant="caption" tone="muted">Trip details</AppText><AppText numberOfLines={1} variant="label" tone="brandDark">{context.origin} → {context.destination}</AppText></View><ChevronRight size={20} color={colors.brandDark} aria-hidden />
      </Pressable>
      {context.role === 'driver' && <AppText variant="caption" tone="muted">Pull over before interacting.</AppText>}
      <DetailSheet open={details} title="Conversation details" close={() => { setDetails(false); setConfirmBlock(false); }}>
        <AppText variant="title">{context.displayName}</AppText><FormCard><AppText variant="caption" tone="muted">Your shared trip</AppText><AppText variant="heading">{context.origin} → {context.destination}</AppText></FormCard>
        <View style={styles.tools}>{controls}<View style={styles.fill} /><IconButton icon={Flag} label="Trip feedback and report" disabled={feed.busy || !!feed.pending || context.reason === 'driving'} onPress={() => { setDetails(false); router.push({ pathname: '/feedback/[booking]', params: { booking } }); }} />
          <IconButton icon={ShieldBan} label={context.blockedByYou ? 'Unblock this person' : 'Block this person'} disabled={feed.busy || !!feed.pending} onPress={() => setConfirmBlock(v => !v)} /></View>
        {confirmBlock && <FormCard><AppText variant="heading">{context.blockedByYou ? 'Unblock this person?' : 'Block this person?'}</AppText><AppText>Blocking stops new messages in both directions. Your booking stays unchanged.</AppText><Button label={context.blockedByYou ? 'Confirm unblock' : 'Confirm block'} disabled={feed.busy || !!feed.pending} onPress={() => { setConfirmBlock(false); setDetails(false); feed.block(!context.blockedByYou); }} /><Button label="Keep conversation" kind="ghost" onPress={() => { setConfirmBlock(false); setDetails(false); }} /></FormCard>}
      </DetailSheet>
    </View>}
    <FlatList style={styles.fill} ref={list} data={feed.view?.messages ?? []} keyExtractor={item => item.id} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.messages}
      onScroll={event => { const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent; const value = contentSize.height - contentOffset.y - layoutMeasurement.height < 60; bottom.current = value; feed.setAtBottom(value); }} scrollEventThrottle={100}
      onContentSizeChange={() => { if (bottom.current) list.current?.scrollToEnd({ animated: false }); }}
      ListEmptyComponent={feed.view ? <AppText tone="muted">No messages yet.</AppText> : feed.loading ? <ActivityIndicator accessibilityLabel="Loading conversation" color={colors.brand} /> : undefined}
      renderItem={({ item }) => <View style={[styles.bubble, { alignSelf: item.mine ? 'flex-end' : 'flex-start', backgroundColor: item.mine ? colors.brand : colors.surface }]}>
        <AppText tone={item.mine ? 'onBrand' : 'ink'} selectable>{item.body}</AppText><AppText accessibilityLabel={when(item.createdAt)} tone={item.mine ? 'onBrand' : 'muted'} style={styles.messageTime}>{clock(item.createdAt)}</AppText>
      </View>} />
  </Screen>;
}
const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 }, copy: { flex: 1, minWidth: 0, gap: 6 }, tools: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 48 }, dot: { width: 8, height: 8, borderRadius: 4 },
  threadHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timestamp: { fontSize: 12, lineHeight: 18, flexShrink: 0 }, preview: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 20 },
  secondary: { fontSize: 14, lineHeight: 20 }, messageTime: { fontSize: 12, lineHeight: 18, alignSelf: 'flex-end', opacity: 0.85 }, badgeText: { fontSize: 12, lineHeight: 18, fontFamily: 'Inter_600SemiBold' },
  stack: { gap: 8 },
  thread: { borderRadius: 16, borderWidth: 1, padding: 12, gap: 12, flexDirection: 'row', alignItems: 'center', minHeight: 72 }, avatar: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tripCard: { minHeight: 64, padding: 10, gap: 10, borderRadius: 16, flexDirection: 'row', alignItems: 'center' }, routeIcon: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  unread: { minWidth: 24, minHeight: 24, paddingHorizontal: 6, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, details: { paddingHorizontal: 24, gap: 8, paddingBottom: 12 },
  messages: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 16, gap: 12, flexGrow: 1 }, bubble: { maxWidth: '88%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, gap: 4 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', padding: 6, gap: 8, borderRadius: 20, borderWidth: 1 },
  input: { ...typography.body, fontSize: 16, flex: 1, minWidth: 0, minHeight: 48, maxHeight: 120, padding: 12, outlineWidth: 0 }, send: { borderRadius: 24 },
});
