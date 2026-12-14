import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { blogPosts, personalProfile } from "@/data/portfolio";
import { SITE_URL } from "@/lib/site";
import { ReadingProgressBar } from "@/components/ui/ReadingProgressBar";
import { ShareLinkButton } from "@/components/ui/ShareLinkButton";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

function getPost(slug: string) {
  return blogPosts.find((p) => p.slug === slug);
}

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata(props: BlogPostPageProps): Promise<Metadata> {
  const params = await props.params;
  const post = getPost(params.slug);
  if (!post) {
    return { title: "Post Not Found" };
  }
  return {
    title: `${post.title} | Akash`,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      images: [{ url: post.image }],
    },
  };
}

export default async function BlogPostPage(props: BlogPostPageProps) {
  const params = await props.params;
  const post = getPost(params.slug);
  if (!post) {
    notFound();
  }

  const paragraphs = post.content.split(/\n\s*\n/).filter(Boolean);

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    url: `${SITE_URL}/blog/${post.slug}`,
    author: {
      "@type": "Person",
      name: personalProfile.name,
      url: SITE_URL,
    },
    keywords: post.tags.join(", "),
  };

  return (
    <main id="main-content" className="min-h-screen bg-stone-50 pt-32 pb-24 px-6">
      <ReadingProgressBar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }}
      />
      <article className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-sm font-semibold text-forest-700 hover:text-forest-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Writing
          </Link>
          <ShareLinkButton />
        </div>

        <p className="text-xs font-mono text-stone-500 font-semibold mb-3">
          {new Date(post.publishedAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}{" "}
          · {post.readingTime} min read
        </p>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-stone-900 mb-8">
          {post.title}
        </h1>

        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-stone-200 shadow-lg mb-10">
          <Image
            src={post.image}
            alt={post.title}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
            priority
          />
        </div>

        <div className="prose prose-stone max-w-none">
          {paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} className="text-stone-700 leading-relaxed mb-5">
              {paragraph}
            </p>
          ))}
        </div>

        {post.tags.length > 0 && (
          <footer className="mt-12 pt-6 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full text-xs font-medium bg-stone-200/70 text-stone-700"
                >
                  #{tag}
                </span>
              ))}
            </div>
            <ShareLinkButton />
          </footer>
        )}
      </article>
    </main>
  );
}
