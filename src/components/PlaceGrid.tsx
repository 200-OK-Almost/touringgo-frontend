import type { LugarResumenDto } from "../api/types";
import { useViewportWidth } from "../hooks/useViewportWidth";
import EmptyState from "./EmptyState";
import ErrorState from "./ErrorState";
import PlaceCard from "./PlaceCard";
import PlaceCardSkeleton from "./PlaceCardSkeleton";
import "./PlaceGrid.css";

interface PlaceGridProps {
  lugares: LugarResumenDto[] | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onClearFilters: () => void;
  onSelect: (lugar: LugarResumenDto) => void;
}

function obtenerColumnas(viewportWidth: number): number {
  if (viewportWidth <= 480) return 1;
  if (viewportWidth <= 768) return 2;
  if (viewportWidth <= 1024) return 3;
  return 4;
}

export default function PlaceGrid({
  lugares,
  loading,
  error,
  onRetry,
  onClearFilters,
  onSelect,
}: PlaceGridProps) {
  const columnas = obtenerColumnas(useViewportWidth());

  if (loading) {
    return (
      <div className="place-grid">
        {Array.from({ length: 8 }).map((_, i) => (
          <PlaceCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onReintentar={onRetry} />;
  }

  if (!lugares || lugares.length === 0) {
    return <EmptyState onLimpiar={onClearFilters} />;
  }

  return (
    <div className="place-grid">
      {lugares.map((lugar, index) => (
        <PlaceCard
          key={lugar.id}
          lugar={lugar}
          revealIndex={index % columnas}
          onClick={() => onSelect(lugar)}
        />
      ))}
    </div>
  );
}
