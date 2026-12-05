import { Image, Pressable, StyleSheet, Text } from 'react-native';

type Props = { onPress: () => void; disabled?: boolean };

/** Google branding is deliberately separate from SathChalo's teal actions. */
export function GoogleSignInButton({ onPress, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Image source={require('../../assets/branding/google/g-logo.png')} style={styles.logo} accessible={false} />
      <Text style={styles.label}>Continue with Google</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 52, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 12, borderWidth: 1, borderColor: '#747775', borderRadius: 12, backgroundColor: '#FFFFFF' },
  logo: { width: 20, height: 20, resizeMode: 'contain' },
  label: { fontFamily: 'GoogleSans_500Medium', fontSize: 14, lineHeight: 20, color: '#1F1F1F', flexShrink: 1 },
  pressed: { backgroundColor: '#F2F2F2' },
  disabled: { opacity: 0.5 },
});
