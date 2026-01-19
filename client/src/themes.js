// Game theme configurations
export const themes = {
  roblox: {
    id: 'roblox',
    name: 'Roblox',
    icon: '🎮',
    primary: '#0066FF',
    primaryLight: '#3388FF',
    primaryDark: '#0044CC',
    success: '#00D26A',
    successLight: '#33DD88',
    warning: '#FFB800',
    danger: '#FF4444',
    bgDark: '#1A1A1A',
    bgDarker: '#121212',
    bgCard: '#252525',
    textPrimary: '#FFFFFF',
    textSecondary: '#9CA3AF',
    border: '#333333',
    gradient: 'from-blue-600 to-blue-800',
    gradientSuccess: 'from-green-500 to-emerald-600'
  },
  fortnite: {
    id: 'fortnite',
    name: 'Fortnite',
    icon: '🎯',
    primary: '#00D4FF',
    primaryLight: '#33DDFF',
    primaryDark: '#00A8CC',
    success: '#00FF87',
    successLight: '#33FF9F',
    warning: '#FFB800',
    danger: '#FF4444',
    bgDark: '#0F1923',
    bgDarker: '#0A1015',
    bgCard: '#1A2633',
    textPrimary: '#FFFFFF',
    textSecondary: '#8B9EB0',
    border: '#2A3A4A',
    gradient: 'from-cyan-500 to-purple-600',
    gradientSuccess: 'from-emerald-400 to-cyan-500'
  },
  minecraft: {
    id: 'minecraft',
    name: 'Minecraft',
    icon: '⛏️',
    primary: '#5D9C59',
    primaryLight: '#7DBF78',
    primaryDark: '#4A7D47',
    success: '#7CFC00',
    successLight: '#99FD33',
    warning: '#FFB800',
    danger: '#FF4444',
    bgDark: '#3D3D3D',
    bgDarker: '#2D2D2D',
    bgCard: '#484848',
    textPrimary: '#FFFFFF',
    textSecondary: '#A0A0A0',
    border: '#555555',
    gradient: 'from-green-600 to-emerald-800',
    gradientSuccess: 'from-lime-400 to-green-600'
  }
};

// Get theme by id with fallback to roblox
export function getTheme(themeId) {
  return themes[themeId] || themes.roblox;
}

// Convert hex to RGB values
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)} ${parseInt(result[2], 16)} ${parseInt(result[3], 16)}`
    : '0 0 0';
}

// Apply theme to CSS variables
export function applyTheme(themeId) {
  const theme = getTheme(themeId);
  const root = document.documentElement;

  // Set hex values
  root.style.setProperty('--theme-primary', theme.primary);
  root.style.setProperty('--theme-primary-light', theme.primaryLight);
  root.style.setProperty('--theme-primary-dark', theme.primaryDark);
  root.style.setProperty('--theme-success', theme.success);
  root.style.setProperty('--theme-success-light', theme.successLight);
  root.style.setProperty('--theme-warning', theme.warning);
  root.style.setProperty('--theme-danger', theme.danger);
  root.style.setProperty('--theme-bg-dark', theme.bgDark);
  root.style.setProperty('--theme-bg-darker', theme.bgDarker);
  root.style.setProperty('--theme-bg-card', theme.bgCard);
  root.style.setProperty('--theme-text-primary', theme.textPrimary);
  root.style.setProperty('--theme-text-secondary', theme.textSecondary);
  root.style.setProperty('--theme-border', theme.border);

  // Set RGB values for Tailwind opacity support
  root.style.setProperty('--theme-primary-rgb', hexToRgb(theme.primary));
  root.style.setProperty('--theme-primary-dark-rgb', hexToRgb(theme.primaryDark));
  root.style.setProperty('--theme-success-rgb', hexToRgb(theme.success));
  root.style.setProperty('--theme-warning-rgb', hexToRgb(theme.warning));
  root.style.setProperty('--theme-danger-rgb', hexToRgb(theme.danger));
  root.style.setProperty('--theme-bg-dark-rgb', hexToRgb(theme.bgDark));
  root.style.setProperty('--theme-bg-darker-rgb', hexToRgb(theme.bgDarker));
  root.style.setProperty('--theme-border-rgb', hexToRgb(theme.border));
  root.style.setProperty('--theme-text-secondary-rgb', hexToRgb(theme.textSecondary));

  // Store current theme class on body for Tailwind
  document.body.className = document.body.className
    .replace(/theme-\w+/g, '')
    .trim();
  document.body.classList.add(`theme-${themeId}`);

  return theme;
}

export default themes;
