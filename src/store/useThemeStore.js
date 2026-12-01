import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { darkenHex, isValidHexColor } from '../lib/collection.js';

export const PRIMARY_PRESETS = [
  { id: 'deep-teal', name: 'Deep Clinical Teal', primary: '#0A5E61', accent: '#128C8A' },
  { id: 'blooming-teal', name: 'Blooming Brand Teal', primary: '#0C7C7B', accent: '#199E9B' },
  { id: 'clinical-navy', name: 'Clinical Navy', primary: '#132B47', accent: '#0C7C7B' },
  { id: 'botanical-pine', name: 'Botanical Forest', primary: '#125A45', accent: '#1B8063' },
  { id: 'ocean-indigo', name: 'Ocean Cobalt', primary: '#194575', accent: '#256AA8' },
];

export const CANVAS_PRESETS = [
  { id: 'mint-porcelain', name: 'Mint Porcelain', bg: '#F2F9F7', surface: '#FFFFFF', border: '#C9E1DC' },
  { id: 'arctic-blue', name: 'Ice Blue Mist', bg: '#F1F7FC', surface: '#FFFFFF', border: '#C8DCEB' },
  { id: 'pure-clinical', name: 'Pure Snow', bg: '#F7FBFD', surface: '#FFFFFF', border: '#CBE0E6' },
  { id: 'soft-sage', name: 'Calm Sage Tint', bg: '#F2F8F4', surface: '#FFFFFF', border: '#C9DFD2' },
];

export const FONT_OPTIONS = [
  { id: 'jakarta', label: 'Plus Jakarta Sans', stack: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif' },
  { id: 'dm-sans', label: 'DM Sans', stack: '"DM Sans", "Plus Jakarta Sans", ui-sans-serif, sans-serif' },
  { id: 'manrope', label: 'Manrope', stack: '"Manrope", "Plus Jakarta Sans", ui-sans-serif, sans-serif' },
];

export const RADIUS_OPTIONS = [
  { id: 'sharp', label: 'Crisp (6px)', value: '6px', cardValue: '8px' },
  { id: 'balanced', label: 'Balanced (10px)', value: '10px', cardValue: '12px' },
  { id: 'soft', label: 'Soft (14px)', value: '14px', cardValue: '16px' },
];

export const DEFAULT_THEME_CONFIG = {
  primaryColor: '#0A5E61',
  accentColor: '#0C7C7B',
  canvasBg: '#F2F9F7',
  surfaceBg: '#FFFFFF',
  borderColor: '#C9E1DC',
  textColor: '#132B47',
  textMutedColor: '#2B4C6F',
  fontId: 'jakarta',
  radiusId: 'balanced',
  defaultView: 'card',
  defaultPageSize: 6,
  density: 'comfortable',
};

export function applyThemeToDocument(theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const primary = isValidHexColor(theme.primaryColor)
    ? theme.primaryColor
    : DEFAULT_THEME_CONFIG.primaryColor;
  const accent = isValidHexColor(theme.accentColor)
    ? theme.accentColor
    : DEFAULT_THEME_CONFIG.accentColor;

  const font = FONT_OPTIONS.find((f) => f.id === theme.fontId) || FONT_OPTIONS[0];
  const radius = RADIUS_OPTIONS.find((r) => r.id === theme.radiusId) || RADIUS_OPTIONS[1];

  root.style.setProperty('--theme-primary', primary);
  root.style.setProperty('--theme-primary-dark', darkenHex(primary, 0.18));
  root.style.setProperty('--theme-accent', accent);
  root.style.setProperty('--theme-bg', theme.canvasBg || DEFAULT_THEME_CONFIG.canvasBg);
  root.style.setProperty('--theme-surface', theme.surfaceBg || DEFAULT_THEME_CONFIG.surfaceBg);
  root.style.setProperty('--theme-border', theme.borderColor || DEFAULT_THEME_CONFIG.borderColor);
  root.style.setProperty('--theme-text', theme.textColor || DEFAULT_THEME_CONFIG.textColor);
  root.style.setProperty(
    '--theme-text-muted',
    theme.textMutedColor || DEFAULT_THEME_CONFIG.textMutedColor
  );
  root.style.setProperty('--theme-font', font.stack);
  root.style.setProperty('--theme-radius', radius.value);
  root.style.setProperty('--theme-card-radius', radius.cardValue);
  root.dataset.density = theme.density || 'comfortable';
}

export const useThemeStore = create(
  persist(
    (set, get) => ({
      ...DEFAULT_THEME_CONFIG,

      updateTheme: (partial) => {
        const next = { ...get(), ...partial };
        applyThemeToDocument(next);
        set(partial);
      },

      applyPrimaryPreset: (presetId) => {
        const preset = PRIMARY_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;
        const partial = { primaryColor: preset.primary, accentColor: preset.accent };
        applyThemeToDocument({ ...get(), ...partial });
        set(partial);
      },

      applyCanvasPreset: (presetId) => {
        const preset = CANVAS_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;
        const partial = {
          canvasBg: preset.bg,
          surfaceBg: preset.surface,
          borderColor: preset.border,
        };
        applyThemeToDocument({ ...get(), ...partial });
        set(partial);
      },

      resetTheme: () => {
        applyThemeToDocument(DEFAULT_THEME_CONFIG);
        set({ ...DEFAULT_THEME_CONFIG });
      },
    }),
    {
      name: 'blooming_mind_theme_store_v1',
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyThemeToDocument(state);
        }
      },
    }
  )
);
