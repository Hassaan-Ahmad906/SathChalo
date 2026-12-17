import { Image } from 'react-native';

export function BrandMark({ size = 28 }: { size?: number }) {
  return <Image source={require('../../assets/branding/sathchalo/forward-mark.png')}
    accessibilityLabel="SathChalo logo" style={{ width: size, height: size, resizeMode: 'contain' }} />;
}
