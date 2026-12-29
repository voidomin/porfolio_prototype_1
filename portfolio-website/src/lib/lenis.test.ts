import type Lenis from "lenis";
import { scrollTo, setLenisInstance } from "./lenis";

describe("lenis scrollTo helper", () => {
  const originalScrollTo = window.scrollTo;
  const originalMatchMedia = window.matchMedia;

  function mockReducedMotion(matches: boolean) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: jest.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)" ? matches : false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
  }

  beforeEach(() => {
    setLenisInstance(null);
    window.scrollTo = jest.fn();
    mockReducedMotion(false);
  });

  afterEach(() => {
    setLenisInstance(null);
    window.scrollTo = originalScrollTo;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
    document.body.innerHTML = "";
  });

  it("delegates to the active Lenis instance when registered", () => {
    const lenisMock = { scrollTo: jest.fn() } as unknown as Lenis;
    setLenisInstance(lenisMock);

    scrollTo("#projects", { offset: -64 });

    expect(lenisMock.scrollTo).toHaveBeenCalledWith("#projects", { offset: -64 });
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("falls back to native smooth window.scrollTo for numeric targets", () => {
    scrollTo(420);

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 420, behavior: "smooth" });
  });

  it("uses behavior: 'auto' when prefers-reduced-motion is enabled", () => {
    mockReducedMotion(true);

    scrollTo(0);

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
  });

  it("falls back to element.scrollIntoView for selector and element targets", () => {
    const section = document.createElement("section");
    section.id = "about";
    const scrollIntoView = jest.fn();
    section.scrollIntoView = scrollIntoView;
    document.body.appendChild(section);

    scrollTo("#about");
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });

    mockReducedMotion(true);
    scrollTo(section);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: "auto" });
  });
});
