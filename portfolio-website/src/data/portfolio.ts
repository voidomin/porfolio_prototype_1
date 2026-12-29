import {
  Project,
  Publication,
  BlogPost,
  GalleryImage,
  Skill,
  NavigationItem,
  SocialLink,
  PersonalProfile,
  ExperienceItem,
  Testimonial,
} from "@/types";

export const personalProfile: PersonalProfile = {
  name: "Akash",
  headline: "Full-Stack & Data Science Engineer",
  location: "Bangalore, India",
  intro:
    "I build practical digital products where software engineering meets data science and computational biology — with a quiet preference for clarity and reliability.",
  about:
    "I began in biotechnology and moved into software through research, product building, analytics, and engineering delivery. During my time as a research fellow at IISc Bangalore, I worked on high-performance clustered computers using structural modeling tools like Rosetta and AlphaFold to predict protein dynamics, leading to a co-authored journal publication. That path taught me to think deeply about data, structural algorithms, and reliability, which now shapes how I build products across frontend, backend, and cloud workflows.",
  aboutExtended:
    "Across my journey—from analyzing stabilizing mutations at IISc to developing software at Merck, freelancing for Param Adventures, and engineering data products at ParentOf—I have kept moving toward end-to-end engineering roles. Today, I work on robust data-driven solutions while staying open to product-minded collaborations and specialized engineering challenges.",
  avatar: "/images/avatar.png",
  tags: ["Data + Craft", "Mountain calm", "Full-Stack", "Dawn trails"],
  openToWork: true,
};

export const navigationItems: NavigationItem[] = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Skills", href: "#skills" },
  { label: "Projects", href: "#projects" },
  { label: "Publications", href: "#publications" },
  { label: "Photography", href: "#photography" },
  { label: "Writing", href: "#writing" },
  { label: "Contact", href: "#contact" },
];

export const socialLinks: SocialLink[] = [
  {
    platform: "GitHub",
    url: "https://github.com/voidomin",
    icon: "github",
  },
  {
    platform: "LinkedIn",
    url: "https://www.linkedin.com/in/akash-bhat-930346197",
    icon: "linkedin",
  },
];

export const contactInfo = {
  email: "akashkbhat2001@gmail.com",
  phone: "",
  location: "Bangalore, India",
};

export const aboutStats = [
  { label: "Years in Industry", value: "2+" },
  { label: "Production Projects", value: "10+" },
  { label: "Domains Worked", value: "4" },
  { label: "Core Focus", value: "Data + Product" },
];

import experienceData from "./experience.json";
export const experienceTimeline: ExperienceItem[] = experienceData;

import projectsData from "./projects.json";
export const projects: Project[] = projectsData;

export const blogPosts: BlogPost[] = [
  {
    id: "blog-1",
    slug: "trusting-a-single-signal",
    title: "What a Hundred Mutations Taught Me About Trusting a Single Answer",
    excerpt:
      "Before I wrote a line of production code, I spent months mutating a single protein, one amino acid at a time, across a row of Linux machines at IISc. The lesson from that project still shapes how I build software today.",
    content:
      "Before I was an engineer, I was mutating a protein called CcdB, one amino acid at a time, on a row of four Linux cluster machines in a lab at the Indian Institute of Science.\n\nCcdB is small as proteins go, about a hundred amino acids long. The question we were asking was simple to state and hard to answer. If you change one amino acid, does the protein get more stable, less stable, or does it stop folding properly altogether? Multiply that question by every position in the sequence and you get roughly a hundred separate experiments, each one needing its own simulation run.\n\nThe day to day was pretty unglamorous. I'd log into the cluster, kick off a batch of Rosetta jobs, one for each candidate mutation at a given position, and then wait. Rosetta would model what happens structurally when you swap in that one amino acid. Does it clash with its neighbors. Does it break a hydrogen bond that was holding the fold together. Does it destabilize the whole thing. Do that across a hundred positions and you end up with a huge pile of per residue output to go through.\n\nThe actual finding, once it came together into a paper two years later, was more interesting than just \"run Rosetta and read the numbers.\" We tested several computational predictors against real experimental binding data, and a newer method called ThermoMPNN came out ahead of the rest. But even the best computational predictor on its own wasn't the full answer. The biggest gains in accuracy came from combining the computational scoring with high throughput experimental binding measurements. Neither one alone told the whole story. Together they gave a more practical way to find stabilizing mutations without having to test every single possibility in the wet lab.\n\nThat's stuck with me longer than the actual biology has. I don't fully trust a single signal anymore, wherever it comes from. A model's confidence score, a test suite going green, one metric on a dashboard, none of these tell the whole story on their own, the same way ThermoMPNN alone didn't. What I took from that cluster room is to look for a second, independently derived signal before I believe the first one. It's slower. It's also the only way I've found that actually holds up over time.\n\nI don't run Rosetta jobs anymore. But somewhere underneath the frontend work and the data pipelines, there's still a research fellow waiting for a hundred simulations to finish, learning to be patient with a slow careful process instead of a fast confident one that might just be wrong.",
    image: "/images/blog/protein-research",
    author: personalProfile.name,
    category: "personal",
    tags: ["research", "computational biology", "career reflection"],
    publishedAt: "2026-09-03",
    updatedAt: "2026-09-03",
    readingTime: 4,
    featured: true,
  },
  {
    id: "blog-2",
    slug: "building-a-living-alpine-world",
    title: "Building a Living 3D Alpine World That Listens to the Moon and Weather",
    excerpt:
      "How a flat parallax background evolved into a single continuous Three.js world with GLSL sky transitions, real-date lunar phases, interactive constellations, and visitor-synced weather.",
    content:
      "Most portfolio backgrounds are wallpaper: a hero canvas that disappears the moment you scroll past the first fold. I wanted this site to feel like walking a mountain trail from dawn to starlit night, where the sky, water, light, and sound respond continuously to where you are on the page.\n\nInstead of stacking separate WebGL canvases per section, everything lives inside one full-page React Three Fiber scene. A custom GLSL sky dome interpolates smoothly from dawn gold through alpine afternoon into twilight and deep night. Behind two open mountain ridges, a 3D sun rises from below the horizon with volumetric god-rays at dawn, gives way to a reflective alpine river shimmer mid-page, and hands the night sky over to a real-date 3D moon shader computed from today's actual lunar phase.\n\nTwo bugs taught me more than the shader math itself. First, my ground mist initially rendered a razor-sharp horizontal seam across the sky. Three.js reads an alphaMap from RGB luminance rather than the canvas alpha channel—once I swapped the gradient to a pure black-to-light-gray-to-black luminance ramp, the seam vanished instantly. Second, hovering night constellations only worked in the narrow gaps between cards because foreground DOM sections intercepted pointer events above the background canvas. Moving normalized cursor tracking to a single window pointermove listener made Orion, Cassiopeia, and Ursa Major respond effortlessly anywhere on screen.\n\nFinally, I wired the atmosphere to the visitor's real local weather through a lightweight Open-Meteo endpoint, layering 3D angled rain streaks, drifting snowflakes, or denser valley mist—paired with a subtle procedural Web Audio soundscape and a Footer switcher so anyone can preview every mood at will.",
    image: "/images/blog/living-alpine-world",
    author: personalProfile.name,
    category: "engineering",
    tags: ["three.js", "glsl", "webgl", "design engineering"],
    publishedAt: "2026-12-15",
    updatedAt: "2026-12-15",
    readingTime: 5,
    featured: true,
  },
  {
    id: "blog-3",
    slug: "local-first-photography-pipeline",
    title: "Zero-Runtime-AI Photography: Local-First Sync and a 3D Topographic Atlas",
    excerpt:
      "Why I removed an entire admin CMS and runtime AI routes in favor of a local CLI sync script, 170-byte blur placeholders, and a CSP-safe MapLibre 3D globe.",
    content:
      "Early versions of this portfolio carried a full local admin upload studio and runtime API routes that queried Google Drive and Gemini Vision on demand. It worked locally, but deploying it exposed unnecessary attack surface and meant every cold start risked slow serverless latency or unexpected API usage.\n\nMoving the entire curation workflow into a single local command—npm run sync-photos—solved all three problems at once. When I drop new photographs into Google Drive and add a place name in the file description, the local script fetches EXIF metadata, generates editorial titles and categories via Gemini Vision only for brand-new images, bakes a ~170-byte 16px WebP blurDataURL with sharp, and geocodes the place name via OpenStreetMap Nominatim into a static gallery.json manifest. Production needs neither a Google Drive key nor a Gemini key, and every caption is reviewed before it ever ships.\n\nTo give those locations real physical context, I paired MapLibre GL v5's native 3D globe projection with CARTO Dark Matter vector coastlines and Mapzen Terrarium DEM elevation tiles. Tilting the globe reveals sculpted relief across the Himalayas and Western Ghats, with mood-colored photo thumbnail pins floating right where each frame was shot. Serving the MapLibre v5 Web Worker directly from /public kept Next.js bundling clean and allowed a strict Content-Security-Policy header to stay locked down in production.",
    image: "/images/blog/local-first-photo-pipeline",
    author: personalProfile.name,
    category: "architecture",
    tags: ["next.js", "security", "maplibre", "photography"],
    publishedAt: "2026-12-16",
    updatedAt: "2026-12-16",
    readingTime: 5,
    featured: true,
  },
  {
    id: "blog-4",
    slug: "building-taal-lipi-studio",
    title: "Engineering Taal Lipi Studio: Deterministic Web Audio & Tri-Script Notation",
    excerpt:
      "How I built an offline-first Hindustani classical tabla and vocal riyaaz studio with a 5-layer Web Audio transport, 15 classical taals, 6-gharana compositions, and live English, Kannada, and Devanagari rendering.",
    content:
      "Most rhythm apps treat time as a flat 4/4 grid of clicks. Hindustani classical percussion works differently: a Teentaal cycle breathes across 16 matras grouped into four vibhags, anchored by Sam on beat 1, Tali claps on 5 and 13, and an open Khali wave on 9. When I started building Taal Lipi Studio, I wanted a practice tool that respected that circular grammar—both visually and acoustically—without requiring an internet connection during riyaaz.\n\nThe hardest engineering constraint in browser music software is timing drift. JavaScript timers like setInterval fluctuate by tens of milliseconds whenever React re-renders or the browser throttles a tab, and in tabla practice even 30 milliseconds of jitter breaks laya. Instead of driving audio directly from UI timers, Taal Lipi synchronizes its five-layer mixer—Tabla, Sampled Lehra, Dual Acoustic Tanpura (440 Hz and 432 Hz), Claps, and Padhant—against the Web Audio API's hardware clock, letting the circular Taal Chakra dial and beat-range loop stay locked to the exact audio timeline from 20 BPM Vilambit up through 300+ BPM Ati-Drut.\n\nNotation posed a second, equally interesting modeling problem. Musicians across India read the exact same bol—Dha, Dhin, TiRaKiTa—in English, Kannada (ಕನ್ನಡ), or Devanagari (देवनागरी). Maintaining three separate copies of 15 taals and 31 gharana compositions would have guaranteed drift the moment a user edited a custom bandish or mirrored Bhari to Khali. Storing compositions in a canonical internal bol model and projecting them dynamically into all three scripts meant Tihai and Chakradar calculators, Palta generators, PDF booklet exports, and Kannada diary OCR imports all operate on one source of truth.\n\nFinally, packaging the studio as an offline-ready PWA with Screen Wake Lock, a millisecond-feedback Mic Coach, .WAV audio export, and portable .json backups turned a web app into something a student can actually open on a music stand during a two-hour baithak without worrying about Wi-Fi or account walls.",
    image: "/images/blog/taal-lipi-audio",
    author: personalProfile.name,
    category: "engineering",
    tags: ["web audio", "pwa", "typescript", "music tech"],
    publishedAt: "2026-12-29",
    updatedAt: "2026-12-29",
    readingTime: 5,
    featured: true,
  },
];

export const testimonials: Testimonial[] = [];

import galleryData from "./gallery.json";

export const galleryImages: GalleryImage[] = galleryData;

export const publications: Publication[] = [
  {
    id: "pub-1",
    title:
      "Improved Prediction of Stabilizing Mutations in Proteins by Incorporation of Mutational Effects on Ligand Binding",
    authors: [
      "Srivarshini Ganesan",
      "Nidhi Mittal",
      "Akash Bhat",
      "Rachana S. Adiga",
      "Ananthakrishnan Ganesan",
      "Deepesh Nagarajan",
      "Raghavan Varadarajan",
    ],
    venue: "Proteins: Structure, Function, and Bioinformatics",
    year: 2024,
    type: "journal",
    link: "https://onlinelibrary.wiley.com/doi/abs/10.1002/prot.26738",
    citation: "First published: 21 August 2024 · DOI: 10.1002/prot.26738",
    abstract:
      "This study shows how incorporating mutational effects on ligand binding improves the prediction of stabilizing protein mutations. On the CcdB test case, computational predictors such as ThermoMPNN performed best among the tested methods, but the strongest gains came from combining computational scoring with high-throughput experimental binding data. The result is a more practical route to identifying stabilizing mutations with higher precision and less experimental overhead.",
    featured: true,
  },
];

export const skills: Skill[] = [
  {
    id: "sk-react",
    name: "React & Vite",
    level: 90,
    category: "frontend",
    color: "#0EA5E9",
    relatedProjects: ["react-projects-studio", "taal-lipi-studio", "smart-resume-ai", "caloriq"],
    relatedExperience: ["exp-freelance"],
  },
  {
    id: "sk-nextjs",
    name: "Next.js & TypeScript",
    level: 88,
    category: "frontend",
    color: "#2563EB",
    relatedProjects: ["react-projects-studio", "taal-lipi-studio", "param-adventures"],
    relatedExperience: ["exp-freelance"],
  },
  {
    id: "sk-js",
    name: "JavaScript (ES6+)",
    level: 90,
    category: "frontend",
    color: "#EAB308",
    relatedProjects: ["react-projects-studio", "taal-lipi-studio", "param-adventures", "caloriq"],
    relatedExperience: ["exp-merck", "exp-freelance"],
  },
  {
    id: "sk-tailwind",
    name: "Tailwind CSS & Motion UI",
    level: 88,
    category: "frontend",
    color: "#06B6D4",
    relatedProjects: [
      "taal-lipi-studio",
      "smart-resume-ai",
      "param-adventures",
      "react-projects-studio",
    ],
    relatedExperience: ["exp-freelance"],
  },
  {
    id: "sk-python",
    name: "Python",
    level: 88,
    category: "backend",
    color: "#3B82F6",
    relatedProjects: ["mustang-pipeline"],
    relatedExperience: ["exp-parentof", "exp-iisc"],
    relatedPublications: ["pub-1"],
  },
  {
    id: "sk-node-api",
    name: "Node.js & REST APIs",
    level: 85,
    category: "backend",
    color: "#0F766E",
    relatedProjects: ["smart-resume-ai", "react-projects-studio"],
    relatedExperience: ["exp-merck", "exp-parentof"],
  },
  {
    id: "sk-sql",
    name: "SQL & PostgreSQL",
    level: 86,
    category: "backend",
    color: "#1D4ED8",
    relatedExperience: ["exp-parentof", "exp-merck"],
  },
  {
    id: "sk-php-firebase",
    name: "PHP & Firebase",
    level: 82,
    category: "backend",
    color: "#777BB4",
    relatedProjects: ["caloriq", "react-projects-studio"],
    relatedExperience: ["exp-merck"],
  },
  {
    id: "sk-uiux",
    name: "UI/UX & Interaction Systems",
    level: 84,
    category: "design",
    color: "#7C3AED",
    relatedProjects: ["taal-lipi-studio", "param-adventures", "react-projects-studio", "caloriq"],
    relatedExperience: ["exp-freelance"],
  },
  {
    id: "sk-figma",
    name: "Figma & Prototyping",
    level: 84,
    category: "design",
    color: "#F24E1E",
    relatedProjects: ["param-adventures", "caloriq"],
    relatedExperience: ["exp-freelance"],
  },
  {
    id: "sk-responsive",
    name: "Responsive Web Architecture",
    level: 88,
    category: "design",
    color: "#0EA5E9",
    relatedProjects: ["param-adventures", "react-projects-studio", "smart-resume-ai"],
    relatedExperience: ["exp-freelance", "exp-merck"],
  },
  {
    id: "sk-dataviz",
    name: "Data Visualization & Dashboards",
    level: 85,
    category: "design",
    color: "#10B981",
    relatedProjects: ["caloriq", "mustang-pipeline"],
    relatedExperience: ["exp-parentof", "exp-merck"],
  },
  {
    id: "sk-cloud",
    name: "GCP & Azure Cloud Workflows",
    level: 80,
    category: "tools",
    color: "#4285F4",
    relatedExperience: ["exp-parentof", "exp-merck"],
  },
  {
    id: "sk-git-ci",
    name: "Git, GitHub Actions & CI/CD",
    level: 90,
    category: "tools",
    color: "#1F2937",
    relatedProjects: ["react-projects-studio", "param-adventures", "smart-resume-ai"],
    relatedExperience: ["exp-parentof", "exp-merck", "exp-freelance"],
  },
  {
    id: "sk-testing",
    name: "Playwright, Jest & Quality Gates",
    level: 82,
    category: "tools",
    color: "#16A34A",
    relatedProjects: ["react-projects-studio"],
    relatedExperience: ["exp-merck"],
  },
  {
    id: "sk-linux-hpc",
    name: "Bash & Linux Cluster Compute",
    level: 80,
    category: "tools",
    color: "#059669",
    relatedProjects: ["mustang-pipeline"],
    relatedExperience: ["exp-iisc", "exp-parentof"],
    relatedPublications: ["pub-1"],
  },
  {
    id: "sk-ml-pipelines",
    name: "ML Pipelines, LLMs & Streamlit",
    level: 85,
    category: "other",
    color: "#8B5CF6",
    relatedProjects: ["smart-resume-ai", "mustang-pipeline"],
    relatedExperience: ["exp-parentof"],
  },
  {
    id: "sk-bio",
    name: "Rosetta, AlphaFold & Structural Bio",
    level: 86,
    category: "other",
    color: "#E11D48",
    relatedProjects: ["mustang-pipeline"],
    relatedExperience: ["exp-iisc"],
    relatedPublications: ["pub-1"],
  },
  {
    id: "sk-dsa",
    name: "Algorithms & Structural Modeling",
    level: 82,
    category: "other",
    color: "#DC2626",
    relatedProjects: ["mustang-pipeline", "react-projects-studio"],
    relatedExperience: ["exp-iisc", "exp-parentof"],
    relatedPublications: ["pub-1"],
  },
  {
    id: "sk-analytics",
    name: "Product Analytics & Experimentation",
    level: 84,
    category: "other",
    color: "#D97706",
    relatedProjects: ["caloriq", "param-adventures"],
    relatedExperience: ["exp-parentof", "exp-merck"],
  },
];

export const hobbies: string[] = [
  "Landscape Photography",
  "Acoustic Guitar & Music",
  "Trekking & Mountain Hiking",
];
