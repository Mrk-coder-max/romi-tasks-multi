import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [family, setFamily] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for saved session
    const savedUser = localStorage.getItem('romi_user');
    const savedFamily = localStorage.getItem('romi_family');
    if (savedUser && savedFamily) {
      setUser(JSON.parse(savedUser));
      setFamily(JSON.parse(savedFamily));
    }
    setLoading(false);
  }, []);

  // Look up family by code
  const lookupFamily = async (code) => {
    try {
      const res = await fetch(`/api/families/code/${code.toUpperCase()}`);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'קוד משפחה לא נמצא');
      }
      const familyData = await res.json();
      return { success: true, family: familyData };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Get family users for selection
  const getFamilyUsers = async (familyId) => {
    try {
      const res = await fetch(`/api/families/${familyId}/users`);
      if (!res.ok) throw new Error('שגיאה בטעינת משתמשים');
      const users = await res.json();
      return { success: true, users };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Register new family
  const registerFamily = async (familyName, parentName, parentPin) => {
    try {
      const res = await fetch('/api/families', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ familyName, parentName, parentPin })
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'שגיאה ביצירת משפחה');
      }

      const data = await res.json();
      return { success: true, ...data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Login with family, user, and PIN
  const login = async (familyId, userId, pin) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ familyId, userId, pin })
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'שגיאת התחברות');
      }

      const data = await res.json();
      setUser(data.user);
      setFamily(data.family);
      localStorage.setItem('romi_user', JSON.stringify(data.user));
      localStorage.setItem('romi_family', JSON.stringify(data.family));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const logout = () => {
    setUser(null);
    setFamily(null);
    localStorage.removeItem('romi_user');
    localStorage.removeItem('romi_family');
  };

  // Switch user within same family
  const switchUser = async (userId, pin) => {
    if (!family) return { success: false, error: 'לא נבחרה משפחה' };
    return login(family.id, userId, pin);
  };

  // Add child to family
  const addChild = async (name, pin) => {
    if (!family || !user) return { success: false, error: 'לא מחובר' };

    try {
      const res = await fetch(`/api/families/${family.id}/children`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, pin, parentId: user.id })
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'שגיאה בהוספת ילד');
      }

      const data = await res.json();
      return { success: true, childId: data.childId };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Add parent to family
  const addParent = async (name, pin) => {
    if (!family || !user) return { success: false, error: 'לא מחובר' };

    try {
      const res = await fetch(`/api/families/${family.id}/parents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, pin, parentId: user.id })
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'שגיאה בהוספת הורה');
      }

      const data = await res.json();
      return { success: true, parentId: data.parentId };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const value = {
    user,
    family,
    loading,
    login,
    logout,
    lookupFamily,
    getFamilyUsers,
    registerFamily,
    switchUser,
    addChild,
    addParent,
    isChild: user?.role === 'child',
    isParent: user?.role === 'parent',
    isLoggedIn: !!user && !!family
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
