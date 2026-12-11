import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { vehiculosApi } from '../api/vehiculosApi';
import { isValidHex } from '../utils/validate';

export const EditorContext = createContext(null);

const estadoInicial = {
  vehiculo: null,
  cargando: false,
  error: null,
  componenteId: null,
  componentesSeleccionadosIds: [],
  personalizacion: {},
  accesoriosActivos: [],
  hasUnsavedChanges: false,
  disenoId: null,
  nombreDiseno: ''
};

export function EditorProvider({ children }) {
  const [estado, setEstado] = useState(estadoInicial);
  const ultimoValidoRef = useRef({ personalizacion: {}, accesoriosActivos: [] });

  const cargarVehiculo = useCallback(async (vehiculoId, diseno = null) => {
    setEstado((previo) => ({
      ...previo,
      cargando: true,
      error: null
    }));
    try {
      const respuesta = await vehiculosApi.detalle(vehiculoId);
      const vehiculo = respuesta.data;
      const editables = vehiculo.componentes.filter((componente) => componente.editable);

      const personalizacion = {};
      if (diseno?.detalles) {
        for (const detalle of diseno.detalles) {
          const componente = vehiculo.componentes.find((item) => item.id === detalle.componenteId);
          if (!componente?.editable) continue;
          personalizacion[componente.id] = {
            colorId: detalle.colorId,
            colorHex: detalle.colorHex,
            colorNombre: detalle.colorNombre,
            acabadoId: detalle.acabadoId,
            acabadoNombre: detalle.acabadoNombre,
            roughness: detalle.roughness,
            metalness: detalle.metalness,
            clearcoat: detalle.clearcoat
          };
        }
      }

      const accesoriosActivos = (diseno?.accesoriosActivos || []).filter((id) =>
        vehiculo.accesorios.some((accesorio) => accesorio.id === id)
      );

      ultimoValidoRef.current = { personalizacion, accesoriosActivos };
      setEstado({
        vehiculo,
        cargando: false,
        error: null,
        componenteId: editables[0]?.id ?? null,
        componentesSeleccionadosIds: editables[0] ? [editables[0].id] : [],
        personalizacion,
        accesoriosActivos,
        hasUnsavedChanges: false,
        disenoId: diseno?.id ?? null,
        nombreDiseno: diseno?.nombreDiseno ?? ''
      });
      return vehiculo;
    } catch (error) {
      setEstado((previo) => ({
        ...previo,
        cargando: false,
        error: error.message
      }));
      throw error;
    }
  }, []);

  const seleccionarComponente = useCallback((componenteId, acumular = false) => {
    setEstado((previo) => {
      const componente = previo.vehiculo?.componentes.find((item) => item.id === componenteId);
      if (!componente?.editable) return previo;
      const componentesSeleccionadosIds = acumular
        ? previo.componentesSeleccionadosIds.includes(componenteId)
          ? previo.componentesSeleccionadosIds.filter((id) => id !== componenteId)
          : [...previo.componentesSeleccionadosIds, componenteId]
        : [componenteId];
      const componenteActivoId = componentesSeleccionadosIds.includes(componenteId)
        ? componenteId
        : componentesSeleccionadosIds[componentesSeleccionadosIds.length - 1] ?? null;
      return { ...previo, componenteId: componenteActivoId, componentesSeleccionadosIds };
    });
  }, []);

  const seleccionarTodosComponentes = useCallback(() => {
    setEstado((previo) => {
      const componentesSeleccionadosIds = (previo.vehiculo?.componentes || [])
        .filter((componente) => componente.editable)
        .map((componente) => componente.id);
      return {
        ...previo,
        componenteId: componentesSeleccionadosIds.includes(previo.componenteId)
          ? previo.componenteId
          : componentesSeleccionadosIds[0] ?? null,
        componentesSeleccionadosIds
      };
    });
  }, []);

  const limpiarSeleccionComponentes = useCallback(() => {
    setEstado((previo) => ({
      ...previo,
      componenteId: null,
      componentesSeleccionadosIds: []
    }));
  }, []);

  const aplicarColor = useCallback((componentesIds, color) => {
    if (!isValidHex(color?.codigoHex)) return false;
    setEstado((previo) => {
      const componentes = (previo.vehiculo?.componentes || []).filter(
        (componente) => componentesIds.includes(componente.id) && componente.editable
      );
      if (!componentes.length) return previo;
      const siguiente = { ...previo.personalizacion };
      for (const componente of componentes) {
        const actual = siguiente[componente.id];
        siguiente[componente.id] = {
          colorId: color.id,
          colorHex: color.codigoHex,
          colorNombre: color.nombre,
          acabadoId: actual?.acabadoId ?? componente.acabadoBaseId,
          acabadoNombre: actual?.acabadoNombre ?? componente.acabadoBaseNombre,
          roughness: actual?.roughness ?? componente.roughness,
          metalness: actual?.metalness ?? componente.metalness,
          clearcoat: actual?.clearcoat ?? componente.clearcoat
        };
      }
      ultimoValidoRef.current = { ...ultimoValidoRef.current, personalizacion: siguiente };
      return { ...previo, personalizacion: siguiente, hasUnsavedChanges: true };
    });
    return true;
  }, []);

  const aplicarAcabado = useCallback((componentesIds, acabado) => {
    setEstado((previo) => {
      const componentes = (previo.vehiculo?.componentes || []).filter(
        (componente) => componentesIds.includes(componente.id) && componente.editable
      );
      if (!componentes.length) return previo;
      const siguiente = { ...previo.personalizacion };
      for (const componente of componentes) {
        const actual = siguiente[componente.id];
        const colorBase = previo.vehiculo?.colores?.find(
          (color) => color.codigoHex.toLowerCase() === componente.colorBaseHex.toLowerCase()
        );
        siguiente[componente.id] = {
          colorId: actual?.colorId ?? colorBase?.id ?? null,
          colorHex: actual?.colorHex ?? componente.colorBaseHex,
          colorNombre: actual?.colorNombre ?? 'Color base',
          acabadoId: acabado.id,
          acabadoNombre: acabado.nombre,
          roughness: Number(acabado.roughness),
          metalness: Number(acabado.metalness),
          clearcoat: Number(acabado.clearcoat)
        };
      }
      ultimoValidoRef.current = { ...ultimoValidoRef.current, personalizacion: siguiente };
      return { ...previo, personalizacion: siguiente, hasUnsavedChanges: true };
    });
  }, []);

  const alternarAccesorio = useCallback((accesorioId) => {
    setEstado((previo) => {
      const compatible = previo.vehiculo?.accesorios.some(
        (accesorio) => accesorio.id === accesorioId
      );
      if (!compatible) return previo;
      const activo = previo.accesoriosActivos.includes(accesorioId);
      const accesoriosActivos = activo
        ? previo.accesoriosActivos.filter((id) => id !== accesorioId)
        : [...previo.accesoriosActivos, accesorioId];
      ultimoValidoRef.current = { ...ultimoValidoRef.current, accesoriosActivos };
      return { ...previo, accesoriosActivos, hasUnsavedChanges: true };
    });
  }, []);

  const restablecer = useCallback(() => {
    setEstado((previo) => {
      const editables = previo.vehiculo?.componentes.filter((componente) => componente.editable);
      return {
        ...previo,
        personalizacion: {},
        accesoriosActivos: [],
        componenteId: editables?.[0]?.id ?? null,
        componentesSeleccionadosIds: editables?.[0] ? [editables[0].id] : [],
        hasUnsavedChanges: false
      };
    });
  }, []);

  const restaurarUltimoValido = useCallback(() => {
    setEstado((previo) => ({
      ...previo,
      personalizacion: ultimoValidoRef.current.personalizacion,
      accesoriosActivos: ultimoValidoRef.current.accesoriosActivos
    }));
  }, []);

  const aplicarBorrador = useCallback((borrador) => {
    setEstado((previo) => {
      if (!previo.vehiculo) return previo;
      const personalizacion = {};
      for (const [componenteId, valor] of Object.entries(borrador.personalizacion || {})) {
        const componente = previo.vehiculo.componentes.find(
          (item) => item.id === Number(componenteId)
        );
        if (componente?.editable) personalizacion[componente.id] = valor;
      }
      const accesoriosActivos = (borrador.accesoriosActivos || []).filter((id) =>
        previo.vehiculo.accesorios.some((accesorio) => accesorio.id === id)
      );
      ultimoValidoRef.current = { personalizacion, accesoriosActivos };
      return {
        ...previo,
        personalizacion,
        accesoriosActivos,
        nombreDiseno: borrador.nombreDiseno || previo.nombreDiseno,
        hasUnsavedChanges: true
      };
    });
  }, []);

  const marcarGuardado = useCallback(({ id, nombreDiseno }) => {
    setEstado((previo) => ({
      ...previo,
      disenoId: id ?? previo.disenoId,
      nombreDiseno: nombreDiseno ?? previo.nombreDiseno,
      hasUnsavedChanges: false
    }));
  }, []);

  const limpiar = useCallback(() => setEstado(estadoInicial), []);

  const valor = useMemo(() => {
    const componentesEditables =
      estado.vehiculo?.componentes.filter((componente) => componente.editable) ?? [];
    const componenteSeleccionado =
      estado.vehiculo?.componentes.find((componente) => componente.id === estado.componenteId) ?? null;
    const componentesSeleccionados = componentesEditables.filter((componente) =>
      estado.componentesSeleccionadosIds.includes(componente.id)
    );

    const estadoPieza = (componente) => {
      const personalizado = estado.personalizacion[componente.id];
      return {
        colorHex: personalizado?.colorHex ?? componente.colorBaseHex,
        acabadoId: personalizado?.acabadoId ?? componente.acabadoBaseId,
        acabadoNombre: personalizado?.acabadoNombre ?? componente.acabadoBaseNombre,
        roughness: personalizado?.roughness ?? componente.roughness,
        metalness: personalizado?.metalness ?? componente.metalness,
        clearcoat: personalizado?.clearcoat ?? componente.clearcoat,
        personalizado: Boolean(personalizado)
      };
    };

    const detalles = Object.entries(estado.personalizacion)
      .filter(([, valorPieza]) => valorPieza.colorId && valorPieza.acabadoId)
      .map(([componenteId, valorPieza]) => ({
        componenteId: Number(componenteId),
        colorId: valorPieza.colorId,
        acabadoId: valorPieza.acabadoId
      }));

    return {
      ...estado,
      componentesEditables,
      componenteSeleccionado,
      componentesSeleccionados,
      estadoPieza,
      detalles,
      totalPersonalizado: Object.keys(estado.personalizacion).length,
      cargarVehiculo,
      seleccionarComponente,
      seleccionarTodosComponentes,
      limpiarSeleccionComponentes,
      aplicarColor,
      aplicarAcabado,
      alternarAccesorio,
      restablecer,
      restaurarUltimoValido,
      aplicarBorrador,
      marcarGuardado,
      limpiar
    };
  }, [
    estado,
    cargarVehiculo,
    seleccionarComponente,
    seleccionarTodosComponentes,
    limpiarSeleccionComponentes,
    aplicarColor,
    aplicarAcabado,
    alternarAccesorio,
    restablecer,
    restaurarUltimoValido,
    aplicarBorrador,
    marcarGuardado,
    limpiar
  ]);

  return <EditorContext.Provider value={valor}>{children}</EditorContext.Provider>;
}

export function useEditor3D() {
  const contexto = useContext(EditorContext);
  if (!contexto) {
    throw new Error('useEditor3D debe usarse dentro de EditorProvider.');
  }
  return contexto;
}
