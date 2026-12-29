import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
// lucide-react dropped brand/logo icons (Github) in its v1 rewrite;
// react-icons still bundles the same Lucide icon set including it, so
// pulling just this one from there keeps the identical outline style.
import { LuGithub } from "react-icons/lu";
import { personalProfile, projects } from "@/data/portfolio";
import { SITE_URL } from "@/lib/site";
import { BackLink } from "@/components/ui/BackLink";
import { ChapterMarker } from "@/components/ui/ChapterMarker";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { ReadingProgressBar } from "@/components/ui/ReadingProgressBar";
import { ShareLinkButton } from "@/components/ui/ShareLinkButton";
import { TechChip } from "@/components/ui/TechChip";
import { ArchitectureFlow, EngineeringTradeoffs } from "@/components/projects/CaseStudyEngineering";
import { MustangProteinViewer } from "./MustangProteinViewer";
import { TaalLipiPreview } from "./TaalLipiPreview";
import { ProjectHero } from "./ProjectHero";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata(props: ProjectPageProps): Promise<Metadata> {
  const params = await props.params;
  const project = getProject(params.slug);
  if (!project) {
    return { title: "Project Not Found" };
  }
  return {
    title: `${project.title} — Case Study | Akash`,
    description: project.description,
    openGraph: {
      title: `${project.title} — Case Study`,
      description: project.description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.title} — Case Study`,
      description: project.description,
    },
  };
}

// Used only when a project has no real `outcome` — a generic, honestly-labeled
// "Status" line derived from what's actually known, rather than claiming an
// "Outcome" that was never reported.
function deriveStatus(project: NonNullable<ReturnType<typeof getProject>>): string {
  if (project.demoUrl) {
    return `Deployed and live — try it directly at the link below.`;
  }
  if (project.githubUrl) {
    return `Open-sourced and available to explore on GitHub.`;
  }
  return `Completed as a ${project.category} project.`;
}

const SECTION_HEADING = "text-xs font-bold uppercase tracking-widest text-forest-700 mb-3";

export default async function ProjectCaseStudyPage(props: ProjectPageProps) {
  const params = await props.params;
  const projectIndex = projects.findIndex((p) => p.slug === params.slug);
  const project = projectIndex >= 0 ? projects[projectIndex] : undefined;
  if (!project) {
    notFound();
  }

  const prevProject =
    projects.length > 1 ? projects[(projectIndex - 1 + projects.length) % projects.length] : null;
  const nextProject = projects.length > 1 ? projects[(projectIndex + 1) % projects.length] : null;

  const projectJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        name: project.title,
        description: project.description,
        url: `${SITE_URL}/projects/${project.slug}`,
        dateCreated: project.createdAt,
        dateModified: project.updatedAt,
        author: {
          "@type": "Person",
          name: personalProfile.name,
          url: SITE_URL,
        },
        keywords: project.technologies.join(", "),
        ...(project.githubUrl ? { codeRepository: project.githubUrl } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Projects", item: `${SITE_URL}/#projects` },
          {
            "@type": "ListItem",
            position: 3,
            name: project.title,
            item: `${SITE_URL}/projects/${project.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <main
      id="main-content"
      className="relative min-h-screen overflow-hidden bg-stone-50 pt-28 pb-24 md:pt-32"
    >
      <ReadingProgressBar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd) }}
      />
      {/* Ambient glow overlays — this page sits off the homepage's scrolling
          chapter system (see ChapterMarker's own homepage usage), so it can't
          reuse NatureScene directly; this recreates a lighter version of the
          same warm/nature tone with two fixed radial-gradient glows instead. */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute top-0 inset-x-0 h-[50vh] bg-[radial-gradient(ellipse_at_50%_0%,rgba(37,123,234,0.10),transparent_70%)]" />
        <div className="absolute bottom-0 right-0 w-[45vw] h-[45vh] bg-[radial-gradient(circle_at_100%_100%,rgba(125,181,35,0.08),transparent_60%)]" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-6">
        <div className="flex items-center justify-between gap-4 mb-10">
          <BackLink href="/#projects" label="Back to Projects" variant="glass" />
          <ShareLinkButton />
        </div>

        <ChapterMarker color="#257bea" className="mx-0" />

        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-bold text-forest-700 uppercase tracking-widest bg-forest-600/10 px-2.5 py-1 rounded-md">
            {project.category}
          </span>
          <span className="text-xs font-mono text-stone-500 font-semibold">
            {new Date(project.createdAt).getFullYear()}
          </span>
        </div>

        <p className="text-river-700 text-xs font-semibold tracking-[0.3em] uppercase mb-2">
          Case Study
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-6">
          <div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-stone-900 mb-3">
              {project.title}
            </h1>
            <p className="text-base sm:text-lg text-stone-600 max-w-2xl leading-relaxed">
              {project.description}
            </p>
          </div>

          {(project.demoUrl || project.githubUrl) && (
            <div className="flex flex-wrap gap-3 shrink-0">
              {project.demoUrl && (
                <a
                  href={project.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest-800 text-white font-semibold text-sm hover:bg-forest-700 shadow-md shadow-forest-900/10 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  View Live Demo
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-stone-300 bg-white/75 backdrop-blur-sm text-stone-800 font-semibold text-sm hover:bg-white transition-colors"
                >
                  <LuGithub className="w-4 h-4" />
                  View Source
                </a>
              )}
            </div>
          )}
        </div>

        <ProjectHero
          cover={project.image}
          coverAlt={project.imageAlt ?? project.title}
          images={project.images}
        />

        {/* At-a-Glance Case Study Metadata Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <GlassPanel padding="md">
            <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-1">
              Scope &amp; Context
            </p>
            <p className="text-sm font-semibold text-stone-900">
              {project.roleContext ?? `End-to-End ${project.category} Build`}
            </p>
          </GlassPanel>
          <GlassPanel padding="md">
            <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-1">
              Primary Stack
            </p>
            <p className="text-sm font-semibold text-stone-900 leading-snug">
              {project.technologies.join(" · ")}
            </p>
          </GlassPanel>
          <GlassPanel padding="md">
            <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-1">
              Delivery Status
            </p>
            <p className="text-sm font-semibold text-forest-800">
              {project.demoUrl ? "Live Production Deployment" : "Shipped Build"} ·{" "}
              {new Date(project.updatedAt).getFullYear()}
            </p>
          </GlassPanel>
        </div>

        {project.longDescription && (
          <GlassPanel padding="lg" className="mb-6">
            <h2 className={SECTION_HEADING}>Engineering Overview &amp; Approach</h2>
            <p className="text-stone-700 leading-relaxed text-base">{project.longDescription}</p>
          </GlassPanel>
        )}

        {project.slug === "mustang-pipeline" && <MustangProteinViewer />}
        {project.slug === "taal-lipi-studio" && <TaalLipiPreview />}

        {project.architecture && (
          <ArchitectureFlow
            summary={project.architecture.summary}
            nodes={project.architecture.nodes}
          />
        )}

        {project.tradeoffs && project.tradeoffs.length > 0 && (
          <EngineeringTradeoffs tradeoffs={project.tradeoffs} />
        )}

        <GlassPanel padding="lg" className="mb-6">
          <h2 className={SECTION_HEADING}>{project.outcome ? "Outcome" : "Status"}</h2>
          <p className="text-stone-700 leading-relaxed text-base">
            {project.outcome ?? deriveStatus(project)}
          </p>
        </GlassPanel>

        <GlassPanel padding="lg" className="mb-10">
          <h2 className={SECTION_HEADING}>Tech Stack</h2>
          <div className="flex flex-wrap gap-2">
            {project.technologies.map((tech) => (
              <TechChip key={tech} label={tech} />
            ))}
          </div>
        </GlassPanel>

        {project.subProjects && project.subProjects.length > 0 && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-forest-700 mb-5">
              Included Builds
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {project.subProjects.map((sub) => (
                <GlassPanel key={sub.id} padding="none" className="overflow-hidden">
                  <div className="relative w-full aspect-[4/3]">
                    <Image
                      src={sub.image}
                      alt={sub.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 380px"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-bold text-stone-900 mb-1.5">{sub.title}</h3>
                    <p className="text-xs text-stone-600 leading-relaxed mb-3">{sub.description}</p>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {sub.technologies.map((tech) => (
                        <TechChip key={tech} label={tech} size="xs" />
                      ))}
                    </div>
                    {sub.demoUrl && (
                      <a
                        href={sub.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-forest-700 hover:text-forest-900 text-xs font-bold transition-colors uppercase tracking-wider"
                      >
                        Open App →
                      </a>
                    )}
                  </div>
                </GlassPanel>
              ))}
            </div>
          </section>
        )}

        {(prevProject || nextProject) && (
          <nav
            aria-label="More case studies"
            className="mt-14 pt-8 border-t border-stone-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            {prevProject ? (
              <Link
                href={`/projects/${prevProject.slug}`}
                className="group flex flex-col justify-between p-5 rounded-2xl border border-stone-200/80 bg-white/60 hover:bg-white hover:border-stone-300 transition-all"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-stone-400 group-hover:text-forest-700 transition-colors mb-1.5">
                  <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
                  Previous Case Study
                </span>
                <span className="text-base font-bold text-stone-900 group-hover:text-forest-800 transition-colors">
                  {prevProject.title}
                </span>
              </Link>
            ) : (
              <div />
            )}
            {nextProject && (
              <Link
                href={`/projects/${nextProject.slug}`}
                className="group flex flex-col items-end text-right justify-between p-5 rounded-2xl border border-stone-200/80 bg-white/60 hover:bg-white hover:border-stone-300 transition-all"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-stone-400 group-hover:text-forest-700 transition-colors mb-1.5">
                  Next Case Study
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="text-base font-bold text-stone-900 group-hover:text-forest-800 transition-colors">
                  {nextProject.title}
                </span>
              </Link>
            )}
          </nav>
        )}
      </div>
    </main>
  );
}
