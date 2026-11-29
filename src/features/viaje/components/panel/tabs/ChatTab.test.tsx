import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LugarDetalleDto } from "../../../../../api/types";
import { ApiError } from "../../../../../api/client";
import type {
  AccionPropuestaDto,
  AsistenteCapacidadesDto,
  AsistenteResponseDto,
  CambioRefinamientoDto,
  ItinerarioViewModel,
  RecomendacionLugarDto,
  ReferenciaParada,
  RefinamientoPropuestaDto,
  ViajeDto,
} from "../../../types";
import {
  aplicarAccionAsistente,
  enviarMensajeAsistente,
  getCapacidadesAsistente,
} from "../../../api/asistente";
import ChatTab from "./ChatTab";

vi.mock("../../../api/asistente", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../api/asistente")>();

  return {
    ...actual,
    enviarMensajeAsistente: vi.fn(),
    aplicarAccionAsistente: vi.fn(),
    getCapacidadesAsistente: vi.fn(),
  };
});

const enviarMensajeMock = vi.mocked(enviarMensajeAsistente);
const aplicarAccionMock = vi.mocked(aplicarAccionAsistente);
const capacidadesMock = vi.mocked(getCapacidadesAsistente);

const VIAJE_ID = "11111111-1111-1111-1111-111111111111";
const PARADA_ID = "33333333-3333-3333-3333-333333333333";
const LUGAR_ID = "44444444-4444-4444-4444-444444444444";

const CAPACIDADES_HABILITADAS: AsistenteCapacidadesDto = {
  habilitado: true,
  limites: {
    topK: 12,
    minResultados: 3,
    maxMensajeCaracteres: 1000,
    maxHistorial: 6,
    rateLimitPorUsuario: 20,
    rateLimitPorViaje: 40,
    ventanaRateLimitSegundos: 60,
  },
};

const CAPACIDADES_DESHABILITADAS: AsistenteCapacidadesDto = {
  ...CAPACIDADES_HABILITADAS,
  habilitado: false,
};

function crearViaje(): ViajeDto {
  return {
    id: VIAJE_ID,
    titulo: "Paseo por Palermo",
    tipoViaje: "Pareja",
    estado: "Planificado",
    barrio: "Palermo",
    alcanceTemporal: "DiaCompleto",
    fechaInicio: "2026-03-10",
    fechaFin: "2026-03-10",
    nivelPresupuesto: "Equilibrado",
    ritmoCaminata: "Tranquilo",
    limiteCuadrasEntreParadas: 10,
    tipoPuntoPartida: "PrimeraParada",
    codigoInvitacion: "ABC123",
    creadoPorUsuarioId: "22222222-2222-2222-2222-222222222222",
    fechaCreacion: "2026-03-01T10:00:00Z",
    fechaActualizacion: "2026-03-01T10:00:00Z",
    categoriaCodigos: ["gastronomia_clasica"],
    itinerarios: null,
  };
}

function crearLugar(): LugarDetalleDto {
  return {
    id: "55555555-5555-5555-5555-555555555555",
    nombre: "Museo de prueba",
  } as unknown as LugarDetalleDto;
}

function crearItinerario(conParada = false): ItinerarioViewModel {
  return {
    itinerario: {
      id: "66666666-6666-6666-6666-666666666666",
      viajeId: VIAJE_ID,
      numeroDia: 1,
      fecha: "2026-03-10",
      origenTipo: "PrimeraParada",
      origenDescripcion: null,
      origenLatitud: null,
      origenLongitud: null,
      version: "v1",
      paradas: [],
    },
    paradas: conParada
      ? [
          {
            parada: {
              id: PARADA_ID,
              lugarId: "55555555-5555-5555-5555-555555555555",
              turno: "Manana",
              ordenParada: 1,
              horaInicio: "09:00",
              duracionMinutos: 60,
              origenParada: "Ia",
            },
            lugar: crearLugar(),
          },
        ]
      : [],
  };
}

function crearRecomendacion(): RecomendacionLugarDto {
  return {
    lugarId: LUGAR_ID,
    nombre: "Café recomendado",
    descripcion: "Un café de especialidad",
    direccion: "Thames 1800",
    barrio: "Palermo",
    subzona: "Soho",
    latitud: -34.58,
    longitud: -58.42,
    puntuacion: 4.7,
    cantidadResenas: 120,
    nivelPrecio: 2,
    duracionMinutos: 60,
    esAireLibre: false,
    esBajoTecho: true,
    aptoNinos: true,
    accesible: true,
    fotoPortadaUrl: null,
    categorias: ["cafe_especialidad"],
    opcionesDietarias: [],
    similitud: 0.82,
    motivo: "Coincide con cafe_especialidad.",
  };
}

function crearRespuesta(
  sobrescribir: Partial<AsistenteResponseDto> = {}
): AsistenteResponseDto {
  return {
    mensaje: "Encontré 1 lugar que puede encajar en tu recorrido.",
    puedeAplicar: true,
    recomendaciones: [crearRecomendacion()],
    accion: null,
    refinamiento: null,
    aclaracion: null,
    advertencia: null,
    ...sobrescribir,
  };
}

function crearCambioRefinamiento(
  sobrescribir: Partial<CambioRefinamientoDto> = {}
): CambioRefinamientoDto {
  return {
    paradaId: PARADA_ID,
    lugarActualId: "77777777-7777-7777-7777-777777777777",
    lugarActualNombre: "Café caro",
    lugarNuevoId: LUGAR_ID,
    lugarNuevoNombre: "Café barato",
    nivelPrecioActual: 3,
    nivelPrecioNuevo: 1,
    distanciaActualMetros: 850,
    distanciaNuevaMetros: 700,
    ...sobrescribir,
  };
}

function crearRefinamiento(
  sobrescribir: Partial<RefinamientoPropuestaDto> = {}
): RefinamientoPropuestaDto {
  return {
    tipo: "MasEconomico",
    numeroDia: 1,
    version: "v1",
    cambios: [crearCambioRefinamiento()],
    ...sobrescribir,
  };
}

function crearAccionRefinamiento(
  sobrescribir: Partial<AccionPropuestaDto> = {}
): AccionPropuestaDto {
  return {
    tipo: "RefinarItinerario",
    numeroDia: 1,
    lugarId: null,
    paradaId: null,
    turno: null,
    tipoRefinamiento: "MasEconomico",
    version: "v1",
    ...sobrescribir,
  };
}

function crearRespuestaRefinamiento(
  sobrescribir: Partial<AsistenteResponseDto> = {}
): AsistenteResponseDto {
  return crearRespuesta({
    mensaje: "Puedo bajar el costo de 1 parada.",
    recomendaciones: [],
    accion: crearAccionRefinamiento(),
    refinamiento: crearRefinamiento(),
    ...sobrescribir,
  });
}

interface RenderOptions {
  itinerarioActual?: ItinerarioViewModel | null;
  referenciaParada?: ReferenciaParada | null;
  onReferenciaUsada?: () => void;
  onItinerarioActualizado?: () => Promise<void>;
}

function renderChat({
  itinerarioActual = crearItinerario(),
  referenciaParada = null,
  onReferenciaUsada = vi.fn(),
  onItinerarioActualizado = vi.fn().mockResolvedValue(undefined),
}: RenderOptions = {}) {
  render(
    <ChatTab
      viaje={crearViaje()}
      numeroDia={1}
      itinerarioActual={itinerarioActual}
      referenciaParada={referenciaParada}
      onReferenciaUsada={onReferenciaUsada}
      onItinerarioActualizado={onItinerarioActualizado}
    />
  );

  return { onItinerarioActualizado, onReferenciaUsada };
}

async function enviarTexto(texto: string) {
  const input = await screen.findByPlaceholderText("Escribe tu consulta...");

  fireEvent.change(input, { target: { value: texto } });
  fireEvent.click(screen.getByRole("button", { name: "Enviar mensaje" }));
}

beforeEach(() => {
  vi.resetAllMocks();
  capacidadesMock.mockResolvedValue(CAPACIDADES_HABILITADAS);
  aplicarAccionMock.mockResolvedValue([]);
});

describe("ChatTab", () => {
  it("muestra que Turi está pensando mientras espera la respuesta", async () => {
    let resolver: ((respuesta: AsistenteResponseDto) => void) | undefined;
    enviarMensajeMock.mockReturnValue(
      new Promise<AsistenteResponseDto>((resolve) => {
        resolver = resolve;
      })
    );

    renderChat();
    await enviarTexto("cafe");

    expect(
      await screen.findByText("Turi está pensando...")
    ).toBeInTheDocument();

    resolver?.(crearRespuesta());

    await waitFor(() => {
      expect(
        screen.queryByText("Turi está pensando...")
      ).not.toBeInTheDocument();
    });
  });

  it("envía el mensaje y muestra recomendaciones", async () => {
    enviarMensajeMock.mockResolvedValue(
      crearRespuesta({ advertencia: "Usé el catálogo filtrado." })
    );

    renderChat();
    await enviarTexto("café");

    expect(
      await screen.findByText("Encontré 1 lugar que puede encajar en tu recorrido.")
    ).toBeInTheDocument();
    expect(screen.getByText("Café recomendado")).toBeInTheDocument();
    expect(screen.getByText("Coincide con cafe_especialidad.")).toBeInTheDocument();
    expect(screen.getByText("Usé el catálogo filtrado.")).toBeInTheDocument();
    expect(enviarMensajeMock).toHaveBeenCalledWith(
      VIAJE_ID,
      expect.objectContaining({ mensaje: "café", numeroDia: 1 })
    );
  });

  it("muestra las aclaraciones y envía la opción elegida", async () => {
    enviarMensajeMock
      .mockResolvedValueOnce(
        crearRespuesta({
          mensaje: "¿A cuál parada te referís?",
          recomendaciones: [],
          aclaracion: {
            pregunta: "¿A cuál parada te referís?",
            opciones: [
              { id: "parada-1", etiqueta: "Café Uno (Mañana)" },
              { id: "parada-2", etiqueta: "Café Dos (Tarde)" },
            ],
          },
        })
      )
      .mockResolvedValueOnce(
        crearRespuesta({ mensaje: "Encontré 1 lugar para reemplazar." })
      );

    renderChat();
    await enviarTexto("Reemplazá el café por un bar");

    fireEvent.click(
      await screen.findByRole("button", { name: "Café Uno (Mañana)" })
    );

    await waitFor(() => {
      expect(enviarMensajeMock).toHaveBeenCalledTimes(2);
    });
    expect(enviarMensajeMock).toHaveBeenLastCalledWith(
      VIAJE_ID,
      expect.objectContaining({
        mensaje: "Reemplazá Café Uno (Mañana) por un bar",
        numeroDia: 1,
      })
    );
    expect(
      screen.queryByRole("button", { name: "Café Dos (Tarde)" })
    ).not.toBeInTheDocument();
  });

  it("conserva el nuevo lugar al responder una aclaración con en vez de", async () => {
    enviarMensajeMock
      .mockResolvedValueOnce(
        crearRespuesta({
          mensaje: "¿A cuál parada te referís?",
          recomendaciones: [],
          aclaracion: {
            pregunta: "¿A cuál parada te referís?",
            opciones: [{ id: "parada-1", etiqueta: "Museo (Tarde)" }],
          },
        })
      )
      .mockResolvedValueOnce(crearRespuesta());

    renderChat();
    await enviarTexto("En vez de la última parada, poné un bar");

    fireEvent.click(
      await screen.findByRole("button", { name: "Museo (Tarde)" })
    );

    await waitFor(() => {
      expect(enviarMensajeMock).toHaveBeenCalledTimes(2);
    });
    expect(enviarMensajeMock).toHaveBeenLastCalledWith(
      VIAJE_ID,
      expect.objectContaining({
        mensaje: "Reemplazá Museo (Tarde) por un bar",
      })
    );
  });

  it("aplica una recomendación agregando la parada y refresca", async () => {
    enviarMensajeMock.mockResolvedValue(crearRespuesta());
    const { onItinerarioActualizado } = renderChat();

    await enviarTexto("café");
    fireEvent.click(
      await screen.findByRole("button", { name: "Agregar al día 1" })
    );

    await waitFor(() => {
      expect(aplicarAccionMock).toHaveBeenCalledWith(VIAJE_ID, {
        tipo: "AgregarParada",
        numeroDia: 1,
        lugarId: LUGAR_ID,
        paradaId: null,
        turno: null,
        version: "v1",
      });
    });

    expect(onItinerarioActualizado).toHaveBeenCalled();
    expect(
      await screen.findByText(/agregué “Café recomendado” al día 1/)
    ).toBeInTheDocument();
  });

  it("reemplaza una parada existente", async () => {
    enviarMensajeMock.mockResolvedValue(crearRespuesta());
    renderChat({ itinerarioActual: crearItinerario(true) });

    await enviarTexto("café");
    const selector = await screen.findByRole("combobox", {
      name: "Reemplazar una parada",
    });

    fireEvent.change(selector, { target: { value: PARADA_ID } });

    await waitFor(() => {
      expect(aplicarAccionMock).toHaveBeenCalledWith(VIAJE_ID, {
        tipo: "ReemplazarParada",
        numeroDia: 1,
        lugarId: LUGAR_ID,
        paradaId: PARADA_ID,
        turno: null,
        version: "v1",
      });
    });
  });

  it("muestra y aplica una propuesta de refinamiento económico", async () => {
    enviarMensajeMock.mockResolvedValue(crearRespuestaRefinamiento());
    const { onItinerarioActualizado } = renderChat();

    await enviarTexto("Hacelo más económico");

    expect(
      await screen.findByText("Refinamiento · Más económico")
    ).toBeInTheDocument();
    expect(screen.getByText("Café caro")).toBeInTheDocument();
    expect(screen.getByText("Café barato")).toBeInTheDocument();
    expect(screen.getByText("$$$ → $")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Agregar al día 1" })
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Aplicar refinamiento" })
    );

    await waitFor(() => {
      expect(aplicarAccionMock).toHaveBeenCalledWith(VIAJE_ID, {
        tipo: "RefinarItinerario",
        numeroDia: 1,
        lugarId: null,
        paradaId: null,
        turno: null,
        tipoRefinamiento: "MasEconomico",
        version: "v1",
      });
    });

    expect(onItinerarioActualizado).toHaveBeenCalled();
    expect(
      await screen.findByText("Listo, apliqué el refinamiento al itinerario.")
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Aplicar refinamiento" })
      ).not.toBeInTheDocument();
    });
  });

  it("muestra la reducción de distancia en refinamientos de cercanía", async () => {
    enviarMensajeMock.mockResolvedValue(
      crearRespuestaRefinamiento({
        mensaje: "Puedo acercar 1 parada al recorrido.",
        accion: crearAccionRefinamiento({
          tipoRefinamiento: "MasCerca",
        }),
        refinamiento: crearRefinamiento({ tipo: "MasCerca" }),
      })
    );

    renderChat();
    await enviarTexto("Que quede más cerca");

    expect(
      await screen.findByText("Refinamiento · Más cerca")
    ).toBeInTheDocument();
    expect(screen.getByText("850 m → 700 m")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Aplicar refinamiento" })
    ).toBeInTheDocument();
  });

  it("no muestra el botón de refinamiento si no puede aplicar", async () => {
    enviarMensajeMock.mockResolvedValue(
      crearRespuestaRefinamiento({
        puedeAplicar: false,
        accion: null,
      })
    );

    renderChat();
    await enviarTexto("Hacelo más económico");

    await screen.findByText("Refinamiento · Más económico");
    expect(
      screen.queryByRole("button", { name: "Aplicar refinamiento" })
    ).not.toBeInTheDocument();
  });

  it("no muestra propuesta cuando no hay cambios", async () => {
    enviarMensajeMock.mockResolvedValue(
      crearRespuesta({
        mensaje:
          "El itinerario ya está en la opción más económica que encontré.",
        recomendaciones: [],
        accion: null,
        refinamiento: null,
      })
    );

    renderChat();
    await enviarTexto("Hacelo más económico");

    expect(
      await screen.findByText(
        "El itinerario ya está en la opción más económica que encontré."
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/Refinamiento ·/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Aplicar refinamiento" })
    ).not.toBeInTheDocument();
  });

  it("muestra recargar ante un 409 al aplicar un refinamiento", async () => {
    enviarMensajeMock.mockResolvedValue(crearRespuestaRefinamiento());
    aplicarAccionMock.mockRejectedValueOnce(
      new ApiError(409, "El itinerario cambió.")
    );
    const { onItinerarioActualizado } = renderChat();

    await enviarTexto("Hacelo más económico");
    fireEvent.click(
      await screen.findByRole("button", { name: "Aplicar refinamiento" })
    );

    expect(
      await screen.findByText(
        "El itinerario cambió desde que se generó esta recomendación."
      )
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Recargar itinerario" })
    );

    await waitFor(() => {
      expect(onItinerarioActualizado).toHaveBeenCalled();
    });
  });

  it("no muestra acciones si puedeAplicar es false", async () => {
    enviarMensajeMock.mockResolvedValue(
      crearRespuesta({ puedeAplicar: false })
    );

    renderChat();
    await enviarTexto("café");
    await screen.findByText("Café recomendado");

    expect(
      screen.queryByRole("button", { name: "Agregar al día 1" })
    ).not.toBeInTheDocument();
  });

  it("bloquea el chat si el asistente está deshabilitado", async () => {
    capacidadesMock.mockResolvedValue(CAPACIDADES_DESHABILITADAS);

    renderChat();

    expect(
      await screen.findByText(
        "El asistente no está habilitado en este entorno."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Asistente no disponible")
    ).toBeDisabled();
  });

  it("muestra una acción para recargar ante un 409", async () => {
    enviarMensajeMock.mockResolvedValue(crearRespuesta());
    aplicarAccionMock.mockRejectedValueOnce(
      new ApiError(409, "El itinerario cambió.")
    );
    const { onItinerarioActualizado } = renderChat();

    await enviarTexto("café");
    fireEvent.click(
      await screen.findByRole("button", { name: "Agregar al día 1" })
    );

    expect(
      await screen.findByText(
        "El itinerario cambió desde que se generó esta recomendación."
      )
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Recargar itinerario" })
    );

    await waitFor(() => {
      expect(onItinerarioActualizado).toHaveBeenCalled();
    });
  });

  it("muestra los segundos de espera ante un 429 y restaura el mensaje", async () => {
    enviarMensajeMock.mockRejectedValueOnce(
      new ApiError(429, "Demasiadas consultas.", 7)
    );

    renderChat();
    await enviarTexto("café");

    expect(
      await screen.findByText("Podés reintentar en 7 segundos.")
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText(
        "Escribe tu consulta..."
      )
    ).toHaveValue("café");
  });

  it("muestra la referencia de cercanía y la envía en el próximo mensaje", async () => {
    enviarMensajeMock.mockResolvedValue(crearRespuesta());
    const referencia: ReferenciaParada = {
      lugarId: LUGAR_ID,
      nombre: "Museo eliminado",
      turno: "Tarde",
      numeroDia: 1,
    };
    const { onReferenciaUsada } = renderChat({
      referenciaParada: referencia,
    });

    expect(screen.getByText(/Cerca de Museo eliminado/)).toBeInTheDocument();

    await enviarTexto("Recomendame un bar cerca");

    await waitFor(() => {
      expect(enviarMensajeMock).toHaveBeenCalledWith(
        VIAJE_ID,
        expect.objectContaining({ referenciaLugarId: LUGAR_ID })
      );
      expect(onReferenciaUsada).toHaveBeenCalled();
    });
  });

  it("permite quitar la referencia desde el chip", () => {
    const onReferenciaUsada = vi.fn();

    renderChat({
      referenciaParada: {
        lugarId: LUGAR_ID,
        nombre: "Museo eliminado",
        turno: "Tarde",
        numeroDia: 1,
      },
      onReferenciaUsada,
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Quitar referencia de cercanía" })
    );

    expect(onReferenciaUsada).toHaveBeenCalled();
  });

  it("ignora una referencia de otro día", async () => {
    enviarMensajeMock.mockResolvedValue(crearRespuesta());

    renderChat({
      referenciaParada: {
        lugarId: LUGAR_ID,
        nombre: "Museo eliminado",
        turno: "Tarde",
        numeroDia: 2,
      },
    });

    expect(screen.queryByText(/Cerca de Museo eliminado/)).not.toBeInTheDocument();

    await enviarTexto("café");

    await waitFor(() => {
      expect(enviarMensajeMock).toHaveBeenCalledWith(
        VIAJE_ID,
        expect.objectContaining({ referenciaLugarId: null })
      );
    });
  });

  it("mantiene la referencia si falla el envío", async () => {
    enviarMensajeMock.mockRejectedValue(new ApiError(500, "fallo de prueba"));
    const onReferenciaUsada = vi.fn();

    renderChat({
      referenciaParada: {
        lugarId: LUGAR_ID,
        nombre: "Museo eliminado",
        turno: "Tarde",
        numeroDia: 1,
      },
      onReferenciaUsada,
    });

    await enviarTexto("café");

    expect(await screen.findByText("fallo de prueba")).toBeInTheDocument();
    expect(onReferenciaUsada).not.toHaveBeenCalled();
  });

  it("ajusta la altura del textarea y respeta el maximo", async () => {
    renderChat();

    const input = await screen.findByLabelText(
      "Escribe una consulta a tu asistente de viaje"
    );
    await waitFor(() => expect(input).not.toBeDisabled());

    let scrollHeight = 120;
    Object.defineProperty(input, "scrollHeight", {
      configurable: true,
      get: () => scrollHeight,
    });

    fireEvent.change(input, {
      target: { value: "linea 1\nlinea 2\nlinea 3" },
    });

    await waitFor(() => {
      expect(input.style.height).toBe("120px");
      expect(input.style.overflowY).toBe("hidden");
    });

    scrollHeight = 300;
    fireEvent.change(input, {
      target: { value: "linea 1\nlinea 2\nlinea 3\nlinea 4\nlinea 5" },
    });

    await waitFor(() => {
      expect(input.style.height).toBe("144px");
      expect(input.style.overflowY).toBe("auto");
    });
  });

  it("resetea el textarea al enviar y mantiene el boton al costado", async () => {
    enviarMensajeMock.mockResolvedValue(crearRespuesta());
    renderChat();

    const input = await screen.findByLabelText(
      "Escribe una consulta a tu asistente de viaje"
    );
    const send = screen.getByRole("button", { name: "Enviar mensaje" });

    await waitFor(() => expect(input).not.toBeDisabled());

    expect(input.parentElement).toHaveClass("chat-tab__input-box");
    expect(input.parentElement?.parentElement).toHaveClass("chat-tab__input-row");
    expect(send.parentElement).toBe(input.parentElement?.parentElement);
    expect(send.closest(".chat-tab__input-box")).toBeNull();
    expect(send).toBeDisabled();

    Object.defineProperty(input, "scrollHeight", {
      configurable: true,
      get: () => 120,
    });

    fireEvent.change(input, { target: { value: "cafe" } });

    await waitFor(() => {
      expect(input.style.height).toBe("120px");
      expect(send).not.toBeDisabled();
    });

    fireEvent.click(send);

    await waitFor(() => {
      expect(input).toHaveValue("");
      expect(input.style.height).toBe("");
      expect(input.style.overflowY).toBe("hidden");
    });
  });
});
