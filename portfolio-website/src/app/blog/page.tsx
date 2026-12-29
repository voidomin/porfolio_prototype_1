import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PenLine } from "lucide-react";
import { BackLink } from "@/components/ui/BackLink";
import { blogPosts } from "@/data/portfolio";

export const metadata: Metadata = {
  title: "Writing | Akash",
  description: "Notes and essays on engineering, data, and building things.",
};

export default function BlogIndexPage() {
  return (
    <main
      id="main-content"
      className="relative min-h-screen overflow-hidden bg-stone-50 pt-28 pb-24 px-6 md:pt-32"
    >
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute top-0 inset-x-0 h-[50vh] bg-[radial-gradient(ellipse_at_50%_0%,rgba(240,180,41,0.14),transparent_70%)]" />
        <div className="absolute bottom-0 right-0 w-[45vw] h-[45vh] bg-[radial-gradient(circle_at_100%_100%,rgba(90,175,90,0.08),transparent_60%)]" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto">
        <BackLink href="/" label="Back to Portfolio" variant="glass" className="mb-8" />
        <p className="text-dawn-700 text-xs font-semibold tracking-[0.3em] uppercase mb-2">
          Field Notes
        </p>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-stone-900 mb-4">Writing</h1>
        <p className="text-stone-600 mb-12">
          Notes and essays on engineering, data, and building things. ·{" "}
          <a
            href="/feed.xml"
            className="font-medium text-forest-800 underline hover:text-forest-950 transition-colors"
          >
            RSS
          </a>
        </p>

        {blogPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-24 border border-dashed border-stone-300 rounded-2xl bg-white/60 backdrop-blur-sm">
            <PenLine className="w-8 h-8 text-stone-400 mb-4" />
            <p className="text-stone-500 font-medium">First post coming soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {blogPosts.map((post, index) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group flex flex-col rounded-2xl border border-stone-200/80 bg-white/85 backdrop-blur-sm overflow-hidden shadow-sm hover:shadow-xl hover:border-stone-300 transition-all"
              >
                <div className="relative w-full aspect-video overflow-hidden">
                  <Image
                    src={post.image}
                    alt={post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 420px"
                    loading={index < 2 ? "eager" : "lazy"}
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-stone-900 mb-2 group-hover:text-forest-800 transition-colors leading-snug">
                      {post.title}
                    </h2>
                    <p className="text-sm text-stone-600 leading-relaxed line-clamp-3 mb-4">
                      {post.excerpt}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono uppercase tracking-widest text-stone-500">
                    {new Date(post.publishedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    · {post.readingTime} min read
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
