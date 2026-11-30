// Centralized Theme Design Tokens
export const themeTokens = {
  colors: {
    deep: '#DDD0C8',       // Primary Beige - Main Background base
    primary: '#323232',    // Primary Dark Grey - Buttons, Headings & Active states
    secondary: '#4A4A4A',  // Charcoal Grey - Hover buttons, Icons, Subtle highlights
    accent: '#5C5753',     // Warm Grey - Text Secondary, Borders, Sub-titles
    text: '#323232',       // Dark Grey - Text Primary & Headings
    textOnDark: '#DDD0C8', // Beige - Text on Dark Grey surfaces
  },
  glass: {
    cardBg: 'rgba(247, 243, 240, 0.65)',
    cardHoverBg: 'rgba(255, 255, 255, 0.82)',
    border: 'rgba(50, 50, 50, 0.14)',
    borderHover: 'rgba(50, 50, 50, 0.35)',
    blur: '24px',
    radius: '18px',
    shadow: '0 8px 30px 0 rgba(50, 50, 50, 0.08)',
    glow: '0 8px 24px rgba(50, 50, 50, 0.16)',
  }
} as const;
