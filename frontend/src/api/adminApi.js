import { http } from './client';

export const adminApi = {
  resumen: () => http.get('/admin/resumen'),
  catalogos: () => http.get('/admin/catalogos'),

  vehiculos: {
    listar: () => http.get('/admin/vehiculos'),
    crear: (payload) => http.post('/admin/vehiculos', payload),
    actualizar: (id, payload) => http.put(`/admin/vehiculos/${id}`, payload),
    cambiarEstado: (id, estado) => http.patch(`/admin/vehiculos/${id}/estado`, { estado })
  },

  marcas: {
    crear: (payload) => http.post('/admin/marcas', payload),
    actualizar: (id, payload) => http.put(`/admin/marcas/${id}`, payload),
    eliminar: (id) => http.delete(`/admin/marcas/${id}`)
  },

  categorias: {
    crear: (payload) => http.post('/admin/categorias', payload),
    actualizar: (id, payload) => http.put(`/admin/categorias/${id}`, payload),
    eliminar: (id) => http.delete(`/admin/categorias/${id}`)
  },

  colores: {
    crear: (payload) => http.post('/admin/colores', payload),
    actualizar: (id, payload) => http.put(`/admin/colores/${id}`, payload),
    eliminar: (id) => http.delete(`/admin/colores/${id}`)
  },

  acabados: {
    crear: (payload) => http.post('/admin/acabados', payload),
    actualizar: (id, payload) => http.put(`/admin/acabados/${id}`, payload),
    eliminar: (id) => http.delete(`/admin/acabados/${id}`)
  },

  componentes: {
    listar: (vehiculoId = '') =>
      http.get(`/admin/componentes${vehiculoId ? `?vehiculoId=${vehiculoId}` : ''}`),
    crear: (payload) => http.post('/admin/componentes', payload),
    actualizar: (id, payload) => http.put(`/admin/componentes/${id}`, payload),
    eliminar: (id) => http.delete(`/admin/componentes/${id}`)
  },

  accesorios: {
    listar: () => http.get('/admin/accesorios'),
    crear: (payload) => http.post('/admin/accesorios', payload),
    actualizar: (id, payload) => http.put(`/admin/accesorios/${id}`, payload),
    eliminar: (id) => http.delete(`/admin/accesorios/${id}`)
  },

  compatibilidad: {
    listar: (vehiculoId = '') =>
      http.get(`/admin/compatibilidad${vehiculoId ? `?vehiculoId=${vehiculoId}` : ''}`),
    crear: (payload) => http.post('/admin/compatibilidad', payload),
    eliminar: (id) => http.delete(`/admin/compatibilidad/${id}`)
  },

  modelos3d: {
    subir: (vehiculoId, archivo) => {
      const formData = new FormData();
      formData.append('modelo', archivo);
      return http.post(`/admin/modelos3d/${vehiculoId}`, formData);
    }
  }
};
