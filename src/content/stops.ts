/**
 * Facts come from Matias's CV and his own notes. Edit this file to update the site;
 * the scene places one stop per entry, trailhead first, summit last.
 */

export const PROFILE = {
  name: "Matias Sauan",
  role: "Full-stack developer",
  location: "Perth, WA",
  email: "matiassauandev@gmail.com",
  linkedin: "https://linkedin.com/in/matias-sauan",
  github: "https://github.com/matzon1",
} as const;

export interface Role {
  title: string;
  org: string;
  where: string;
  when: string;
  points: readonly string[];
  tech?: readonly string[];
}

interface StopBase {
  id: string;
  /** Short name on the trail map. */
  place: string;
  heading: string;
}

export type LanguageLevel = "Native" | "Fluent" | "Intermediate";

export interface Language {
  name: string;
  /** BCP 47 tag, so screen readers pronounce the greeting correctly. */
  lang: string;
  level: LanguageLevel;
  greeting: string;
}

export interface Study {
  title: string;
  org: string;
  where: string;
  when: string;
  summary: string;
  points: readonly string[];
}

export type Stop =
  | (StopBase & { kind: "trailhead"; intro: readonly string[] })
  | (StopBase & {
      kind: "about";
      summary: readonly string[];
      study: Study;
      languages: readonly Language[];
      facts: readonly { term: string; detail: string }[];
    })
  | (StopBase & { kind: "roles"; lead?: string; roles: readonly Role[] })
  | (StopBase & {
      kind: "project";
      role: Role;
      log: readonly { label: string; value: string }[];
      links: readonly { label: string; href: string }[];
    })
  | (StopBase & { kind: "skills"; groups: readonly { term: string; items: readonly string[] }[] })
  | (StopBase & { kind: "summit"; lines: readonly string[] });

export const STOPS: readonly Stop[] = [
  {
    id: "trailhead",
    kind: "trailhead",
    place: "Trailhead",
    heading: PROFILE.name,
    intro: [
      "I build web apps end to end: APIs in C# and .NET, interfaces in React and TypeScript, shipped with Docker on Linux.",
      "I'm from Rosario, Argentina, and I'm based in Perth, WA. Walk up the trail with me: eight stops, one story.",
    ],
  },
  {
    id: "base-camp",
    kind: "about",
    place: "Base camp",
    heading: "Who's climbing",
    summary: [
      "I've always been a fan of creating things. Software is where I get to do it every day, and I'm happiest when I'm building something new.",
      "Off the clock I keep making things: cooking, training, or starting the next side project.",
    ],
    study: {
      title: "University Technician in Programming",
      org: "Universidad Tecnológica Nacional (UTN)",
      where: "Rosario, Argentina",
      when: "2022",
      summary: "A two-year university degree in software development (Técnico Universitario en Programación) at Argentina's national technological university.",
      points: [
        "Programming from the ground up: algorithms, data structures and object-oriented programming.",
        "Relational databases, data modelling and SQL.",
        "Software development methods, from gathering requirements to testing.",
      ],
    },
    languages: [
      { name: "Spanish", lang: "es", level: "Native", greeting: "¡Hola! Soy Matias. ¿Construimos algo juntos?" },
      { name: "English", lang: "en", level: "Fluent", greeting: "Hi, I'm Matias. Shall we build something together?" },
      { name: "Portuguese", lang: "pt", level: "Intermediate", greeting: "Olá! Eu sou o Matias. Vamos construir algo juntos?" },
      { name: "Italian", lang: "it", level: "Intermediate", greeting: "Ciao! Sono Matias. Costruiamo qualcosa insieme?" },
    ],
    facts: [{ term: "Work rights", detail: "Working Holiday visa, full work rights in Australia" }],
  },
  {
    id: "psiware",
    kind: "roles",
    place: "Psiware",
    heading: "Psiware: my first dev job",
    roles: [
      {
        title: "Full-Stack Developer",
        org: "Psiware",
        where: "Rosario, Argentina",
        when: "May – Dec 2022",
        points: [
          "Built and maintained web pages for Rosario Stock Exchange projects with Drupal, PHP, JavaScript and React.",
          "Implemented features to improve usability and user experience.",
          "Worked across front end and back end, including the Drupal CMS.",
        ],
        tech: ["PHP", "Drupal", "JavaScript", "React", "HTML", "CSS"],
      },
    ],
  },
  {
    id: "totalcoin",
    kind: "roles",
    place: "TotalCoin",
    heading: "Full-Stack Developer",
    roles: [
      {
        title: "Full-Stack Developer",
        org: "TotalCoin",
        where: "Remote, Argentina",
        when: "Jan – Aug 2023",
        points: [
          "Developed features for the back office of a virtual-wallet platform, with .NET Framework, RESTful APIs and React.",
          "Helped migrate a legacy ASP.NET web application to React.",
          "Implemented and debugged APIs in an Agile team with code reviews, and helped refine requirements with the team.",
        ],
        tech: ["C#", ".NET Framework", "ASP.NET", "REST APIs", "React", "JavaScript", "Git"],
      },
    ],
  },
  {
    id: "discovering",
    kind: "roles",
    place: "Discovering",
    heading: "Australia and New Zealand",
    lead: "Three years of travelling and working across both countries. Hospitality paid the way, and taught me the skills no course does.",
    roles: [
      {
        title: "Supervisor, Bartender and Barista",
        org: "Hospitality venues",
        where: "Australia and New Zealand",
        when: "2023 – 2025",
        points: [
          "Supervised shifts of 10+ staff in a restaurant and a coffee shop, keeping the team organised on the busiest nights.",
          "Worked fast, customer-facing service as a bartender and barista, where staying calm under pressure is the job.",
          "Communicated all day with customers, managers and the crew, in my second language.",
          "Learned that a good shift is a team effort: I back up whoever needs it.",
        ],
        tech: ["Working under pressure", "Leadership", "Communication", "Teamwork"],
      },
    ],
  },
  {
    id: "fitmanager",
    kind: "project",
    place: "FitManager",
    heading: "FitManager: built, tested, deployed",
    role: {
      title: "Full-Stack Developer (personal project)",
      org: "FitManager",
      where: "Remote",
      when: "May 2026 – present",
      points: [
        "A gym management app for members, memberships, payments and check-ins.",
        "Layered API (controllers, services, DTOs, validators) with Entity Framework Core, FluentValidation and JWT authentication.",
        "Deployed with Docker Compose on an Ubuntu server (DigitalOcean), with Caddy for HTTPS and SSH only through Tailscale.",
        "Added server-side pagination and search, and upgraded the project from .NET 8 to .NET 10 (LTS).",
        "Hardened it: the JWT lives in an httpOnly cookie, login is rate-limited, and GitHub Actions builds and tests every pull request.",
      ],
      tech: [
        "C#",
        ".NET 10",
        "ASP.NET Core",
        "EF Core",
        "SQLite",
        "xUnit",
        "React",
        "TypeScript",
        "React Query",
        "Zustand",
        "Tailwind CSS",
        "Docker",
        "GitHub Actions",
        "Linux",
      ],
    },
    log: [
      { label: "REST endpoints", value: "21" },
      { label: "xUnit tests", value: "54" },
      { label: "Merged PRs", value: "70" },
    ],
    links: [
      { label: "Live app", href: "https://fitmanager.matiassauan.com/" },
      { label: "Code on GitHub", href: "https://github.com/matzon1/FitManager" },
    ],
  },
  {
    id: "gear",
    kind: "skills",
    place: "Gear check",
    heading: "What's in the pack",
    groups: [
      {
        term: "Backend",
        items: ["C#", ".NET 10", "ASP.NET Core Web API", "REST APIs", "Entity Framework Core", "LINQ", "JWT authentication", "FluentValidation"],
      },
      {
        term: "Frontend",
        items: ["React", "TypeScript", "JavaScript", "React Query (TanStack Query)", "Zustand", "Tailwind CSS", "Vite", "HTML", "CSS"],
      },
      { term: "Data", items: ["SQL", "SQLite", "EF Core migrations"] },
      { term: "Testing", items: ["xUnit", "Unit testing", "Code reviews", "Pull requests"] },
      { term: "DevOps", items: ["Docker", "Docker Compose", "Linux (Ubuntu)", "Caddy", "DigitalOcean", "Git", "GitHub"] },
      { term: "Ways of working", items: ["Agile/Scrum", "AI-assisted development (Claude)"] },
    ],
  },
  {
    id: "summit",
    kind: "summit",
    place: "Summit",
    heading: "You made it. Let's talk.",
    lines: [
      "If you're looking for a curious, creative developer who cares how things look and feel, as much as how they work, I'd like to hear from you.",
    ],
  },
];
