import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
});

// Add a request interceptor to include the JWT token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('space_reactor_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export const authAPI = {
    register: (username, email, password) => api.post('/users/register', { username, email, password }),
    login: (username, password) => api.post('/users/login', { username, password }),
    getProfile: (id) => api.get(`/users/profile/${id}`),
    updateProfile: (id, data) => api.put(`/users/profile/${id}`, data),
    changePassword: (id, currentPassword, newPassword) => api.put(`/users/profile/${id}/password`, { currentPassword, newPassword }),
    updateStats: (id, timeTaken) => api.put(`/users/profile/${id}/stats`, { timeTaken }),
};

export const highscoresAPI = {
    getCodes: (username, difficulty) => api.get('/highscores/codes', { params: { username, difficulty } }),
    getTop: (difficulty) => api.get('/highscores', { params: { difficulty } }),
    save: (data) => api.post('/highscores', data),
};

export default api;
