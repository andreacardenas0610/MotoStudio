export const CAMERA_PRESETS = {
  general: {
    etiqueta: 'General',
    posicion: [3.5, 2.1, 4.3],
    objetivo: [0, 0.9, 0]
  },
  frontal: {
    etiqueta: 'Frontal',
    posicion: [0, 1.15, 5.1],
    objetivo: [0, 0.9, 0]
  },
  lateralIzquierda: {
    etiqueta: 'Lateral izq.',
    posicion: [-5.0, 1.05, 0.1],
    objetivo: [0, 0.9, 0]
  },
  lateralDerecha: {
    etiqueta: 'Lateral der.',
    posicion: [5.0, 1.05, 0.1],
    objetivo: [0, 0.9, 0]
  },
  trasera: {
    etiqueta: 'Trasera',
    posicion: [0, 1.2, -5.0],
    objetivo: [0, 0.9, 0]
  }
};

export const ORDEN_CAMARAS = ['frontal', 'lateralIzquierda', 'lateralDerecha', 'trasera', 'general'];

export function getPreset(nombre) {
  return CAMERA_PRESETS[nombre] || CAMERA_PRESETS.general;
}
