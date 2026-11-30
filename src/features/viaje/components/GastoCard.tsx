import type { GastoDto, MiembroViajeDto } from "../types";
import {
  IoCashOutline,
  IoCheckmark,
  IoPencilOutline,
  IoTimeOutline,
  IoTrashOutline,
} from "react-icons/io5";
import "./GastoCard.css";
import { useAuth } from "../../auth/auth-context";

export interface GastoCardProps {
  gasto: GastoDto;
  miembrosPorId?: Map<string, MiembroViajeDto>;
  selectable: boolean;
  selected: boolean;
  onSelectChange?: (selected: boolean) => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isConfirmingDelete?: boolean;
  isDeleting?: boolean;
  onConfirmDelete?: () => void;
  onCancelDelete?: () => void;
}

export function GastoCard({
  gasto,
  miembrosPorId,
  selectable,
  selected,
  onSelectChange,
  onEdit,
  onDelete,
  isConfirmingDelete = false,
  isDeleting = false,
  onConfirmDelete,
  onCancelDelete,
}: GastoCardProps) {
  const {user} = useAuth()

  const handleToggleSelect = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectable == false) return
    onSelectChange?.(!selected);
  };

  // Formato de moneda / monto
  const formattedMonto = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: gasto.moneda === "USD" ? "USD" : "ARS",
    maximumFractionDigits: 0,
  }).format(gasto.monto);

  // Formato de fecha "Jue 19/11 • 23:40"
  const formatFechaGasto = (fechaStr: string) => {
    if (!fechaStr) return "";
    const date = new Date(fechaStr);
    if (isNaN(date.getTime())) return fechaStr;

    const diasSemana = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    const diaNombre = diasSemana[date.getDay()];
    const dia = String(date.getDate()).padStart(2, "0");
    const mes = String(date.getMonth() + 1).padStart(2, "0");
    const horas = String(date.getHours()).padStart(2, "0");
    const minutos = String(date.getMinutes()).padStart(2, "0");

    return `${diaNombre} ${dia}/${mes} • ${horas}:${minutos}`;
  };

  // Nombre de quien pagó
  const pagador = miembrosPorId?.get(gasto.pagadoPorMiembroId);
  const nombrePagador = pagador?.nombre?.trim() || "Alguien";

  // Nombres de participantes entre los que se divide
  const divisiones = gasto.divisiones || [];
  const nombresParticipantes = divisiones.map((d) => {
    const m = miembrosPorId?.get(d.usuarioId);
    return m?.nombre?.trim() || "Miembro";
  });

  const textoDivision =
    nombresParticipantes.length > 0
      ? `entre ${nombresParticipantes.join(", ")}`
      : "";

  return (
    <div
      className={`gasto-card ${selected ? "gasto-card--selected" : ""}`}
      onClick={handleToggleSelect}
    >
      {/* Fila superior: Checkbox, Icono, Concepto + Subtítulo, Monto */}
      <div className="gasto-card__top">
        { selectable && 
          <button
            type="button"
            className={`gasto-card__checkbox ${
              selected ? "gasto-card__checkbox--checked" : ""
            }`}
            onClick={handleToggleSelect}
            aria-label={selected ? "Deseleccionar gasto" : "Seleccionar gasto"}
          >
            {selected && <IoCheckmark className="gasto-card__check-icon" />}
          </button>
        }

        <div className="gasto-card__icon-wrapper">
          <IoCashOutline className="gasto-card__icon" />
        </div>

        <div className="gasto-card__info">
          <h4 className="gasto-card__concepto" title={gasto.concepto}>
            {gasto.concepto}
          </h4>
          <p className="gasto-card__subtitulo">
            Pagó <strong>{nombrePagador}</strong>
            {textoDivision && ` • ${textoDivision}`}
          </p>
        </div>

        <div className="gasto-card__monto">{formattedMonto}</div>
      </div>

      {/* Fila inferior: Fecha/hora y botones de acción (editar y eliminar) */}
      <div className="gasto-card__bottom">
        <div className="gasto-card__fecha">
          <IoTimeOutline className="gasto-card__time-icon" />
          <span>{formatFechaGasto(gasto.fechaGasto)}</span>
        </div>

        <div className="gasto-card__actions" onClick={(e) => e.stopPropagation()}>
          {!gasto.liquidacionId && (
            isConfirmingDelete ? (
              <div className="gasto-card__confirm-actions">
                <button
                  type="button"
                  className="gasto-card__confirm-btn gasto-card__confirm-btn--danger"
                  onClick={onConfirmDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? "Eliminando..." : "Eliminar"}
                </button>
                <button
                  type="button"
                  className="gasto-card__confirm-btn gasto-card__confirm-btn--cancel"
                  onClick={onCancelDelete}
                  disabled={isDeleting}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="gasto-card__action-btn"
                  title={
                    gasto.registradoPorMiembroId !== user?.id ? "No puedes editar un gasto que no registraste" : "Editar gasto"
                  }
                  onClick={onEdit}
                  aria-label="Editar gasto"
                  disabled={gasto.registradoPorMiembroId !== user?.id}
                >
                  <IoPencilOutline />
                </button>
                <button
                  type="button"
                  className="gasto-card__action-btn gasto-card__action-btn--delete"
                  title={
                    gasto.registradoPorMiembroId !== user?.id ? "No puedes eliminar un gasto que no registraste" : "Eliminar gasto"
                  }
                  onClick={onDelete}
                  disabled={gasto.registradoPorMiembroId !== user?.id}
                  aria-label="Eliminar gasto"
                >
                  <IoTrashOutline />
                </button>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default GastoCard;
