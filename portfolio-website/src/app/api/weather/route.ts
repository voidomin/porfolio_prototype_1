import { NextRequest, NextResponse } from "next/server";
import { mapWmoCodeToCondition, type WeatherCondition } from "@/lib/weather";

interface GeoCoords {
  lat: number;
  lon: number;
  city: string;
}

const FALLBACK_COORDS: GeoCoords = {
  lat: 12.9716,
  lon: 77.5946,
  city: "Bangalore",
};

async function resolveVisitorLocation(req: NextRequest): Promise<GeoCoords> {
  // 1. Prefer Vercel Edge geo headers in production (zero extra network hop)
  const vLat = req.headers.get("x-vercel-ip-latitude");
  const vLon = req.headers.get("x-vercel-ip-longitude");
  const vCity = req.headers.get("x-vercel-ip-city");
  if (vLat && vLon) {
    const lat = Number(vLat);
    const lon = Number(vLon);
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      return {
        lat,
        lon,
        city: vCity ? decodeURIComponent(vCity) : "Your sky",
      };
    }
  }

  // 2. Local/non-Vercel fallback: best-effort IP geolocation with short timeout
  try {
    const geoRes = await fetch("https://ipapi.co/json/", {
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 3600 },
    });
    if (geoRes.ok) {
      const data = (await geoRes.json()) as {
        latitude?: number;
        longitude?: number;
        city?: string;
      };
      if (typeof data.latitude === "number" && typeof data.longitude === "number") {
        return {
          lat: data.latitude,
          lon: data.longitude,
          city: data.city || "Local sky",
        };
      }
    }
  } catch {
    // Fall through to Bangalore default
  }

  return FALLBACK_COORDS;
}

export async function GET(req: NextRequest) {
  try {
    const loc = await resolveVisitorLocation(req);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=weather_code,temperature_2m`;

    const res = await fetch(url, {
      signal: AbortSignal.timeout(3500),
      next: { revalidate: 900 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { condition: "clear" as WeatherCondition, temperatureC: null, city: loc.city },
        { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
      );
    }

    const data = (await res.json()) as {
      current?: { weather_code?: number; temperature_2m?: number };
    };
    const code = data.current?.weather_code ?? 0;
    const temp =
      typeof data.current?.temperature_2m === "number"
        ? Math.round(data.current.temperature_2m)
        : null;

    return NextResponse.json(
      {
        condition: mapWmoCodeToCondition(code),
        temperatureC: temp,
        city: loc.city,
      },
      { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" } }
    );
  } catch {
    return NextResponse.json(
      { condition: "clear" as WeatherCondition, temperatureC: null, city: FALLBACK_COORDS.city },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  }
}
