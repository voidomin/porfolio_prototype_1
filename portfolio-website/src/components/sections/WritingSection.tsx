"use client";

import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { blogPosts } from "@/data/portfolio";
import { paperSettleReveal } from "@/lib/revealVariants";
import { ChapterMarker } from "@/components/ui/ChapterMarker";

/* ──────────────────────────────────────────────────────────
   WritingSection – homepage preview for the /blog writing
   archive, mirroring PhotographySection's "preview + view
   more" pattern. Renders nothing while blogPosts is empty.
   ────────────────────────────────────────────────────────── */

export const WritingSection = () => {
  if (blogPosts.length === 0) return null;

  const previewPosts = [...blogPosts]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 3);

  return (
    <section
      id="writing"
      className="relative py-24 md:py-32 overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, rgba(252, 232, 230, 0.2) 0%, rgba(118, 43, 42, 0.25) 50%, rgba(252, 232, 230, 0.2) 100%)",
      }}
    >
      <div className="relative z-10 max-w-6xl mx-auto px-6">
        {/* Settles in with a slight paper-like tilt correction */}
        <motion.div
          variants={paperSettleReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <ChapterMarker color="#fbdf85" />
          <p className="text-dawn-200/90 text-sm font-semibold tracking-[0.3em] uppercase mb-3 drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
            Dispatches
          </p>
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]">
            Field <span className="text-dawn-300">Notes</span>
          </h2>
          <p className="text-dawn-50/85 max-w-xl mx-auto text-sm leading-relaxed drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
            Notes and essays on engineering, data, and building things.
          </p>
        </motion.div>

        <div className="flex flex-wrap justify-center gap-6">
          {previewPosts.map((post, index) => (
            <motion.div
              key={post.slug}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className={previewPosts.length === 1 ? "w-full max-w-2xl" : "w-full sm:w-[380px]"}
            >
              <Link
                href={`/blog/${post.slug}`}
                className={
                  previewPosts.length === 1
                    ? "group grid grid-cols-1 md:grid-cols-[260px_1fr] rounded-2xl border border-stone-200/80 bg-white/95 backdrop-blur-md overflow-hidden shadow-xl hover:shadow-2xl transition-all"
                    : "group block rounded-2xl border border-stone-200/80 bg-white/95 backdrop-blur-md overflow-hidden shadow-lg hover:shadow-xl transition-all"
                }
              >
                <div
                  className={
                    previewPosts.length === 1
                      ? "relative w-full aspect-video md:aspect-auto md:min-h-[200px] overflow-hidden"
                      : "relative w-full aspect-video overflow-hidden"
                  }
                >
                  <Image
                    src={post.image}
                    alt={post.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 380px"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-6 flex flex-col justify-center">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-dawn-700 font-semibold mb-2">
                    Featured Essay · {post.readingTime} min read
                  </span>
                  <h3 className="text-lg font-bold text-stone-900 mb-2 group-hover:text-forest-800 transition-colors leading-snug">
                    {post.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed line-clamp-3">
                    {post.excerpt}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        <div className="flex justify-center mt-16">
          <Link
            href="/blog"
            className="group inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-stone-900 text-white border border-stone-800 hover:bg-stone-800 hover:border-stone-700 text-xs font-bold uppercase tracking-widest transition-all duration-300 shadow-lg shadow-stone-900/10 hover:shadow-stone-900/25"
          >
            View All Writing
            <ArrowRight className="w-4 h-4 text-dawn-500 group-hover:translate-x-1 transition-transform duration-300" />
          </Link>
        </div>
      </div>
    </section>
  );
};
