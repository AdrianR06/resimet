import { useState } from 'react';
import { BadgeCheck, Clock, GraduationCap, RotateCcw, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Button from '../ui/Button';
import Card from '../ui/Card';

const CAMPO_INPUT =
  'block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

const CAMPO_SELECT = `campo-select ${CAMPO_INPUT}`;

const FILTROS_ESTADO = [
  { value: 'pendientes', label: 'Pendientes por verificar' },
  { value: 'verificados', label: 'Verificados' },
  { value: 'todos', label: 'Todos' },
];

const FILTROS_ROL = [
  { value: 'todos', label: 'Todos los roles' },
  { value: 'aspirante', label: 'Aspirantes' },
  { value: 'actual', label: 'Estudiantes actuales' },
];

const LABEL_VIA_INGRESO = {
  PDU: 'PDU',
  CPES: 'CPES',
  BI: 'BI',
  Extension: 'Extensión',
};

export default function TabEstudiantes({
  estudiantes = [],
  correosPorEstudiante = {},
  onRefrescar,
}) {
  const [filtroEstado, setFiltroEstado] = useState('pendientes');
  const [filtroRol, setFiltroRol] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const totalPendientes = estudiantes.filter((e) => !e.verificado).length;
  const totalVerificados = estudiantes.length - totalPendientes;

  const termino = busqueda.trim().toLowerCase();

  const filtrados = estudiantes.filter((est) => {
    if (filtroEstado === 'pendientes' && est.verificado) return false;
    if (filtroEstado === 'verificados' && !est.verificado) return false;
    if (filtroRol !== 'todos' && est.rol !== filtroRol) return false;

    if (termino) {
      const texto = [
        est.nombres,
        est.apellidos,
        est.carnet,
        est.cedula,
        est.via_ingreso,
        est.comprobante_admision,
        est.estado_procedencia,
        correosPorEstudiante[est.id],
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!texto.includes(termino)) return false;
    }

    return true;
  });

  async function alternarVerificacion(est) {
    if (!supabase) return;
    setBusyId(est.id);
    setErrorMsg('');

    const { error } = await supabase
      .from('estudiante')
      .update({ verificado: !est.verificado })
      .eq('id', est.id);

    setBusyId(null);

    if (error) {
      setErrorMsg(`No se pudo actualizar la verificación: ${error.message}`);
      return;
    }

    onRefrescar?.();
  }

  return (
    <div className="space-y-6">
      {/* Resumen */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="border border-line p-4">
          <p className="text-xs font-medium text-ink-subtle">Pendientes por verificar</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-unimet-orange-ink">
            {totalPendientes}
          </p>
        </Card>
        <Card className="border border-line p-4">
          <p className="text-xs font-medium text-ink-subtle">Verificados</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
            {totalVerificados}
          </p>
        </Card>
        <Card className="border border-line p-4">
          <p className="text-xs font-medium text-ink-subtle">Total registrados</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-unimet-blue">
            {estudiantes.length}
          </p>
        </Card>
      </div>

      {/* Filtros */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="est-adm-estado"
            className="mb-1 block text-xs font-semibold text-ink-muted"
          >
            Estado de verificación
          </label>
          <select
            id="est-adm-estado"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className={CAMPO_SELECT}
          >
            {FILTROS_ESTADO.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="est-adm-rol" className="mb-1 block text-xs font-semibold text-ink-muted">
            Tipo de perfil
          </label>
          <select
            id="est-adm-rol"
            value={filtroRol}
            onChange={(e) => setFiltroRol(e.target.value)}
            className={CAMPO_SELECT}
          >
            {FILTROS_ROL.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="est-adm-buscar"
            className="mb-1 block text-xs font-semibold text-ink-muted"
          >
            Buscar por nombre o documento
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-subtle"
            />
            <input
              id="est-adm-buscar"
              type="search"
              placeholder="Nombre, correo, carnet, cédula o vía…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className={`${CAMPO_INPUT} pl-10`}
            />
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-control border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Listado */}
      {filtrados.length === 0 ? (
        <Card className="border border-line p-6 text-center text-sm text-ink-muted">
          No hay estudiantes ni aspirantes que coincidan con estos filtros.
        </Card>
      ) : (
        <div className="space-y-3">
          {filtrados.map((est) => {
            const programas = (est.estudiante_programa || [])
              .map((ep) => ep.programa?.nombre)
              .filter(Boolean);
            const ocupado = busyId === est.id;

            return (
              <Card key={est.id} as="article" className="border border-line p-5 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          est.verificado
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-unimet-orange-100 text-unimet-orange-ink'
                        }`}
                      >
                        {est.verificado ? (
                          <BadgeCheck aria-hidden="true" className="size-3.5" />
                        ) : (
                          <Clock aria-hidden="true" className="size-3.5" />
                        )}
                        {est.verificado ? 'Verificado' : 'Pendiente verificación'}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-full bg-unimet-blue-50 px-2.5 py-0.5 text-xs font-semibold text-unimet-blue">
                        <GraduationCap aria-hidden="true" className="size-3.5" />
                        {est.rol === 'actual' ? 'Estudiante actual' : 'Aspirante'}
                      </span>

                      <span className="text-xs text-ink-subtle">
                        Registrado el {new Date(est.creado_en).toLocaleDateString('es-VE')}
                      </span>
                    </div>

                    <p className="text-base font-semibold text-ink">
                      {est.nombres} {est.apellidos}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                      {correosPorEstudiante[est.id] && (
                        <span>
                          Correo:{' '}
                          <a
                            href={`mailto:${correosPorEstudiante[est.id]}`}
                            className="font-semibold text-unimet-blue underline hover:text-unimet-orange-ink"
                          >
                            {correosPorEstudiante[est.id]}
                          </a>
                        </span>
                      )}
                      {est.carnet && (
                        <span>
                          Carnet: <strong className="text-ink">{est.carnet}</strong>
                        </span>
                      )}
                      {est.cedula && (
                        <span>
                          Cédula: <strong className="text-ink">{est.cedula}</strong>
                        </span>
                      )}
                      {est.via_ingreso && (
                        <span>
                          Vía de ingreso:{' '}
                          <strong className="text-ink">
                            {LABEL_VIA_INGRESO[est.via_ingreso] || est.via_ingreso}
                          </strong>
                        </span>
                      )}
                      {est.fecha_probable_ingreso && (
                        <span>
                          Ingreso estimado:{' '}
                          <strong className="text-ink">
                            {new Date(`${est.fecha_probable_ingreso}T12:00:00`).toLocaleDateString(
                              'es-VE'
                            )}
                          </strong>
                        </span>
                      )}
                      {est.comprobante_admision && (
                        <span>
                          Comprobante:{' '}
                          <strong className="text-ink">{est.comprobante_admision}</strong>
                        </span>
                      )}
                      {est.telefono && <span>Tel: {est.telefono}</span>}
                      {est.estado_procedencia && <span>Procedencia: {est.estado_procedencia}</span>}
                    </div>

                    {programas.length > 0 && (
                      <p className="text-xs text-ink-muted">
                        Programa: <span className="text-ink">{programas.join(', ')}</span>
                      </p>
                    )}
                  </div>

                  <div className="shrink-0">
                    {est.verificado ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={RotateCcw}
                        disabled={ocupado}
                        onClick={() => alternarVerificacion(est)}
                      >
                        {ocupado ? 'Actualizando…' : 'Revertir verificación'}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        icon={BadgeCheck}
                        disabled={ocupado}
                        onClick={() => alternarVerificacion(est)}
                      >
                        {ocupado ? 'Verificando…' : 'Verificar'}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
