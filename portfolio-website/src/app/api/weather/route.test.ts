/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { GET } from "./route";
import { mapWmoCodeToCondition } from "@/lib/weather";

const ORIG_FETCH = global.fetch;

afterEach(() => {
  global.fetch = ORIG_FETCH;
});

describe("mapWmoCodeToCondition", () => {
  test("maps WMO weather codes to clear, mist, rain, and snow", () => {
    expect(mapWmoCodeToCondition(0)).toBe("clear");
    expect(mapWmoCodeToCondition(2)).toBe("clear");
    expect(mapWmoCodeToCondition(45)).toBe("mist");
    expect(mapWmoCodeToCondition(61)).toBe("rain");
    expect(mapWmoCodeToCondition(95)).toBe("rain");
    expect(mapWmoCodeToCondition(73)).toBe("snow");
    expect(mapWmoCodeToCondition(85)).toBe("snow");
  });
});

describe("GET /api/weather", () => {
  test("uses Vercel geo headers and maps Open-Meteo response cleanly", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        current: { weather_code: 63, temperature_2m: 18.6 },
      }),
    }) as unknown as typeof fetch;

    const req = new NextRequest("http://localhost:3000/api/weather", {
      headers: {
        "x-vercel-ip-latitude": "51.5072",
        "x-vercel-ip-longitude": "-0.1276",
        "x-vercel-ip-city": "London",
      },
    });

    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      condition: "rain",
      temperatureC: 19,
      city: "London",
    });
  });

  test("falls back gracefully to clear when Open-Meteo fails", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("timeout")) as unknown as typeof fetch;

    const req = new NextRequest("http://localhost:3000/api/weather");
    const res = await GET(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.condition).toBe("clear");
  });
});
