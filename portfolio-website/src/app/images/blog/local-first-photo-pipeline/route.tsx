import { ImageResponse } from "next/og";

const WIDTH = 1200;
const HEIGHT = 630;

export async function GET() {
  return new ImageResponse(
    <div
      style={{
        width: WIDTH,
        height: HEIGHT,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(155deg, #050912 0%, #0f1c2e 50%, #0c2224 100%)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <svg
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ position: "absolute", top: 0, left: 0 }}
      >
        {/* Subtle topographic contour arcs */}
        {[140, 210, 280, 350, 420].map((r) => (
          <circle
            key={r}
            cx="840"
            cy="280"
            r={r}
            stroke="rgba(148,163,184,0.14)"
            strokeWidth="1.5"
            fill="none"
          />
        ))}

        {/* Glowing pins */}
        {[
          { x: 760, y: 210, c: "#fb7185" },
          { x: 880, y: 270, c: "#f0b429" },
          { x: 710, y: 315, c: "#f0b429" },
          { x: 820, y: 390, c: "#38bdf8" },
        ].map((pin, idx) => (
          <g key={idx}>
            <circle cx={pin.x} cy={pin.y} r="22" fill={pin.c} opacity="0.18" />
            <circle cx={pin.x} cy={pin.y} r="8" fill={pin.c} />
          </g>
        ))}
      </svg>

      <div
        style={{
          position: "absolute",
          bottom: 48,
          left: 64,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <span
          style={{
            fontSize: 20,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "rgba(56,189,248,0.9)",
            fontFamily: "sans-serif",
          }}
        >
          Architecture · Photography
        </span>
        <span
          style={{
            fontSize: 40,
            fontWeight: 700,
            color: "#fafaf9",
            fontFamily: "sans-serif",
          }}
        >
          Local-first sync & 3D topographic atlas
        </span>
      </div>
    </div>,
    { width: WIDTH, height: HEIGHT }
  );
}
