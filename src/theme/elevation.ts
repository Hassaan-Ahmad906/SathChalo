import { Platform } from 'react-native';

export const elevation = {
  card: Platform.select({
    web: { boxShadow: '0 6px 24px rgba(8, 37, 29, 0.06)' },
    default: { shadowColor: '#08251D', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 12, elevation: 2 },
  }),
  control: Platform.select({
    web: { boxShadow: '0 2px 8px rgba(8, 37, 29, 0.05)' },
    default: { shadowColor: '#08251D', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
  }),
};
