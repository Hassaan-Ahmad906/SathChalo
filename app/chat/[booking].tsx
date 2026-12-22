import { useLocalSearchParams } from 'expo-router';
import { ChatScreen } from '@/features/chat/ChatScreens';
export default function ConversationRoute() {
  const { booking } = useLocalSearchParams<{ booking: string }>();
  return <ChatScreen booking={typeof booking === 'string' ? booking : ''} />;
}
