import axios from 'axios';
// Create axios instance with default config
const api = axios.create({
  baseURL: '/api', // Use relative URL for Vite proxy
  withCredentials: true, // Important for session-based auth
  headers: {
    'Content-Type': 'application/json',
  },
});
// Request interceptor to add auth token if available
api.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.method?.toUpperCase(), config.baseURL + config.url);
    // You can add token logic here if needed in the future
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);
// Response interceptor to handle errors
let isRedirecting = false;
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !isRedirecting) {
      // Handle unauthorized - redirect to login (but prevent infinite loops)
      console.log('401 Unauthorized detected, redirecting to login...');
      isRedirecting = true;
      window.location.href = '/login';
      
      // Reset the flag after a short delay
      setTimeout(() => {
        isRedirecting = false;
      }, 1000);
    }
    return Promise.reject(error);
  }
);
// Auth API
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
};
// User API
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (userData) => api.put('/users/profile', userData),
  list: () => api.get('/users'),
};
// Groups API
export const groupsAPI = {
  list: () => api.get('/groups'),
  get: (id) => api.get(`/groups/${id}`),
  create: (groupData) => api.post('/groups', groupData),
  addMember: (groupId, memberData) => api.post(`/groups/${groupId}/members`, memberData),
  removeMember: (groupId, userId) => api.delete(`/groups/${groupId}/members/${userId}`),
};
// Expenses API
export const expensesAPI = {
  list: (groupId) => api.get('/expenses', { params: { group_id: groupId } }),
  get: (id) => api.get(`/expenses/${id}`),
  create: (expenseData) => api.post('/expenses', expenseData),
  update: (id, expenseData) => api.put(`/expenses/${id}`, expenseData),
  delete: (id) => api.delete(`/expenses/${id}`),
};
// Balances API
export const balancesAPI = {
  get: () => api.get('/balances'),
  getGroupBalances: (groupId) => api.get(`/balances/${groupId}`),
  settle: (settlementData) => api.post('/balances', settlementData),
};
export default api;
