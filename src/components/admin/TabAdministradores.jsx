import { useState } from 'react';
import { BadgeCheck, Clock, ShieldCheck, ShieldOff, UserPlus, UsersRound } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Button from '../ui/Button';
import Card from '../ui/Card';

const CAMPO =
  'mt-1 block min-h-11 w-full rounded-control border border-line bg-white px-3.5 py-2.5 text-sm text-ink ' +
  'placeholder:text-ink-subtle focus-visible:border-unimet-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-unimet-blue/30';

export default function TabAdministradores({ administradores = [], onRefrescar }) {
  const [form, setForm] = useState({ correo: '', nombre: '', cargo: '' });
  const [guardando, setGuardando] = useState(false);
  const [confirmandoCorreo, setConfirmandoCorreo] = useState(null);
  const [revocandoCorreo, setRevocandoCorreo] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [okMsg, setOkMsg] = useState('');

  async function handleAgregar(event) {
    event.preventDefault();
    if (!supabase) return;

    const correo = form.correo.trim().toLowerCase();
    const nombre = form.nombre.trim();
    const cargo = form.cargo.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      setErrorMsg('Ingresa un correo electrónico válido (ej. nombre@unimet.edu.ve).');
      return;
    }
    if (nombre.length < 2) {
      setErrorMsg('Ingresa el nombre completo de la persona autorizada.');
      return;
    }

    setErrorMsg('');
    setOkMsg('');
    setGuardando(true);

    const { data, error } = await supabase.rpc('agregar_administrador_correo', {
      p_correo: correo,
      p_nombre: nombre,
      p_cargo: cargo || null,
    });

    setGuardando(false);

    if (error) {
      setErrorMsg(error.message || 'No se pudo autorizar el correo de administrador.');
      return;
    }

    setForm({ correo: '', nombre: '', cargo: '' });
    setOkMsg(
      data?.estado === 'activo'
        ? `Acceso de administrador activado inmediatamente para ${correo}.`
        : `Correo ${correo} autorizado. Recibirá acceso automáticamente al iniciar sesión en RESIMET.`
    );
    onRefrescar?.();
  }

  async function handleRevocar(correo) {
    if (!supabase) return;
    setErrorMsg('');
    setOkMsg('');
    setRevocandoCorreo(correo);

    const { error } = await supabase.rpc('revocar_administrador_correo', {
      p_correo: correo,
    });

    setRevocandoCorreo(null);
    setConfirmandoCorreo(null);

    if (error) {
      setErrorMsg(error.message || 'No se pudo revocar el acceso de administrador.');
      return;
    }

    setOkMsg(`Acceso de administrador revocado para ${correo}.`);
    onRefrescar?.();
  }

  const activos = administradores.filter((a) => a.estado === 'activo').length;
  const pendientes = administradores.length - activos;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="border border-line p-4">
          <p className="text-xs font-medium text-ink-subtle">Administradores activos</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">{activos}</p>
        </Card>
        <Card className="border border-line p-4">
          <p className="text-xs font-medium text-ink-subtle">Pendientes de primer ingreso</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-unimet-orange-ink">
            {pendientes}
          </p>
        </Card>
        <Card className="border border-line p-4">
          <p className="text-xs font-medium text-ink-subtle">Total correos autorizados</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-unimet-blue">
            {administradores.length}
          </p>
        </Card>
      </div>

      {/* Formulario para autorizar nuevo correo */}
      <Card className="border border-line p-5 sm:p-6">
        <div className="flex items-start gap-2.5 text-unimet-blue">
          <UserPlus aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-5 shrink-0" />
          <div>
            <h2 className="text-h3 text-unimet-blue">Autorizar correo de administrador</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Agrega cualquier correo institucional o autorizado del equipo DDBE / RESIMET. Si la
              persona aún no ha entrado a la plataforma, su acceso se activará automáticamente en su
              primer inicio de sesión (Google o enlace mágico).
            </p>
          </div>
        </div>

        <form onSubmit={handleAgregar} className="mt-5 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="adm-correo" className="block text-xs font-semibold text-ink">
                Correo electrónico *
              </label>
              <input
                id="adm-correo"
                type="email"
                required
                placeholder="Ej. coropeza@unimet.edu.ve"
                value={form.correo}
                onChange={(e) => setForm((prev) => ({ ...prev, correo: e.target.value }))}
                className={CAMPO}
              />
            </div>

            <div>
              <label htmlFor="adm-nombre" className="block text-xs font-semibold text-ink">
                Nombre completo *
              </label>
              <input
                id="adm-nombre"
                type="text"
                required
                maxLength={120}
                placeholder="Ej. Carelis Oropeza"
                value={form.nombre}
                onChange={(e) => setForm((prev) => ({ ...prev, nombre: e.target.value }))}
                className={CAMPO}
              />
            </div>

            <div>
              <label htmlFor="adm-cargo" className="block text-xs font-semibold text-ink">
                Cargo / rol (opcional)
              </label>
              <input
                id="adm-cargo"
                type="text"
                maxLength={80}
                placeholder="Ej. Gerencia DDBE / Analista RESIMET"
                value={form.cargo}
                onChange={(e) => setForm((prev) => ({ ...prev, cargo: e.target.value }))}
                className={CAMPO}
              />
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

          {okMsg && (
            <div
              role="status"
              className="rounded-control border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
            >
              {okMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-subtle">
              Por seguridad, ningún administrador puede revocar su propio acceso ni dejar la
              plataforma sin administradores activos.
            </p>
            <Button type="submit" variant="primary" size="sm" icon={UserPlus} disabled={guardando}>
              {guardando ? 'Autorizando…' : 'Autorizar acceso'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Listado de correos autorizados */}
      <Card className="border border-line p-5 sm:p-6">
        <div className="flex items-center gap-2 text-unimet-blue">
          <UsersRound aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
          <h2 className="text-h3 text-unimet-blue">Cuentas con acceso al panel</h2>
        </div>

        {administradores.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">
            No se encontraron correos registrados. Asegúrate de haber ejecutado la migración SQL{' '}
            <code>006_ciclo_8_estados_inspeccion_y_admins.sql</code> en Supabase.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line border-t border-line">
            {administradores.map((adm) => {
              const ocupado = revocandoCorreo === adm.correo;
              const confirmando = confirmandoCorreo === adm.correo;

              return (
                <li
                  key={adm.correo}
                  className="flex flex-wrap items-center justify-between gap-4 py-4 text-sm"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">{adm.nombre}</span>
                      {adm.es_actual && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-unimet-blue-50 px-2.5 py-0.5 text-xs font-semibold text-unimet-blue">
                          <ShieldCheck aria-hidden="true" className="size-3.5" />
                          Tu cuenta
                        </span>
                      )}
                      {adm.estado === 'activo' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <BadgeCheck aria-hidden="true" className="size-3.5" />
                          Activo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-unimet-orange-100 px-2.5 py-0.5 text-xs font-semibold text-unimet-orange-ink">
                          <Clock aria-hidden="true" className="size-3.5" />
                          Pendiente de primer ingreso
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-ink-muted">
                      <span className="font-mono text-unimet-blue">{adm.correo}</span>
                      {adm.cargo ? ` · ${adm.cargo}` : ''}
                    </p>
                  </div>

                  {!adm.es_actual && (
                    <div className="flex flex-wrap items-center gap-2">
                      {confirmando ? (
                        <>
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => handleRevocar(adm.correo)}
                            className="min-h-9 rounded-control bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-50"
                          >
                            {ocupado ? 'Revocando…' : 'Confirmar revocación'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmandoCorreo(null)}
                            className="min-h-9 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmandoCorreo(adm.correo);
                            setErrorMsg('');
                            setOkMsg('');
                          }}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-control border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                        >
                          <ShieldOff aria-hidden="true" className="size-3.5" />
                          Revocar acceso
                        </button>
                      )}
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
