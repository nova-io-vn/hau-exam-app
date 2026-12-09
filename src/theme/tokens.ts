import {DynamicColorIOS,Platform} from 'react-native';
const semantic=(light:string,dark:string)=>Platform.OS==='ios'?DynamicColorIOS({light,dark}):light;
export const colors = {
  background: semantic('#EEEDE8','#15191D'),
  surface: semantic('#FFFFFF','#20262D'),
  text: semantic('#172330','#F3F5F6'),
  textSecondary: semantic('#52606B','#B3BFC8'),
  accent: semantic('#134D8B','#79B2EA'),
  accentHover: semantic('#0F4177','#9BC9F4'),
  accentActive: semantic('#0B3768','#B7DCFA'),
  accentSoft: semantic('#E7EFF8','#233A54'),
  primaryDark: semantic('#172033','#F3F5F6'),
  border: semantic('#D8DAD6','#39424B'),
  borderLight: semantic('#E8E8E3','#39424B'),
  muted: semantic('#F3F3EF','#293139'),
  success: semantic('#16835D','#83CAA0'),
  warning: semantic('#D97706','#E5B763'),
  danger: semantic('#D92D20','#F0938C'),
  info: semantic('#134D8B','#9FC2E5'),
  infoSoft: semantic('#E7EFF8','#21364C'),
  dangerSoft: semantic('#FFF0EF','#422B30'),
  successSoft: semantic('#EAF8F2','#203C2D'),
  warningSoft: semantic('#FFF5E6','#40351F'),
  white: '#FFFFFF',
  onAccent: semantic('#FFFFFF','#172033'),
  onDanger: semantic('#FFFFFF','#172033'),
} as const;
export const darkColors = { ...colors, onAccent: '#172033', onDanger: '#172033', background: '#15191D', surface: '#20262D', text: '#F3F5F6', textSecondary: '#B3BFC8', primaryDark: '#F3F5F6', accent: '#79B2EA', accentHover: '#9BC9F4', accentActive: '#B7DCFA', border: '#39424B', borderLight: '#39424B', muted: '#293139', accentSoft: '#233A54', danger: '#F0938C', dangerSoft: '#422B30', success: '#83CAA0', successSoft: '#203C2D', warning: '#E5B763', warningSoft: '#40351F', info: '#9FC2E5', infoSoft: '#21364C' } as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 15, lg: 22, pill: 999 } as const;
export const typography = { body: 16, label: 14, title: 28, heading: 22, caption: 12 } as const;
export const fonts = {
  regular: 'BeVietnamPro-Regular',
  semibold: 'BeVietnamPro-Semibold',
  bold: 'BeVietnamPro-Bold',
} as const;

export const shadows = {
  card: { shadowColor: '#223248', shadowOpacity: 0.07, shadowRadius: 9, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  modal: { shadowColor: '#0F4177', shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
} as const;

export const theme = { colors, spacing, radius, typography } as const;
