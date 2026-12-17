import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { projects } from "@/data/portfolio";
import { getSiteHost } from "@/lib/site";

export const alt = "Project Case Study — Akash";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export default async function ProjectOGImage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) notFound();

  const title = project.title;
  const description = project.description;
  const category = project.category;
  const tags = project.technologies.slice(0, 5);
  const host = getSiteHost();

  return new ImageResponse(
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "68px 76px",
        background: "linear-gradient(135deg, #070b14 0%, #0f1c2e 45%, #112420 80%, #090e17 100%)",
        fontFamily: "sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Subtle alpine dawn glow */}
      <div
        style={{
          position: "absolute",
          top: "-120px",
          right: "-80px",
          width: "520px",
          height: "520px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(240,180,41,0.18) 0%, transparent 70%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "-100px",
          left: "-60px",
          width: "420px",
          height: "420px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(56,189,248,0.12) 0%, transparent 70%)",
        }}
      />

      {/* Top badge */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "10px",
              height: "10px",
              borderRadius: "50%",
              background: "#f0b429",
            }}
          />
          <span
            style={{
              color: "#f0b429",
              fontSize: "15px",
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              fontWeight: 600,
            }}
          >
            Case Study · {category}
          </span>
        </div>
        <span style={{ color: "#94a3b8", fontSize: "16px", fontWeight: 500 }}>{host}</span>
      </div>

      {/* Main title + summary */}
      <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "1020px" }}>
        <span
          style={{
            color: "#fafaf9",
            fontSize: title.length > 32 ? "52px" : "64px",
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </span>
        <span
          style={{
            color: "#cbd5e1",
            fontSize: "24px",
            fontWeight: 400,
            lineHeight: 1.4,
            maxWidth: "940px",
          }}
        >
          {description.length > 155 ? `${description.slice(0, 152)}…` : description}
        </span>
      </div>

      {/* Bottom: tech chips + author */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {tags.map((tag) => (
            <div
              key={tag}
              style={{
                padding: "8px 16px",
                background: "rgba(255,255,255,0.07)",
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: "999px",
                color: "#e2e8f0",
                fontSize: "15px",
                fontWeight: 500,
              }}
            >
              {tag}
            </div>
          ))}
        </div>
        <span style={{ color: "#94a3b8", fontSize: "16px", fontWeight: 600 }}>Akash</span>
      </div>
    </div>,
    { ...size }
  );
}
