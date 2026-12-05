import { useWindowDimensions } from 'react-native';

export function useCompactLayout() {
  const { width, height, fontScale } = useWindowDimensions();
  return height < 740 || width < 360 || fontScale > 1.15;
}
