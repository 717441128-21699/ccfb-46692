// 全站配色（浅色海洋主题，值班色语义统一）
export const Colors = {
  bg: '#f2f6fa',
  surface: '#ffffff',
  surfaceAlt: '#eef3f8',
  border: '#d8e2ec',
  text: '#0f2437',
  textSub: '#5a6f83',
  textMuted: '#8aa0b4',
  primary: '#0b6e99',
  primaryDark: '#084f6f',
  primarySoft: '#e2f1f8',
  accent: '#1296a8',
  success: '#1f8a4c',
  successSoft: '#e3f5ea',
  warning: '#c77c0f',
  warningSoft: '#fdf1dd',
  danger: '#c0392b',
  dangerSoft: '#fbe6e3',
  purple: '#7a4fb5',
  purpleSoft: '#f0e9fa',
  sea: '#bfe0ef',
  seaDeep: '#7fb9d4',
  banned: '#e8b4ad',
};

export const StatusColor: Record<string, { fg: string; bg: string }> = {
  normal: { fg: Colors.success, bg: Colors.successSoft },
  overdue_remind: { fg: Colors.warning, bg: Colors.warningSoft },
  family_station: { fg: '#b3541e', bg: '#fbead9' },
  sar_standby: { fg: Colors.danger, bg: Colors.dangerSoft },
  at_sea: { fg: Colors.primary, bg: Colors.primarySoft },
  returned: { fg: Colors.textSub, bg: Colors.surfaceAlt },
  search_rescue: { fg: Colors.danger, bg: Colors.dangerSoft },
  typhoon: { fg: Colors.danger, bg: Colors.dangerSoft },
};

export const Radius = { sm: 8, md: 12, lg: 16, pill: 999 };

export const Shadow = {
  card: {
    shadowColor: '#0a2233',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
};
