import { createContext, useContext, useState, useEffect } from 'react';
import { themes, getTheme, applyTheme } from '../themes';
import { useAuth } from './AuthContext';

// Use relative URL for API calls (proxied through nginx)
const API_URL = '';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const { user, isLoggedIn } = useAuth();
  const [currentTheme, setCurrentTheme] = useState('roblox');
  const [isLocked, setIsLocked] = useState(false);
  const [loading, setLoading] = useState(false);

  // Apply theme when user logs in or theme changes
  useEffect(() => {
    if (isLoggedIn && user) {
      const userTheme = user.theme || 'roblox';
      setCurrentTheme(userTheme);
      setIsLocked(user.themeLocked || false);
      applyTheme(userTheme);
    } else {
      // Default theme for logged out users
      setCurrentTheme('roblox');
      setIsLocked(false);
      applyTheme('roblox');
    }
  }, [isLoggedIn, user]);

  // Change theme (for child users)
  const changeTheme = async (newTheme) => {
    if (!user || isLocked) return { success: false, error: 'Theme is locked' };

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/users/${user.id}/theme`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: newTheme })
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error };
      }

      setCurrentTheme(newTheme);
      applyTheme(newTheme);
      return { success: true };
    } catch (error) {
      console.error('Error changing theme:', error);
      return { success: false, error: 'שגיאה בשינוי ערכת נושא' };
    } finally {
      setLoading(false);
    }
  };

  // Parent sets child theme
  const setChildTheme = async (childId, theme, locked) => {
    if (!user || user.role !== 'parent') return { success: false, error: 'Parent only' };

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/parent/child/${childId}/theme`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme, locked, parentId: user.id })
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error };
      }

      return { success: true };
    } catch (error) {
      console.error('Error setting child theme:', error);
      return { success: false, error: 'שגיאה בשינוי ערכת נושא' };
    } finally {
      setLoading(false);
    }
  };

  // Get children themes (for parent)
  const getChildrenThemes = async () => {
    if (!user || user.role !== 'parent') return [];

    try {
      const res = await fetch(`${API_URL}/api/family/children/themes?parentId=${user.id}`);
      if (!res.ok) return [];
      return await res.json();
    } catch (error) {
      console.error('Error getting children themes:', error);
      return [];
    }
  };

  const value = {
    theme: currentTheme,
    themeData: getTheme(currentTheme),
    themes,
    isLocked,
    loading,
    changeTheme,
    setChildTheme,
    getChildrenThemes
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export default ThemeContext;
