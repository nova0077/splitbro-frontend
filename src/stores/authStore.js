import { create } from 'zustand';
import { authAPI, userAPI } from '../services/api';
export const useAuthStore = create((set, get) => ({
  // State
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  // Actions
  login: async (credentials) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authAPI.login(credentials);
      const user = response.data.user;
      set({
        user,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      return { success: true, user };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: errorMessage,
      });
      return { success: false, error: errorMessage };
    }
  },
  register: async (userData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authAPI.register(userData);
      const user = response.data.user;
      set({
        user,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      return { success: true, user };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Registration failed';
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: errorMessage,
      });
      return { success: false, error: errorMessage };
    }
  },
  logout: async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  },
  checkAuth: async () => {
    const currentState = get();
    console.log('checkAuth: Starting authentication check...', { 
      isAuthenticated: currentState.isAuthenticated, 
      isLoading: currentState.isLoading 
    });

    // Prevent multiple concurrent auth checks
    if (currentState.isLoading) {
      console.log('checkAuth: Already checking auth, skipping...');
      return false;
    }

    set({ isLoading: true });
    try {
      console.log('checkAuth: Making API call to userAPI.getProfile...');
      const response = await userAPI.getProfile();
      console.log('checkAuth: Profile response:', response);
      const user = response.data;
      set({
        user,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      console.log('checkAuth: Authentication successful, user:', user);
      return true;
    } catch (error) {
      console.log('checkAuth: Authentication failed, error:', error);
      console.log('checkAuth: Error response:', error.response);
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
      return false;
    }
  },
  updateProfile: async (userData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await userAPI.updateProfile(userData);
      const updatedUser = response.data;
      set({
        user: updatedUser,
        isLoading: false,
        error: null,
      });
      return { success: true, user: updatedUser };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Profile update failed';
      set({
        isLoading: false,
        error: errorMessage,
      });
      return { success: false, error: errorMessage };
    }
  },
  clearError: () => {
    set({ error: null });
  },
}));
