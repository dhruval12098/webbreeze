'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { forgetUser, savedUser, saveUser } from '@/app/lib/authUtils';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const CHECK = { guest: '/api/auth/verify-session', admin: '/api/admin/verify-session' };
const LOGOUT = { guest: '/api/auth/logout', admin: '/api/admin/logout' };

// Someone can be logged in as a guest and as an admin. Admin pages look at the admin login first.
const likelyKind = () => {
  const order = window.location.pathname.includes('/secure-portal') ? ['admin', 'guest'] : ['guest', 'admin'];
  return order.find(savedUser);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Asks the server who is logged in. `kind` is given after Google sign-in, when nothing is saved here yet.
  const verifySession = useCallback(async (kind) => {
    const who = kind || likelyKind();
    let found = null;
    try {
      if (!who) return null;
      const response = await fetch(CHECK[who]);
      // Only a 401 means "not logged in"; anything else is a fault and says nothing about the login
      if (!response.ok && response.status !== 401) throw new Error(`Login check failed: ${response.status}`);
      const data = await response.json();
      if (data.success) {
        found = who === 'admin' ? { ...data.admin, isAdmin: true } : data.user;
        saveUser(found);
      } else {
        forgetUser(who);
      }
    } catch (error) {
      // The check was interrupted (page change, lost connection, server fault). Keep showing the saved person:
      // the server still checks the login on every request.
      console.error('Session verification error:', error);
      found = savedUser(who);
    } finally {
      setUser(found);
      setLoading(false);
    }
    return found;
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  const login = useCallback((userData) => {
    setUser(userData);
    saveUser(userData);
  }, []);

  const logout = useCallback(async () => {
    const kind = user?.isAdmin ? 'admin' : 'guest';
    try {
      await fetch(LOGOUT[kind], { method: 'POST', keepalive: true });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      forgetUser(kind);
      setUser(null);
    }
  }, [user?.isAdmin]);

  const updateUser = useCallback((userData) => {
    setUser((current) => {
      const updated = { ...current, ...userData };
      saveUser(updated);
      return updated;
    });
  }, []);

  const value = {
    user,
    login,
    logout,
    updateUser,
    loading,
    isAuthenticated: !!user,
    isUserAuthenticated: !!user && !user.isAdmin,
    isAdminAuthenticated: !!user && user.isAdmin === true,
    verifySession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
