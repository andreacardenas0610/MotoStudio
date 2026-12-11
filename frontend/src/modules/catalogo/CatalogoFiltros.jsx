export function CatalogoFiltros({ valores, filtros, onCambio, onLimpiar }) {
  const hayFiltros = Boolean(valores.q || valores.marcaId || valores.categoriaId);

  return (
    <form
      className="ms-filters"
      role="search"
      onSubmit={(event) => event.preventDefault()}
      aria-label="Filtros del catálogo"
    >
      <div className="ms-filter-chips" role="group" aria-label="Categorías de motocicleta">
        <button
          type="button"
          className={`ms-chip${valores.categoriaId ? '' : ' is-active'}`}
          onClick={() => onCambio({ categoriaId: '' })}
        >
          Todas
        </button>
        {filtros.categorias.map((categoria) => (
          <button
            key={categoria.id}
            type="button"
            className={`ms-chip${String(categoria.id) === String(valores.categoriaId) ? ' is-active' : ''}`}
            onClick={() => onCambio({ categoriaId: String(categoria.id) })}
          >
            {categoria.nombre}
          </button>
        ))}
      </div>
      <div className="ms-field" style={{ margin: 0 }}>
        <label className="ms-label" htmlFor="filtro-q">
          Buscar
        </label>
        <input
          id="filtro-q"
          className="ms-input"
          type="search"
          placeholder="Modelo, marca o categoría…"
          value={valores.q}
          onChange={(event) => onCambio({ q: event.target.value })}
        />
      </div>
      <div className="ms-field" style={{ margin: 0 }}>
        <label className="ms-label" htmlFor="filtro-marca">
          Marca
        </label>
        <select
          id="filtro-marca"
          className="ms-select"
          value={valores.marcaId}
          onChange={(event) => onCambio({ marcaId: event.target.value })}
        >
          <option value="">Todas las marcas</option>
          {filtros.marcas.map((marca) => (
            <option key={marca.id} value={marca.id}>
              {marca.nombre}
            </option>
          ))}
        </select>
      </div>
      <div className="ms-field" style={{ margin: 0 }}>
        <label className="ms-label" htmlFor="filtro-categoria">
          Categoría
        </label>
        <select
          id="filtro-categoria"
          className="ms-select"
          value={valores.categoriaId}
          onChange={(event) => onCambio({ categoriaId: event.target.value })}
        >
          <option value="">Todas las categorías</option>
          {filtros.categorias.map((categoria) => (
            <option key={categoria.id} value={categoria.id}>
              {categoria.nombre}
            </option>
          ))}
        </select>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end' }}>
        <button
          type="button"
          className="ms-btn ms-btn-ghost ms-btn-sm"
          onClick={onLimpiar}
          disabled={!hayFiltros}
        >
          Limpiar filtros
        </button>
      </div>
    </form>
  );
}
