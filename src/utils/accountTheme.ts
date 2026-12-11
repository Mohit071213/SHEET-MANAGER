import { AccountAccentKey } from '../types/callsheet';

export interface AccountThemeStyles {
  avatarGradient: string;
  cardTint: string;
  cardBorder: string;
  badgeText: string;
  subtleBg: string;
  ringFocus: string;
}

export const ACCOUNT_ACCENT_STYLES: Record<AccountAccentKey, AccountThemeStyles> = {
  emerald: {
    avatarGradient: 'bg-gradient-to-br from-emerald-500 to-green-700 text-white shadow-xs',
    cardTint: 'bg-gradient-to-br from-emerald-50/80 via-white to-white',
    cardBorder: 'border-emerald-200/80 hover:border-emerald-400',
    badgeText: 'text-emerald-700',
    subtleBg: 'bg-emerald-50',
    ringFocus: 'focus:ring-emerald-500/25',
  },
  indigo: {
    avatarGradient: 'bg-gradient-to-br from-indigo-500 to-blue-700 text-white shadow-xs',
    cardTint: 'bg-gradient-to-br from-indigo-50/80 via-white to-white',
    cardBorder: 'border-indigo-200/80 hover:border-indigo-400',
    badgeText: 'text-indigo-700',
    subtleBg: 'bg-indigo-50',
    ringFocus: 'focus:ring-indigo-500/25',
  },
  amber: {
    avatarGradient: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs',
    cardTint: 'bg-gradient-to-br from-amber-50/80 via-white to-white',
    cardBorder: 'border-amber-200/80 hover:border-amber-400',
    badgeText: 'text-amber-700',
    subtleBg: 'bg-amber-50',
    ringFocus: 'focus:ring-amber-500/25',
  },
  teal: {
    avatarGradient: 'bg-gradient-to-br from-teal-500 to-cyan-700 text-white shadow-xs',
    cardTint: 'bg-gradient-to-br from-teal-50/80 via-white to-white',
    cardBorder: 'border-teal-200/80 hover:border-teal-400',
    badgeText: 'text-teal-700',
    subtleBg: 'bg-teal-50',
    ringFocus: 'focus:ring-teal-500/25',
  },
  violet: {
    avatarGradient: 'bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-xs',
    cardTint: 'bg-gradient-to-br from-violet-50/80 via-white to-white',
    cardBorder: 'border-violet-200/80 hover:border-violet-400',
    badgeText: 'text-violet-700',
    subtleBg: 'bg-violet-50',
    ringFocus: 'focus:ring-violet-500/25',
  },
  rose: {
    avatarGradient: 'bg-gradient-to-br from-rose-500 to-pink-700 text-white shadow-xs',
    cardTint: 'bg-gradient-to-br from-rose-50/80 via-white to-white',
    cardBorder: 'border-rose-200/80 hover:border-rose-400',
    badgeText: 'text-rose-700',
    subtleBg: 'bg-rose-50',
    ringFocus: 'focus:ring-rose-500/25',
  },
  sky: {
    avatarGradient: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-xs',
    cardTint: 'bg-gradient-to-br from-sky-50/80 via-white to-white',
    cardBorder: 'border-sky-200/80 hover:border-sky-400',
    badgeText: 'text-sky-700',
    subtleBg: 'bg-sky-50',
    ringFocus: 'focus:ring-sky-500/25',
  },
};

export function getAccountAccentStyles(accent?: AccountAccentKey): AccountThemeStyles {
  return ACCOUNT_ACCENT_STYLES[accent ?? 'emerald'] ?? ACCOUNT_ACCENT_STYLES.emerald;
}
