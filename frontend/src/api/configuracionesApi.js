import { http } from './client';

export const configuracionesApi = {
  listar: () => http.get('/configuraciones'),
  obtener: (id) => http.get(`/configuraciones/${id}`),
  crear: (payload) => http.post('/configuraciones', payload),
  actualizar: (id, payload) => http.put(`/configuraciones/${id}`, payload),
  eliminar: (id) => http.delete(`/configuraciones/${id}`)
};
