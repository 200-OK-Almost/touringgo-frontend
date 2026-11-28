import type { CSSProperties } from "react";
import type { LugarResumenDto } from "../api/types";
import { barrioLabel, categoriaLabel, formatearPuntuacion, precioLabel } from "../lib/format";
import { useRevealOnScroll } from "../hooks/useRevealOnScroll";
import SmartImage from "./SmartImage";
import "./PlaceCard.css";

interface PlaceCardProps {
  lugar: LugarResumenDto;
  onClick: () => void;
  revealIndex?: number;
}

const REVEAL_DELAY_STEP_MS = 120;
const REVEAL_DELAY_MAX_INDEX = 3;

function PinIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export default function PlaceCard({ lugar, onClick, revealIndex = 0 }: PlaceCardProps) {
  const { ref, visible, shouldAnimate } = useRevealOnScroll<HTMLButtonElement>();
  const puntuacion = formatearPuntuacion(lugar.puntuacion);
  const ubicacion = lugar.subzona ? `${barrioLabel(lugar.barrio)} • ${lugar.subzona}` : barrioLabel(lugar.barrio);
  const categoria = lugar.categorias[0]
    ? categoriaLabel(lugar.categorias[0])
    : lugar.tipoLugar === "Alojamiento"
    ? "Alojamiento / Hotel"
    : "Punto de interés";

  const revealClass = shouldAnimate
    ? ` place-card--reveal${visible ? " place-card--visible" : ""}`
    : "";

  const revealStyle = shouldAnimate
    ? ({
        "--reveal-delay": `${
          Math.min(revealIndex, REVEAL_DELAY_MAX_INDEX) * REVEAL_DELAY_STEP_MS
        }ms`,
      } as CSSProperties)
    : undefined;

  return (
    <button
      ref={ref}
      type="button"
      className={`place-card${revealClass}`}
      style={revealStyle}
      onClick={onClick}
    >
      <div className="place-card__media">
        <SmartImage src={lugar.fotoPortadaUrl} alt={lugar.nombre} />
        <span className="place-card__badge place-card__badge--barrio">{ubicacion}</span>
        {puntuacion && (
          <span className="place-card__badge place-card__badge--rating">★ {puntuacion}</span>
        )}
      </div>

      <div className="place-card__body">
        <div className="place-card__meta">
          <span className="place-card__categoria">{categoria}</span>
          <span className="place-card__precio">{precioLabel(lugar.nivelPrecio)}</span>
        </div>

        <h3 className="place-card__nombre">{lugar.nombre}</h3>

        <p className="place-card__direccion">
          <PinIcon />
          {lugar.direccion}
        </p>

        <div className="place-card__chips">
          {lugar.tipoLugar === "Alojamiento" && (
            <span className="attr-chip attr-chip--alojamiento">🏨 Alojamiento</span>
          )}
          {lugar.aptoNinos && <span className="attr-chip attr-chip--ninos">👶 Niños</span>}
          {lugar.accesibleMovilidadReducida && (
            <span className="attr-chip attr-chip--accesible">♿ Accesible</span>
          )}
          {lugar.esBajoTecho && <span className="attr-chip attr-chip--bajotecho">🌧️ Bajo techo</span>}
          {lugar.esAlAireLibre && <span className="attr-chip attr-chip--aire">🌳 Aire libre</span>}
        </div>

        <span className="place-card__link">Ver detalle →</span>
      </div>
    </button>
  );
}
