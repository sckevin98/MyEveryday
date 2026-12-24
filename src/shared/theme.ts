import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

// Palette of the logo: charcoal and teal. Values are [light, dark].
export const appTheme = defineTheme({
  name: 'myeveryday',
  extends: neutralTheme,
  tokens: {
    '--color-accent': ['#0f766e', '#2dd4bf'],
    '--color-accent-muted': ['#b5e3dc', '#134e4a'],
    '--color-on-accent': ['#ffffff', '#06201d'],
    '--color-icon-accent': ['#0f766e', '#2dd4bf'],
    '--color-background-body': ['#f3f0ea', '#12171c'],
    // Translucent, so the scene behind the app stays visible through cards.
    '--color-background-card': ['#ffffffe0', '#141b21d9'],
    '--color-background-surface': ['#ffffff', '#1a2229'],
    '--color-background-popover': ['#ffffff', '#1a2229'],
    '--color-border': ['#0000001f', '#ffffff24'],
  },
  // These often sit directly on the scene, where their default tint is too faint to read on.
  components: {
    'segmented-control': { base: { backgroundColor: 'light-dark(#e6e2dae6, #232c34e6)' } },
    button: { 'variant:secondary': { backgroundColor: 'light-dark(#e6e2dae6, #2a343de6)' } },
    'empty-state': { base: { backgroundColor: 'var(--color-background-card)', borderRadius: 'var(--radius-container)', padding: 'var(--spacing-6)' } },
  },
});
