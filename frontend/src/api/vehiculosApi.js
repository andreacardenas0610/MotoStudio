import { http } from './client';

export const vehiculosApi = {
  listar: ({ q = '', marcaId = '', categoriaId = '' } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (marcaId) params.set('marcaId', marcaId);
    if (categoriaId) params.set('categoriaId', categoriaId);
    const query = params.toString();
    return http.get(`/vehiculos${query ? `?${query}` : ''}`);
  },
  detalle: (id) => http.get(`/vehiculos/${id}`)
};
