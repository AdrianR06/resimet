import { useState } from 'react';
import { Check, CircleCheck, Layers, MapPin, Pencil, Plus, Wallet, Wrench, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Button from '../ui/Button';
import Card from '../ui/Card';

const CAMPO =
  'block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

const CATALOGOS = [
  {
    id: 'zona',
    tabla: 'zona',
    label: 'Zonas',
    singular: 'zona',
    descripcion: 'Sectores y municipios disponibles para ubicar inmuebles y filtrar el catálogo.',
    icon: MapPin,
    maxNombre: 80,
    esZona: true,
  },
  {
    id: 'servicio',
    tabla: 'servicio',
    label: 'Servicios del inmueble',
    singular: 'servicio',
    descripcion: 'Servicios compartidos por todos los residentes del inmueble (agua, Wi-Fi, etc.).',
    icon: Wrench,
    maxNombre: 60,
    esZona: false,
  },
  {
    id: 'comodidad',
    tabla: 'comodidad',
    label: 'Comodidades de la unidad',
    singular: 'comodidad',
    descripcion: 'Equipamiento específico de cada habitación, anexo o apartamento.',
    icon: Layers,
    maxNombre: 60,
    esZona: false,
  },
  {
    id: 'forma_pago',
    tabla: 'forma_pago',
    label: 'Formas de pago',
    singular: 'forma de pago',
    descripcion: 'Métodos de pago aceptados por los proveedores registrados.',
    icon: Wallet,
    maxNombre: 60,
    esZona: false,
  },
];

const ZONA_VACIA = {
  nombre: '',
  parroquia: '',
  municipio: '',
  estado: 'Miranda',
};

function formatearError(error) {
  if (error?.code === '23505') {
    return 'Ya existe un registro con ese nombre en este catálogo.';
  }
  return error?.message || 'No se pudo guardar el cambio. Intenta de nuevo.';
}

export default function TabCatalogos({
  zonas = [],
  servicios = [],
  comodidades = [],
  formasPago = [],
  onRefrescar,
}) {
  const [activo, setActivo] = useState('zona');
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevaZona, setNuevaZona] = useState(ZONA_VACIA);

  const [editId, setEditId] = useState(null);
  const [editNombre, setEditNombre] = useState('');
  const [editZona, setEditZona] = useState(ZONA_VACIA);

  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [okMsg, setOkMsg] = useState('');

  const listas = {
    zona: zonas,
    servicio: servicios,
    comodidad: comodidades,
    forma_pago: formasPago,
  };

  const config = CATALOGOS.find((c) => c.id === activo) || CATALOGOS[0];
  const items = listas[config.id] || [];

  function cambiarCatalogo(id) {
    setActivo(id);
    setEditId(null);
    setErrorMsg('');
    setOkMsg('');
  }

  function iniciarEdicion(item) {
    setEditId(item.id);
    setErrorMsg('');
    setOkMsg('');
    if (config.esZona) {
      setEditZona({
        nombre: item.nombre || '',
        parroquia: item.parroquia || '',
        municipio: item.municipio || '',
        estado: item.estado || '',
      });
    } else {
      setEditNombre(item.nombre || '');
    }
  }

  function cancelarEdicion() {
    setEditId(null);
    setErrorMsg('');
  }

  async function crearRegistro(event) {
    event.preventDefault();
    if (!supabase) return;
    setErrorMsg('');
    setOkMsg('');

    let payload;
    if (config.esZona) {
      const nombre = nuevaZona.nombre.trim();
      const municipio = nuevaZona.municipio.trim();
      const estado = nuevaZona.estado.trim();
      const parroquia = nuevaZona.parroquia.trim();
      if (!nombre || !municipio || !estado) {
        setErrorMsg('Completa nombre, municipio y estado para registrar una zona.');
        return;
      }
      payload = {
        nombre,
        parroquia: parroquia || null,
        municipio,
        estado,
      };
    } else {
      const nombre = nuevoNombre.trim();
      if (!nombre) {
        setErrorMsg(`Escribe el nombre para la nueva ${config.singular}.`);
        return;
      }
      payload = { nombre };
    }

    setGuardando(true);
    const { error } = await supabase.from(config.tabla).insert(payload);
    setGuardando(false);

    if (error) {
      setErrorMsg(formatearError(error));
      return;
    }

    if (config.esZona) setNuevaZona(ZONA_VACIA);
    else setNuevoNombre('');
    setOkMsg(`Se agregó correctamente al catálogo de ${config.label.toLowerCase()}.`);
    onRefrescar?.();
  }

  async function guardarEdicion(event, id) {
    event.preventDefault();
    if (!supabase) return;
    setErrorMsg('');
    setOkMsg('');

    let payload;
    if (config.esZona) {
      const nombre = editZona.nombre.trim();
      const municipio = editZona.municipio.trim();
      const estado = editZona.estado.trim();
      const parroquia = editZona.parroquia.trim();
      if (!nombre || !municipio || !estado) {
        setErrorMsg('Nombre, municipio y estado son obligatorios.');
        return;
      }
      payload = {
        nombre,
        parroquia: parroquia || null,
        municipio,
        estado,
      };
    } else {
      const nombre = editNombre.trim();
      if (!nombre) {
        setErrorMsg('El nombre no puede quedar vacío.');
        return;
      }
      payload = { nombre };
    }

    setGuardando(true);
    const { error } = await supabase.from(config.tabla).update(payload).eq('id', id);
    setGuardando(false);

    if (error) {
      setErrorMsg(formatearError(error));
      return;
    }

    setEditId(null);
    setOkMsg('Cambio guardado correctamente.');
    onRefrescar?.();
  }

  return (
    <div className="space-y-6">
      {/* Selector de catálogo */}
      <div className="flex flex-wrap gap-2">
        {CATALOGOS.map((cat) => {
          const Icon = cat.icon;
          const seleccionado = cat.id === activo;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => cambiarCatalogo(cat.id)}
              aria-pressed={seleccionado}
              className={`inline-flex min-h-11 items-center gap-2 rounded-control border px-3.5 py-2 text-sm font-semibold transition-colors ${
                seleccionado
                  ? 'border-unimet-blue bg-unimet-blue-50 text-unimet-blue'
                  : 'border-line bg-white text-ink-muted hover:border-unimet-blue/40 hover:text-ink'
              }`}
            >
              <Icon aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
              <span>{cat.label}</span>
              <span className="rounded-full bg-surface-strong px-2 py-0.5 text-xs tabular-nums text-ink-muted">
                {(listas[cat.id] || []).length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Formulario de alta */}
      <Card className="border border-line p-5 sm:p-6">
        <h2 className="text-h3 text-unimet-blue">Agregar {config.singular}</h2>
        <p className="mt-1 text-sm text-ink-muted">{config.descripcion}</p>

        <form onSubmit={crearRegistro} className="mt-4 space-y-4">
          {config.esZona ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="cat-zona-nombre"
                  className="mb-1 block text-xs font-semibold text-ink-muted"
                >
                  Nombre de la zona *
                </label>
                <input
                  id="cat-zona-nombre"
                  type="text"
                  required
                  maxLength={80}
                  placeholder="Ej. Terrazas del Ávila"
                  value={nuevaZona.nombre}
                  onChange={(e) => setNuevaZona((z) => ({ ...z, nombre: e.target.value }))}
                  className={CAMPO}
                />
              </div>
              <div>
                <label
                  htmlFor="cat-zona-parroquia"
                  className="mb-1 block text-xs font-semibold text-ink-muted"
                >
                  Parroquia (opcional)
                </label>
                <input
                  id="cat-zona-parroquia"
                  type="text"
                  maxLength={80}
                  placeholder="Ej. Petare"
                  value={nuevaZona.parroquia}
                  onChange={(e) => setNuevaZona((z) => ({ ...z, parroquia: e.target.value }))}
                  className={CAMPO}
                />
              </div>
              <div>
                <label
                  htmlFor="cat-zona-municipio"
                  className="mb-1 block text-xs font-semibold text-ink-muted"
                >
                  Municipio *
                </label>
                <input
                  id="cat-zona-municipio"
                  type="text"
                  required
                  maxLength={80}
                  placeholder="Ej. Sucre"
                  value={nuevaZona.municipio}
                  onChange={(e) => setNuevaZona((z) => ({ ...z, municipio: e.target.value }))}
                  className={CAMPO}
                />
              </div>
              <div>
                <label
                  htmlFor="cat-zona-estado"
                  className="mb-1 block text-xs font-semibold text-ink-muted"
                >
                  Estado *
                </label>
                <input
                  id="cat-zona-estado"
                  type="text"
                  required
                  maxLength={40}
                  placeholder="Ej. Miranda"
                  value={nuevaZona.estado}
                  onChange={(e) => setNuevaZona((z) => ({ ...z, estado: e.target.value }))}
                  className={CAMPO}
                />
              </div>
            </div>
          ) : (
            <div className="max-w-md">
              <label
                htmlFor="cat-simple-nombre"
                className="mb-1 block text-xs font-semibold text-ink-muted"
              >
                Nombre *
              </label>
              <input
                id="cat-simple-nombre"
                type="text"
                required
                maxLength={config.maxNombre}
                placeholder={`Ej. nueva ${config.singular}`}
                value={nuevoNombre}
                onChange={(e) => setNuevoNombre(e.target.value)}
                className={CAMPO}
              />
            </div>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {errorMsg}
            </p>
          )}

          {okMsg && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-control border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
            >
              <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
              {okMsg}
            </p>
          )}

          <Button type="submit" variant="secondary" size="sm" icon={Plus} disabled={guardando}>
            {guardando ? 'Guardando…' : `Agregar ${config.singular}`}
          </Button>
        </form>
      </Card>

      {/* Listado con edición en línea */}
      <Card className="border border-line p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-h3 text-ink">
            {config.label} ({items.length})
          </h3>
          <p className="text-xs text-ink-subtle">
            Los registros no se eliminan para conservar la integridad de inmuebles y unidades.
          </p>
        </div>

        {items.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">No hay registros en este catálogo todavía.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line border-t border-line">
            {items.map((item) => {
              const editando = editId === item.id;
              return (
                <li key={item.id} className="py-3">
                  {editando ? (
                    <form
                      onSubmit={(e) => guardarEdicion(e, item.id)}
                      className="flex flex-col gap-3"
                    >
                      {config.esZona ? (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <input
                            type="text"
                            required
                            maxLength={80}
                            aria-label="Nombre de la zona"
                            value={editZona.nombre}
                            onChange={(e) => setEditZona((z) => ({ ...z, nombre: e.target.value }))}
                            className={CAMPO}
                          />
                          <input
                            type="text"
                            maxLength={80}
                            aria-label="Parroquia"
                            placeholder="Parroquia (opcional)"
                            value={editZona.parroquia}
                            onChange={(e) =>
                              setEditZona((z) => ({ ...z, parroquia: e.target.value }))
                            }
                            className={CAMPO}
                          />
                          <input
                            type="text"
                            required
                            maxLength={80}
                            aria-label="Municipio"
                            value={editZona.municipio}
                            onChange={(e) =>
                              setEditZona((z) => ({ ...z, municipio: e.target.value }))
                            }
                            className={CAMPO}
                          />
                          <input
                            type="text"
                            required
                            maxLength={40}
                            aria-label="Estado"
                            value={editZona.estado}
                            onChange={(e) => setEditZona((z) => ({ ...z, estado: e.target.value }))}
                            className={CAMPO}
                          />
                        </div>
                      ) : (
                        <div className="max-w-md">
                          <input
                            type="text"
                            required
                            maxLength={config.maxNombre}
                            aria-label={`Nombre de ${config.singular}`}
                            value={editNombre}
                            onChange={(e) => setEditNombre(e.target.value)}
                            className={CAMPO}
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="submit"
                          variant="secondary"
                          size="sm"
                          icon={Check}
                          disabled={guardando}
                        >
                          Guardar
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          icon={X}
                          onClick={cancelarEdicion}
                          disabled={guardando}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{item.nombre}</p>
                        {config.esZona && (
                          <p className="text-xs text-ink-muted">
                            {[item.parroquia, item.municipio, item.estado]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Pencil}
                        onClick={() => iniciarEdicion(item)}
                      >
                        Editar
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
