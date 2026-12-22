import type { ConfigContext, ExpoConfig } from 'expo/config';

export default function appConfig({ config }: ConfigContext): ExpoConfig {
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (key && !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    throw new Error('Use a Supabase publishable key in the public client configuration. Secret/service-role keys must never be bundled.');
  }
  return { ...config, name: config.name ?? 'SathChalo', slug: config.slug ?? 'sathchalo' };
}
