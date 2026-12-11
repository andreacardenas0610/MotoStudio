import * as THREE from 'three';
import { slugify, timestampForFile } from '../../utils/format';

export const RENDERER_CONFIG = {
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance'
};

export const ESCENA_FONDO = '#070b10';

export function configureRenderer(gl) {
  gl.setClearColor(ESCENA_FONDO, 1);
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.08;
  if ('outputColorSpace' in gl) gl.outputColorSpace = THREE.SRGBColorSpace;
}

export function disposeObject3D(root) {
  root?.traverse((objeto) => {
    if (!objeto.isMesh) return;
    objeto.geometry?.dispose();
    const materiales = Array.isArray(objeto.material) ? objeto.material : [objeto.material];
    materiales.forEach((material) => {
      if (!material) return;
      Object.values(material).forEach((valor) => {
        if (valor?.isTexture) valor.dispose();
      });
      material.dispose();
    });
  });
}

export function exportCanvasImage(gl, formato = 'png', nombreArchivo = 'motostudio-diseno') {
  if (!gl) throw new Error('El visor 3D todavía no está listo para exportar.');
  const canvasOrigen = gl.domElement;
  const esJpg = formato === 'jpg' || formato === 'jpeg';
  const extension = esJpg ? 'jpg' : 'png';

  let canvasSalida = canvasOrigen;
  if (esJpg) {
    canvasSalida = document.createElement('canvas');
    canvasSalida.width = canvasOrigen.width;
    canvasSalida.height = canvasOrigen.height;
    const contexto = canvasSalida.getContext('2d');
    contexto.fillStyle = ESCENA_FONDO;
    contexto.fillRect(0, 0, canvasSalida.width, canvasSalida.height);
    contexto.drawImage(canvasOrigen, 0, 0);
  }

  const dataUrl = canvasSalida.toDataURL(esJpg ? 'image/jpeg' : 'image/png', esJpg ? 0.92 : 1);
  if (dataUrl.length < 200) {
    throw new Error('No se pudo capturar el lienzo 3D. Intenta de nuevo.');
  }

  const enlace = document.createElement('a');
  enlace.href = dataUrl;
  enlace.download = `${slugify(nombreArchivo)}-${timestampForFile()}.${extension}`;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  return enlace.download;
}

export { THREE };
