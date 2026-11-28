import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MockIntersectionObserver,
  stubIntersectionObserver,
  stubMatchMedia,
} from "../test/intersectionObserver";
import { useRevealOnScroll } from "./useRevealOnScroll";

describe("useRevealOnScroll", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    stubIntersectionObserver();
    stubMatchMedia(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("alterna la visibilidad al entrar y salir para repetir la animación", () => {
    const { result, unmount } = renderHook(() =>
      useRevealOnScroll<HTMLDivElement>()
    );

    expect(result.current.shouldAnimate).toBe(true);
    expect(result.current.visible).toBe(false);

    const node = document.createElement("div");
    act(() => result.current.ref(node));

    const observer = MockIntersectionObserver.instances[0];
    expect(observer.observe).toHaveBeenCalledWith(node);

    const emitir = (isIntersecting: boolean) => {
      act(() => {
        observer.callback(
          [
            {
              isIntersecting,
              target: node,
            } as unknown as IntersectionObserverEntry,
          ],
          observer as unknown as IntersectionObserver
        );
      });
    };

    emitir(true);
    expect(result.current.visible).toBe(true);
    expect(observer.unobserve).not.toHaveBeenCalledWith(node);

    emitir(false);
    expect(result.current.visible).toBe(false);

    emitir(true);
    expect(result.current.visible).toBe(true);

    unmount();
    expect(observer.unobserve).toHaveBeenCalledWith(node);
  });

  it("no anima con prefers-reduced-motion", () => {
    stubMatchMedia(true);

    const { result } = renderHook(() => useRevealOnScroll<HTMLDivElement>());

    expect(result.current.shouldAnimate).toBe(false);
    expect(result.current.visible).toBe(false);
  });

  it("no anima si no existe IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);

    const { result } = renderHook(() => useRevealOnScroll<HTMLDivElement>());

    expect(result.current.shouldAnimate).toBe(false);
  });
});
