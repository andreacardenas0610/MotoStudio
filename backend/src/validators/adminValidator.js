const {
  isString,
  isHexColor,
  isPositiveInt,
  isNumberBetween,
  finishValidation
} = require('./helpers');

const ESTADOS = ['activo', 'inactivo'];

function readString(value) {
  return typeof value === 'string' ? value.trim() : value;
}

function validateMarcaBody(partial) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];
    const nombre = readString(body.nombre);
    if (!partial || nombre !== undefined) {
      if (!isString(nombre, 1, 80)) errors.push('El nombre de la marca es obligatorio (máx. 80 caracteres).');
    }
    if (body.activo !== undefined && typeof body.activo !== 'boolean') {
      errors.push('El campo activo debe ser booleano.');
    }
    req.body = { nombre: nombre || undefined, activo: body.activo };
    finishValidation(errors, next);
  };
}

function validateCategoriaBody(partial) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];
    const nombre = readString(body.nombre);
    if (!partial || nombre !== undefined) {
      if (!isString(nombre, 1, 80)) errors.push('El nombre de la categoría es obligatorio (máx. 80 caracteres).');
    }
    if (body.activo !== undefined && typeof body.activo !== 'boolean') {
      errors.push('El campo activo debe ser booleano.');
    }
    req.body = { nombre: nombre || undefined, activo: body.activo };
    finishValidation(errors, next);
  };
}

function validateColorBody(partial) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];
    const nombre = readString(body.nombre);
    const codigoHex = readString(body.codigoHex);

    if (!partial || nombre !== undefined) {
      if (!isString(nombre, 1, 60)) errors.push('El nombre del color es obligatorio (máx. 60 caracteres).');
    }
    if (!partial || codigoHex !== undefined) {
      if (!isHexColor(codigoHex)) errors.push('El color debe usar formato hexadecimal #RRGGBB.');
    }
    if (body.activo !== undefined && typeof body.activo !== 'boolean') {
      errors.push('El campo activo debe ser booleano.');
    }

    req.body = { nombre: nombre || undefined, codigoHex: codigoHex || undefined, activo: body.activo };
    finishValidation(errors, next);
  };
}

function validateAcabadoBody(partial) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];
    const nombre = readString(body.nombre);
    const { roughness, metalness, clearcoat } = body;

    if (!partial || nombre !== undefined) {
      if (!isString(nombre, 1, 40)) errors.push('El nombre del acabado es obligatorio (máx. 40 caracteres).');
    }
    if (!partial || roughness !== undefined) {
      if (!isNumberBetween(roughness, 0, 1)) errors.push('La rugosidad debe ser un número entre 0 y 1.');
    }
    if (!partial || metalness !== undefined) {
      if (!isNumberBetween(metalness, 0, 1)) errors.push('La metalicidad debe ser un número entre 0 y 1.');
    }
    if (!partial || clearcoat !== undefined) {
      if (!isNumberBetween(clearcoat ?? 0, 0, 1)) errors.push('El clearcoat debe ser un número entre 0 y 1.');
    }

    req.body = {
      nombre: nombre || undefined,
      roughness,
      metalness,
      clearcoat: clearcoat ?? (partial ? undefined : 0)
    };
    finishValidation(errors, next);
  };
}

function validateVehiculoBody(partial) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];

    if (!partial || body.marcaId !== undefined) {
      if (!isPositiveInt(body.marcaId)) errors.push('Selecciona una marca válida.');
    }
    if (!partial || body.categoriaId !== undefined) {
      if (!isPositiveInt(body.categoriaId)) errors.push('Selecciona una categoría válida.');
    }
    if (!partial || body.modelo !== undefined) {
      if (!isString(body.modelo, 1, 120)) errors.push('El modelo es obligatorio (máx. 120 caracteres).');
    }
    if (!partial || body.anio !== undefined) {
      if (!Number.isInteger(body.anio) || body.anio < 1900 || body.anio > 2100) {
        errors.push('El año debe ser un entero entre 1900 y 2100.');
      }
    }
    if (body.descripcion !== undefined && body.descripcion !== null) {
      if (typeof body.descripcion !== 'string' || body.descripcion.length > 2000) {
        errors.push('La descripción no puede superar 2000 caracteres.');
      }
    }
    if (body.imagenPortada !== undefined && body.imagenPortada !== null) {
      if (typeof body.imagenPortada !== 'string' || body.imagenPortada.length > 255) {
        errors.push('La ruta de la imagen portada es inválida.');
      }
    }
    if (body.estado !== undefined && !ESTADOS.includes(body.estado)) {
      errors.push('El estado debe ser activo o inactivo.');
    }

    req.body = {
      marcaId: body.marcaId,
      categoriaId: body.categoriaId,
      modelo: readString(body.modelo),
      anio: body.anio,
      descripcion: body.descripcion === undefined ? undefined : readString(body.descripcion),
      imagenPortada: body.imagenPortada === undefined ? undefined : readString(body.imagenPortada),
      estado: body.estado
    };
    finishValidation(errors, next);
  };
}

function validateEstadoBody(req, res, next) {
  const estado = req.body?.estado;
  const errors = [];
  if (!ESTADOS.includes(estado)) errors.push('El estado debe ser activo o inactivo.');
  req.body = { estado };
  finishValidation(errors, next);
}

function validateComponenteBody(partial) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];

    if (!partial || body.vehiculoId !== undefined) {
      if (!isPositiveInt(body.vehiculoId)) errors.push('Selecciona un vehículo válido.');
    }
    if (!partial || body.nombreMalla !== undefined) {
      if (!isString(body.nombreMalla, 1, 100)) {
        errors.push('El nombre de malla es obligatorio (máx. 100 caracteres).');
      }
    }
    if (!partial || body.etiquetaVisible !== undefined) {
      if (!isString(body.etiquetaVisible, 1, 100)) {
        errors.push('La etiqueta visible es obligatoria (máx. 100 caracteres).');
      }
    }
    if (body.editable !== undefined && typeof body.editable !== 'boolean') {
      errors.push('Editable debe ser booleano.');
    }
    if (!partial || body.colorBaseHex !== undefined) {
      if (!isHexColor(body.colorBaseHex)) errors.push('El color base debe usar formato #RRGGBB.');
    }
    if (!partial || body.acabadoBaseId !== undefined) {
      if (!isPositiveInt(body.acabadoBaseId)) errors.push('Selecciona un acabado base válido.');
    }

    req.body = {
      vehiculoId: body.vehiculoId,
      nombreMalla: readString(body.nombreMalla),
      etiquetaVisible: readString(body.etiquetaVisible),
      editable: body.editable === undefined ? (partial ? undefined : true) : body.editable,
      colorBaseHex: readString(body.colorBaseHex),
      acabadoBaseId: body.acabadoBaseId
    };
    finishValidation(errors, next);
  };
}

function validateAccesorioBody(partial) {
  return (req, res, next) => {
    const body = req.body || {};
    const errors = [];

    if (!partial || body.nombre !== undefined) {
      if (!isString(body.nombre, 1, 100)) errors.push('El nombre del accesorio es obligatorio (máx. 100 caracteres).');
    }
    if (!partial || body.tipo !== undefined) {
      if (!isString(body.tipo, 1, 50)) errors.push('El tipo de accesorio es obligatorio (máx. 50 caracteres).');
    }
    if (body.descripcion !== undefined && body.descripcion !== null) {
      if (typeof body.descripcion !== 'string' || body.descripcion.length > 1000) {
        errors.push('La descripción no puede superar 1000 caracteres.');
      }
    }
    if (!partial || body.nombreMalla3d !== undefined) {
      if (!isString(body.nombreMalla3d, 1, 100)) {
        errors.push('El nombre de malla 3D es obligatorio (máx. 100 caracteres).');
      }
    }
    if (body.activo !== undefined && typeof body.activo !== 'boolean') {
      errors.push('El campo activo debe ser booleano.');
    }

    req.body = {
      nombre: readString(body.nombre),
      tipo: readString(body.tipo),
      descripcion: body.descripcion === undefined ? undefined : readString(body.descripcion),
      nombreMalla3d: readString(body.nombreMalla3d),
      activo: body.activo
    };
    finishValidation(errors, next);
  };
}

function validateCompatibilidadBody(req, res, next) {
  const { vehiculoId, accesorioId } = req.body || {};
  const errors = [];
  if (!isPositiveInt(vehiculoId)) errors.push('Selecciona un vehículo válido.');
  if (!isPositiveInt(accesorioId)) errors.push('Selecciona un accesorio válido.');
  req.body = { vehiculoId, accesorioId };
  finishValidation(errors, next);
}

module.exports = {
  validateMarcaBody,
  validateCategoriaBody,
  validateColorBody,
  validateAcabadoBody,
  validateVehiculoBody,
  validateEstadoBody,
  validateComponenteBody,
  validateAccesorioBody,
  validateCompatibilidadBody
};
