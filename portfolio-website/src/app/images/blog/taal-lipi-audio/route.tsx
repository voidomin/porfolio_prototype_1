import { ImageResponse } from "next/og";

const WIDTH = 1200;
const HEIGHT = 630;

// 16 matra coordinates around a Teentaal Taal Chakra dial
const MATRAS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 - Math.PI / 2;
  const cx = 870 + Math.cos(angle) * 155;
  const cy = 285 + Math.sin(angle) * 155;
  const isSam = i === 0;
  const isTali = i === 4 || i === 12;
  const isKhali = i === 8;
  return { i, cx, cy, isSam, isTali, isKhali };
});

export async function GET() {
  return new ImageResponse(
    <div
      style={{
        width: WIDTH,
        height: HEIGHT,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(145deg, #faf6ef 0%, #f3eadc 52%, #e8dac4 100%)",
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
        {/* Concentric acoustic tanpura / tabla resonance rings */}
        <circle
          cx="870"
          cy="285"
          r="230"
          fill="none"
          stroke="rgba(181,61,47,0.1)"
          strokeWidth="2"
        />
        <circle
          cx="870"
          cy="285"
          r="192"
          fill="none"
          stroke="rgba(181,61,47,0.16)"
          strokeWidth="1.5"
        />
        <circle
          cx="870"
          cy="285"
          r="155"
          fill="none"
          stroke="rgba(41,37,36,0.22)"
          strokeWidth="2"
        />
        <circle
          cx="870"
          cy="285"
          r="78"
          fill="rgba(255,255,255,0.65)"
          stroke="rgba(181,61,47,0.28)"
          strokeWidth="2"
        />

        {/* Sam indicator spoke */}
        <line x1="870" y1="207" x2="870" y2="142" stroke="#b53d2f" strokeWidth="3" />

        {/* 16-beat Teentaal matra nodes */}
        {MATRAS.map(({ i, cx, cy, isSam, isTali, isKhali }) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={isSam ? 14 : isTali || isKhali ? 10 : 7}
            fill={isSam ? "#b53d2f" : isTali ? "#d97706" : isKhali ? "#faf6ef" : "#292524"}
            stroke={isKhali ? "#b53d2f" : "#faf6ef"}
            strokeWidth={isKhali ? 3 : 2}
          />
        ))}

        {/* Subtle rhythmic waveform along bottom */}
        <path
          d="M 0 545 Q 90 505 180 545 T 360 545 T 540 545 T 720 545 T 900 545 T 1080 545 T 1200 545"
          fill="none"
          stroke="rgba(181,61,47,0.25)"
          strokeWidth="2.5"
        />
        <path
          d="M 0 568 Q 110 532 220 568 T 440 568 T 660 568 T 880 568 T 1100 568 T 1200 568"
          fill="none"
          stroke="rgba(41,37,36,0.14)"
          strokeWidth="1.5"
        />
      </svg>

      <div
        style={{
          position: "absolute",
          top: 90,
          left: 68,
          display: "flex",
          flexDirection: "column",
          gap: 14,
          maxWidth: 560,
        }}
      >
        <span
          style={{
            fontSize: 19,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "#b53d2f",
            fontWeight: 700,
            fontFamily: "sans-serif",
          }}
        >
          Web Audio · Offline PWA
        </span>
        <span
          style={{
            fontSize: 48,
            fontWeight: 700,
            color: "#1c1917",
            lineHeight: 1.12,
            fontFamily: "sans-serif",
          }}
        >
          Taal Lipi Studio
        </span>
        <span
          style={{
            fontSize: 24,
            color: "#57534e",
            lineHeight: 1.4,
            fontFamily: "sans-serif",
          }}
        >
          Deterministic taal cycles, 5-layer Web Audio synthesis &amp; tri-script notation
        </span>
      </div>
    </div>,
    { width: WIDTH, height: HEIGHT }
  );
}
