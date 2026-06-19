import { tokens } from './theme.js';

// ------------------------------------------------------------
// Reusable sx fragments — built strictly from the existing light
// design tokens so every new surface matches the landing page.
// ------------------------------------------------------------

/** Frosted glass card on the light palette. */
export const glassCard = {
  borderRadius: 4,
  border: `1px solid ${tokens.border}`,
  background: 'rgba(255,255,255,0.72)',
  backdropFilter: 'blur(14px)',
  boxShadow: '0 18px 44px -28px rgba(16, 42, 67, 0.30)',
};

/** Soft gradient background for full-page shells / heroes. */
export const pageGradient = {
  background: `linear-gradient(180deg, ${tokens.bgPrimary} 0%, ${tokens.bgSecondary} 100%)`,
};

/** Gradient text using the deep navy → accent direction. */
export const gradientText = {
  background: `linear-gradient(120deg, ${tokens.buttonPrimary} 0%, #2C6E8F 60%, ${tokens.accent} 120%)`,
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  backgroundClip: 'text',
};

/** Small pill icon tile (matches landing feature icons). */
export const iconTile = {
  width: 48,
  height: 48,
  borderRadius: '14px',
  bgcolor: tokens.bgSecondary,
  color: tokens.buttonPrimary,
  display: 'grid',
  placeItems: 'center',
};
