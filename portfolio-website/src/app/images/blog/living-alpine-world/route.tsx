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
        background: "linear-gradient(160deg, #070b18 0%, #111c34 52%, #1d2d44 100%)",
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
        {/* Starfield & constellation lines */}
        {[
          [160, 110],
          [240, 150],
          [320, 120],
          [380, 170],
          [820, 95],
          [940, 130],
          [1040, 88],
          [740, 180],
          [540, 80],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={3} fill="rgba(254,243,199,0.7)" />
        ))}
        <path
          d="M 160 110 L 240 150 L 320 120 L 380 170"
          stroke="rgba(253,230,138,0.35)"
          strokeWidth="1.5"
          fill="none"
        />

        {/* Glowing lunar disc */}
        <circle cx="920" cy="170" r="64" fill="rgba(240,180,41,0.14)" />
        <circle cx="920" cy="170" r="42" fill="#fef3c7" />
        <circle cx="938" cy="162" r="38" fill="#111c34" />

        {/* Layered alpine ridges */}
        <path
          d="M 0 430 L 180 320 L 360 390 L 560 270 L 760 365 L 980 285 L 1200 380 L 1200 630 L 0 630 Z"
          fill="#0f172a"
          opacity="0.75"
        />
        <path
          d="M 0 490 L 240 395 L 480 460 L 720 355 L 940 430 L 1200 370 L 1200 630 L 0 630 Z"
          fill="#090e1a"
        />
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
            color: "rgba(240,180,41,0.9)",
            fontFamily: "sans-serif",
          }}
        >
          Design Engineering · WebGL
        </span>
        <span
          style={{
            fontSize: 40,
            fontWeight: 700,
            color: "#fafaf9",
            fontFamily: "sans-serif",
          }}
        >
          Shaders, lunar phases & living weather
        </span>
      </div>
    </div>,
    { width: WIDTH, height: HEIGHT }
  );
}
