import React, { createContext, useState, useEffect, useContext } from 'react';
import apiClient from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize and check current user session
  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        try {
          const res = await apiClient.get('/auth/me');
          if (res.data?.success) {
            setUser(res.data.data.user);
          } else {
            handleLogoutCleanups();
          }
        } catch (err) {
          console.error('Failed to restore auth session:', err);
          handleLogoutCleanups();
        }
      }
      setLoading(false);
    };

    initializeAuth();

    // Listen to expired refresh token events
    const handleForceLogout = () => {
      setUser(null);
    };
    window.addEventListener('auth-logout', handleForceLogout);

    return () => {
      window.removeEventListener('auth-logout', handleForceLogout);
    };
  }, []);

  const handleLogoutCleanups = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setUser(null);
  };

  const login = async (email, password) => {
    try {
      const res = await apiClient.post('/auth/login', { email, password });
      if (res.data?.success) {
        const { accessToken, refreshToken, user: userData } = res.data.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
        return { success: true };
      }
      return { success: false, message: res.data?.message || 'Login failed' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Invalid email or password.'
      };
    }
  };

  const logout = () => {
    handleLogoutCleanups();
  };

  const register = async (name, email, password, dob, phone, address) => {
    try {
      const res = await apiClient.post('/auth/register', {
        name,
        email,
        password,
        dob,
        phone,
        address
      });
      if (res.data?.success) {
        // Auto-login after successful registration
        return await login(email, password);
      }
      return { success: false, message: res.data?.message || 'Registration failed' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to complete registration.',
        errors: err.response?.data?.errors || null
      };
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
};
