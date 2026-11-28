import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LugarResumenDto } from "../api/types";
import {
  MockIntersectionObserver,
  stubIntersectionObserver,
  stubMatchMedia,
} from "../test/intersectionObserver";
import PlaceCard from "./PlaceCard";

function crearLugar(overrides: Partial<LugarResumenDto> = {}): LugarResumenDto {
  return {
    id: "lugar-1",
    nombre: "Lugar de prueba",
    tipoLugar: "PuntoInteres",
    barrio: "Palermo",
    subzona: null,
    direccion: "Calle 1",
    latitud: -34.58,
    longitud: -58.42,
    duracionEstimadaMinutos: 60,
    nivelPrecio: 2,
    puntuacion: 4.5,
    cantidadResenas: 100,
    esBajoTecho: true,
    esAlAireLibre: false,
    aptoNinos: true,
    accesibleMovilidadReducida: false,
    fotoPortadaUrl: null,
    categorias: [],
    distanciaMetros: null,
    ...overrides,
  };
}

describe("PlaceCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stubIntersectionObserver();
    stubMatchMedia(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("agrega las clases de aparición y el retraso escalonado", () => {
    const onClick = vi.fn();
    render(<PlaceCard lugar={crearLugar()} onClick={onClick} revealIndex={3} />);

    const card = screen.getByRole("button");
    expect(card).toHaveClass("place-card", "place-card--reveal");
    expect(card).not.toHaveClass("place-card--visible");
    expect(card.style.getPropertyValue("--reveal-delay")).toBe("360ms");

    const observer = MockIntersectionObserver.instances[0];
    expect(observer.observe).toHaveBeenCalledWith(card);

    act(() => {
      observer.callback(
        [{ isIntersecting: true, target: card } as unknown as IntersectionObserverEntry],
        observer as unknown as IntersectionObserver
      );
    });

    expect(card).toHaveClass("place-card--visible");

    fireEvent.click(card);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("no agrega clases si el usuario redujo el movimiento", () => {
    stubMatchMedia(true);

    render(<PlaceCard lugar={crearLugar()} onClick={vi.fn()} revealIndex={2} />);

    const card = screen.getByRole("button");
    expect(card).not.toHaveClass("place-card--reveal");
    expect(card.style.getPropertyValue("--reveal-delay")).toBe("");
  });

  it("no agrega clases si no existe IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);

    render(<PlaceCard lugar={crearLugar()} onClick={vi.fn()} revealIndex={1} />);

    expect(screen.getByRole("button")).not.toHaveClass("place-card--reveal");
  });
});
