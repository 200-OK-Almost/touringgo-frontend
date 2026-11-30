import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { IoPencilOutline, IoTrashOutline } from "react-icons/io5";
import { Modal } from "../../../components/Modal";
import type { ViajeDto } from "../../viaje/types";
import {
  actualizarViaje,
  construirViajeUpdateDto,
  eliminarViaje,
  getMiembrosViaje,
  getMisViajes,
} from "../../viaje/api/viajes";
import { Link } from "react-router-dom";
import "./MisViajesModal.css";
import { barrioLabel, capitalize } from "../../../lib/format";
import {
  construirDiasViaje,
  obtenerBarriosPorDia,
} from "../../viaje/lib/diasViaje";
import { TITULO_VIAJE_POR_DEFECTO } from "../../viaje/lib/viajeTitulo";
import { useAuth } from "../../auth/auth-context";

function formatearFechaCreacion(fecha: string): string {
  const [soloFecha] = fecha.split("T");
  return soloFecha || "—";
}
export interface MisViajesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function MisViajesModal({ isOpen, onClose }: MisViajesModalProps) {
  const { user } = useAuth()

  const [viajes, setViajes] = useState<ViajeDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tituloDraft, setTituloDraft] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleClose = () => {
    setEditingId(null);
    setTituloDraft("");
    setSavingId(null);
    setConfirmDeleteId(null);
    setDeletingId(null);
    setActionError(null);
    onClose();
    setTimeout(() => {}, 300); // Espera a la animación de cierre
  };

  function handleIniciarEdicion(viaje: ViajeDto) {
    setEditingId(viaje.id);
    setTituloDraft(viaje.titulo ?? "");
    setConfirmDeleteId(null);
    setActionError(null);
  }

  function handleCancelarEdicion() {
    if (savingId) return;
    setEditingId(null);
    setTituloDraft("");
    setActionError(null);
  }

  function handleSolicitarEliminacion(viaje: ViajeDto) {
    setEditingId(null);
    setTituloDraft("");
    setConfirmDeleteId(viaje.id);
    setActionError(null);
  }

  function handleCancelarEliminacion() {
    if (deletingId) return;
    setConfirmDeleteId(null);
    setActionError(null);
  }

  async function handleEliminarViaje(viaje: ViajeDto) {
    setDeletingId(viaje.id);
    setActionError(null);

    try {
      await eliminarViaje(viaje.id);
      setViajes((prev) => prev.filter((item) => item.id !== viaje.id));
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "No se pudo eliminar el viaje.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function handleGuardarTitulo(
    event: FormEvent<HTMLFormElement>,
    viaje: ViajeDto,
  ) {
    event.preventDefault();

    const titulo = tituloDraft.trim();
    if (!titulo) {
      setActionError("El título no puede estar vacío.");
      return;
    }

    setSavingId(viaje.id);
    setActionError(null);

    try {
      const actualizado = await actualizarViaje(
        viaje.id,
        construirViajeUpdateDto(viaje, titulo),
      );
      setViajes((prev) =>
        prev.map((item) => (item.id === viaje.id ? actualizado : item)),
      );
      setEditingId(null);
      setTituloDraft("");
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "No se pudo actualizar el título.",
      );
    } finally {
      setSavingId(null);
    }
  }

  function handleTituloKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      handleCancelarEdicion();
    }
  }

  useEffect(() => {
    // Evitar la petición si el modal no está abierto
    if (!isOpen) return;

    let isMounted = true;
    async function cargarViajes() {
      setLoading(true);
      setError(null);
      try {
        const viajesData = await getMisViajes();
        if (isMounted) {
          setViajes(Array.isArray(viajesData.items) ? viajesData.items : []);
        }
      } catch {
        if (isMounted) {
          setError("No se pudieron cargar tus viajes.");
          setViajes([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    cargarViajes();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);
  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={"Mis viajes"} 
      size="md" 
      className="profile-modal mis-viajes-modal"
    >
      <div className="mis-viajes">
        {loading ? (
          <>
            {/* <p className="text-muted">Cargando tus viajes...</p> */}
            {Array.from({ length: 8 }, () => (
              <div
                className="skeleton"
                style={{ height: "57px", width: "100%", borderRadius: "4px" }}
              />
            ))}
          </>
        ) : error ? (
          <p className="text-muted">{error}</p>
        ) : viajes.length === 0 ? (
          <p className="text-muted">Aún no tienes viajes creados.</p>
        ) : (
          viajes.map((viaje) => {
            const cantidadDias = construirDiasViaje(
              viaje.fechaInicio,
              viaje.fechaFin,
              viaje.itinerarios,
            ).dias.length;
            const textoDias =
              cantidadDias === 1 ? "1 Día" : `${cantidadDias} Días`;
            const tituloViaje = viaje.titulo || TITULO_VIAJE_POR_DEFECTO;
            const barriosPorDia = obtenerBarriosPorDia(
              viaje.barrio,
              viaje.dias
            );

            return (
              <div key={viaje.id} className="viaje-item">
                {editingId === viaje.id ? (
                  <form
                    className="viaje-edit-form"
                    onSubmit={(event) => void handleGuardarTitulo(event, viaje)}
                  >
                    <input
                      type="text"
                      className="viaje-edit-input"
                      value={tituloDraft}
                      maxLength={100}
                      autoFocus
                      placeholder={tituloViaje}
                      aria-label="Título del viaje"
                      disabled={savingId === viaje.id}
                      onChange={(event) => {
                        setTituloDraft(event.target.value);
                        if (actionError) setActionError(null);
                      }}
                      onKeyDown={handleTituloKeyDown}
                    />
                    <div className="viaje-edit-actions">
                      <button
                        type="submit"
                        className="viaje-action-btn viaje-action-btn--primary"
                        disabled={savingId === viaje.id}
                      >
                        {savingId === viaje.id ? "Guardando..." : "Guardar"}
                      </button>
                      <button
                        type="button"
                        className="viaje-action-btn viaje-action-btn--secondary"
                        onClick={handleCancelarEdicion}
                        disabled={savingId === viaje.id}
                      >
                        Cancelar
                      </button>
                    </div>
                    {actionError && (
                      <p className="viaje-action-error" role="alert">
                        {actionError}
                      </p>
                    )}
                  </form>
                ) : confirmDeleteId === viaje.id ? (
                  <div className="viaje-delete-confirm">
                    <p className="viaje-delete-confirm__text">
                      ¿Eliminar <strong>“{tituloViaje}”</strong>? Esta acción no
                      se puede deshacer.
                    </p>
                    <div className="viaje-delete-confirm__actions">
                      <button
                        type="button"
                        className="viaje-action-btn viaje-action-btn--danger"
                        onClick={() => void handleEliminarViaje(viaje)}
                        disabled={deletingId === viaje.id}
                      >
                        {deletingId === viaje.id ? "Eliminando..." : "Eliminar"}
                      </button>
                      <button
                        type="button"
                        className="viaje-action-btn viaje-action-btn--secondary"
                        onClick={handleCancelarEliminacion}
                        disabled={deletingId === viaje.id}
                      >
                        Cancelar
                      </button>
                    </div>
                    {actionError && (
                      <p className="viaje-action-error" role="alert">
                        {actionError}
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    <Link
                      to={`/viajes/${viaje.id}`}
                      onClick={handleClose}
                      className="viaje-link"
                    >
                      <div className="viaje-link-left">
                        <div className="viaje-link-title">
                          <p>{tituloViaje}</p>
                          {viaje.creadoPorUsuarioId !== user?.id && 
                            <span className="attr-chip attr-chip--miembro">Miembro</span>
                          }
                        </div>

                        <p className="viaje-link-dias">
                          {barriosPorDia.map((dia) => (
                            <span key={dia.numeroDia}>
                              {barriosPorDia.length > 1
                                ? `Día ${dia.numeroDia}: `
                                : ""}
                              Salida por {barrioLabel(dia.barrio)}
                            </span>
                          ))}
                        </p>
                        <p className="viaje-link-info">
                          {capitalize(viaje.tipoViaje)}
                          <span>·</span>
                          {viaje.ritmoCaminata}
                          <span>·</span>
                          {textoDias}
                        </p>
                      </div>
                      <div className="viaje-link-right">
                        <p className="viaje-link-date">
                          {formatearFechaCreacion(viaje.fechaCreacion)}
                        </p>
                      </div>
                    </Link>
                    <div className="viaje-actions">
                      <button
                        type="button"
                        className="viaje-action-btn-icon"
                        onClick={() => handleIniciarEdicion(viaje)}
                        aria-label={`Editar título de ${tituloViaje}`}
                        title={
                          viaje.creadoPorUsuarioId !== user?.id ? "No puedes editar un viaje que no creaste" : "Editar título"
                        }
                        disabled={
                          savingId !== null || deletingId !== null || viaje.creadoPorUsuarioId !== user?.id
                        }
                      >
                        <IoPencilOutline aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="viaje-action-btn-icon viaje-action-btn-icon--danger"
                        onClick={() => handleSolicitarEliminacion(viaje)}
                        aria-label={`Eliminar ${tituloViaje}`}
                        title={
                          viaje.creadoPorUsuarioId !== user?.id ? "No puedes eliminar un viaje que no creaste" : "Eliminiar viaje"
                        }
                        disabled={
                          savingId !== null || deletingId !== null || viaje.creadoPorUsuarioId !== user?.id
                        }
                      >
                        <IoTrashOutline aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
}
export default MisViajesModal;
