export const colors = {
  brand: '#087F6D',
  brandDark: '#075B50',
  ink: '#102F2B',
  muted: '#526963',
  surface: '#FFFFFF',
  canvas: '#F4F7F5',
  tint: '#E3F4ED',
  line: '#D9E3DE',
  amber: '#855300',
  amberTint: '#FFF1D6',
  red: '#B33238',
  redTint: '#FCEBEC',
  onBrand: '#FFFFFF',
  iconCanvas: '#E3F4ED',
} as const;

export type Palette = { [Key in keyof typeof colors]: string };

export const darkColors: Palette = {
  brand: '#58D4B2', brandDark: '#91E3CC', ink: '#EAF5F0', muted: '#A9C0B8',
  surface: '#172F2A', canvas: '#0C1C18', tint: '#143B30', line: '#355148',
  amber: '#FFD18A', amberTint: '#3A2B12', red: '#FFADB0', redTint: '#44272C',
  onBrand: '#08251D', iconCanvas: '#E3F4ED',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, page: 24, section: 32 } as const;
export const radii = { control: 12, card: 20, frame: 28 } as const;

export const typography = {
  display: { fontFamily: 'Manrope_700Bold', fontSize: 38, lineHeight: 44 },
  title: { fontFamily: 'Manrope_700Bold', fontSize: 28, lineHeight: 36 },
  heading: { fontFamily: 'Manrope_700Bold', fontSize: 20, lineHeight: 28 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 },
} as const;
