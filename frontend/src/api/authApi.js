import { http } from './client';

export const authApi = {
  registro: (payload) => http.post('/auth/register', payload),
  login: (payload) => http.post('/auth/login', payload),
  logout: () => http.post('/auth/logout'),
  perfil: () => http.get('/auth/me'),
  recuperar: (payload) => http.post('/auth/recover', payload)
};
