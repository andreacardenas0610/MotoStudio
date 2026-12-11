import { http } from './client';

export const coloresApi = {
  crearPersonalizado: (codigoHex) => http.post('/colores', { codigoHex })
};
