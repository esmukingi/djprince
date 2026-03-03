/**
 * RebaNow Admin API Client
 */
const ADMIN_API_BASE = 'https://rebanow.onrender.com/api/admin';
const PUBLIC_API_BASE = 'https://rebanow.onrender.com/api';

const AdminAPI = {
  getToken() { return localStorage.getItem('rebanow_admin_token'); },
  setToken(token) { localStorage.setItem('rebanow_admin_token', token); },
  removeToken() { localStorage.removeItem('rebanow_admin_token'); localStorage.removeItem('rebanow_admin_user'); },
  isLoggedIn() { return !!this.getToken(); },
  getUser() { const user = localStorage.getItem('rebanow_admin_user'); return user ? JSON.parse(user) : null; },

  async request(endpoint, options = {}, isPublic = false) {
    try {
      const base = isPublic ? PUBLIC_API_BASE : ADMIN_API_BASE;
      const url = `${base}${endpoint}`;
      const headers = { 'Content-Type': 'application/json', ...options.headers };
      if (!isPublic) { const token = this.getToken(); if (token) headers['Authorization'] = `Bearer ${token}`; }
      const response = await fetch(url, { ...options, headers });
      const data = await response.json();
      if (response.status === 401) { this.removeToken(); window.location.href = 'login.html'; return; }
      if (!response.ok) throw new Error(data.error?.message || `HTTP ${response.status}`);
      return data;
    } catch (error) { console.error(`Admin API Error [${endpoint}]:`, error.message); throw error; }
  },

  async login(email, password) {
    const data = await this.request('/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (data.success) { this.setToken(data.data.token); localStorage.setItem('rebanow_admin_user', JSON.stringify(data.data.user)); }
    return data;
  },
  logout() { this.removeToken(); window.location.href = 'index.html'; },
  async getStats() { return this.request('/dashboard/stats'); },

  // Upload poster to Cloudinary
  async uploadPoster(file) {
    const formData = new FormData();
    formData.append('poster', file);
    const token = this.getToken();
    const response = await fetch(`${ADMIN_API_BASE}/upload/poster`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || 'Upload failed');
    return data;
  },

  async getMovies(params = {}) { const query = new URLSearchParams(params).toString(); return this.request(`/movies?${query}`); },
  async getMovie(id) { return this.request(`/movies/${id}`); },
  async createMovie(movieData) { return this.request('/movies', { method: 'POST', body: JSON.stringify(movieData) }); },
  async updateMovie(id, movieData) { return this.request(`/movies/${id}`, { method: 'PUT', body: JSON.stringify(movieData) }); },
  async deleteMovie(id) { return this.request(`/movies/${id}`, { method: 'DELETE' }); },
  async getCategories() { return this.request('/categories', {}, true); },
  async createCategory(name) { return this.request('/categories', { method: 'POST', body: JSON.stringify({ name }) }); },
  async getSubscribers(params = {}) { const query = new URLSearchParams(params).toString(); return this.request(`/subscribers?${query}`); },
};

function formatViews(count) { if (!count) return '0'; if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M'; if (count >= 1000) return (count / 1000).toFixed(1) + 'k'; return count.toString(); }
function timeAgo(dateStr) { if (!dateStr) return ''; const now = new Date(); const date = new Date(dateStr); const seconds = Math.floor((now - date) / 1000); if (seconds < 60) return 'just now'; if (seconds < 3600) return Math.floor(seconds / 60) + ' minutes ago'; if (seconds < 86400) return Math.floor(seconds / 3600) + ' hours ago'; if (seconds < 604800) return Math.floor(seconds / 86400) + ' days ago'; return date.toLocaleDateString(); }
