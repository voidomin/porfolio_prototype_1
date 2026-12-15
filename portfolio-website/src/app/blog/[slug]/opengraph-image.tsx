import { ImageResponse } from "next/og";
import { blogPosts } from "@/data/portfolio";

export const alt = "Article — Akash";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export default async function BlogOGImage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const post = blogPosts.find((p) => p.slug === slug);

  const title = post?.title ?? "Field Notes & Engineering Writing";
  const excerpt = post?.excerpt ?? "Notes on systems, data science, and craft by Akash.";
  const category = post?.category ?? "Writing";
  const readTime = post?.readingTime ? `${post.readingTime} min read` : "Article";
  const tags = (post?.tags ?? []).slice(0, 4);

  return new ImageResponse(
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "68px 76px",
        background: "linear-gradient(135deg, #0b101d 0%, #151b30 48%, #102027 85%, #070b12 100%)",
        fontFamily: "sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Warm twilight accent glow */}
      <div
        style={{
          position: "absolute",
          top: "-110px",
          right: "-90px",
          width: "500px",
          height: "500px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(240,180,41,0.16) 0%, transparent 70%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "-100px",
          left: "-80px",
          width: "440px",
          height: "440px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(129,140,248,0.14) 0%, transparent 70%)",
        }}
      />

      {/* Header */}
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
            {category} · {readTime}
          </span>
        </div>
        <span style={{ color: "#94a3b8", fontSize: "16px", fontWeight: 500 }}>
          goldenhourlabs.vercel.app
        </span>
      </div>

      {/* Main title + excerpt */}
      <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "1020px" }}>
        <span
          style={{
            color: "#fafaf9",
            fontSize: title.length > 42 ? "48px" : "60px",
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </span>
        <span
          style={{
            color: "#cbd5e1",
            fontSize: "23px",
            fontWeight: 400,
            lineHeight: 1.4,
            maxWidth: "940px",
          }}
        >
          {excerpt.length > 165 ? `${excerpt.slice(0, 162)}…` : excerpt}
        </span>
      </div>

      {/* Footer tags + author */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {tags.map((tag) => (
            <div
              key={tag}
              style={{
                display: "flex",
                padding: "8px 16px",
                background: "rgba(255,255,255,0.07)",
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: "999px",
                color: "#e2e8f0",
                fontSize: "15px",
                fontWeight: 500,
              }}
            >
              {`#${tag}`}
            </div>
          ))}
        </div>
        <span style={{ color: "#94a3b8", fontSize: "16px", fontWeight: 600 }}>By Akash</span>
      </div>
    </div>,
    { ...size }
  );
}
