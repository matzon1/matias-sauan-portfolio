import type { ReactNode } from "react";
import { PROFILE, type Role, type Stop, type Study } from "../content/stops";
import { LanguageList } from "./LanguageList";
import { PixelIcon } from "../ui/PixelIcon";

interface StopContentProps {
  stop: Stop;
  headingId: string;
  onGoTo: (target: "next" | "summit" | "trailhead") => void;
}

export function StopContent({ stop, headingId, onGoTo }: StopContentProps) {
  switch (stop.kind) {
    case "trailhead":
      return (
        <>
          <h1 id={headingId} className="font-display text-4xl leading-none font-semibold text-balance sm:text-5xl">
            {stop.heading}
          </h1>
          <p className="mt-3 font-label text-xs text-accent">{PROFILE.role} · {PROFILE.location}</p>
          <Paragraphs lines={stop.intro} />
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="pixel-button pixel-button-primary" onClick={() => onGoTo("next")}>
              <PixelIcon name="up" />
              Start the climb
            </button>
            <button type="button" className="pixel-button" onClick={() => onGoTo("summit")}>
              <PixelIcon name="flag" />
              Skip to contact
            </button>
          </div>
          <p className="mt-5 text-sm text-haze">
            <span className="pointer-coarse:hidden">Scroll, or use the arrow keys, to walk between stops.</span>
            <span className="hidden pointer-coarse:inline">Swipe up, or tap the arrows below, to walk between stops.</span>
          </p>
        </>
      );

    case "about":
      return (
        <>
          <Heading id={headingId}>{stop.heading}</Heading>
          <Paragraphs lines={stop.summary} />
          <StudyEntry study={stop.study} />
          <LanguageList languages={stop.languages} />
          <dl className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-[auto_1fr]">
            {stop.facts.map((fact) => (
              <div key={fact.term} className="contents">
                <dt className="font-label text-xs leading-6 text-accent">{fact.term}</dt>
                <dd className="mb-2 sm:mb-0">{fact.detail}</dd>
              </div>
            ))}
          </dl>
        </>
      );

    case "roles":
      return (
        <>
          <Heading id={headingId}>{stop.heading}</Heading>
          {stop.lead && <p className="mt-3 text-haze">{stop.lead}</p>}
          <div className="mt-2 divide-y-2 divide-dashed divide-ink-raised">
            {stop.roles.map((role) => (
              <RoleEntry key={`${role.org}-${role.title}`} role={role} showTitle={role.title !== stop.heading} />
            ))}
          </div>
        </>
      );

    case "project":
      return (
        <>
          <Heading id={headingId}>{stop.heading}</Heading>
          <RoleMeta role={stop.role} />
          <p className="mt-4 font-label text-xs text-accent">Trail log</p>
          <dl className="mt-2 grid grid-cols-3 gap-2">
            {stop.log.map((entry) => (
              <div key={entry.label} className="flex flex-col-reverse justify-end bg-ink-deep px-3 py-2.5">
                <dt className="mt-1 font-label text-[0.6875rem] leading-tight text-haze">{entry.label}</dt>
                <dd className="font-display text-3xl leading-none font-semibold text-snow tabular-nums">{entry.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-3">
            {stop.links.map((link) => (
              <a key={link.href} href={link.href} className="pixel-button" target="_blank" rel="noreferrer">
                <PixelIcon name="external" />
                {link.label}
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ))}
          </div>
          <Points points={stop.role.points} />
          {stop.role.tech && <TechLine tech={stop.role.tech} />}
        </>
      );

    case "skills":
      return (
        <>
          <Heading id={headingId}>{stop.heading}</Heading>
          <dl className="mt-4 space-y-3">
            {stop.groups.map((group) => (
              <div key={group.term}>
                <dt className="font-label text-xs text-accent">{group.term}</dt>
                <dd className="mt-0.5">{group.items.join(" · ")}</dd>
              </div>
            ))}
          </dl>
        </>
      );

    case "summit":
      return (
        <>
          <Heading id={headingId}>{stop.heading}</Heading>
          <Paragraphs lines={stop.lines} />
          <ul className="mt-4 space-y-2">
            <ContactLink href={`mailto:${PROFILE.email}`} icon="mail" label="Email" detail={PROFILE.email} />
            <ContactLink href={PROFILE.linkedin} icon="external" label="LinkedIn" detail="in/matias-sauan" external />
            <ContactLink href={PROFILE.github} icon="external" label="GitHub" detail="matzon1" external />
          </ul>
          <button type="button" className="pixel-button mt-5" onClick={() => onGoTo("trailhead")}>
            <PixelIcon name="down" />
            Walk back down
          </button>
        </>
      );
  }
}

function Heading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="font-display text-3xl leading-tight font-semibold text-balance">
      {children}
    </h2>
  );
}

function Paragraphs({ lines }: { lines: readonly string[] }) {
  return (
    <div className="mt-4 space-y-3">
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}

function RoleMeta({ role }: { role: Pick<Role, "org" | "where" | "when"> }) {
  return (
    <p className="mt-2 text-sm text-haze">
      <span className="font-bold text-snow">{role.org}</span> · {role.where} · <time>{role.when}</time>
    </p>
  );
}

function RoleEntry({ role, showTitle }: { role: Role; showTitle: boolean }) {
  return (
    <article className={`${showTitle ? "pt-4" : "pt-1"} pb-4 last:pb-0`}>
      {showTitle && <h3 className="font-display text-xl font-medium leading-snug">{role.title}</h3>}
      <RoleMeta role={role} />
      <Points points={role.points} />
      {role.tech && <TechLine tech={role.tech} />}
    </article>
  );
}

function StudyEntry({ study }: { study: Study }) {
  return (
    <section className="mt-5" aria-labelledby="study-label">
      <p id="study-label" className="font-label text-xs text-accent">
        Study
      </p>
      <h3 className="mt-1 font-display text-xl font-medium leading-snug">{study.title}</h3>
      <RoleMeta role={study} />
      <p className="mt-3">{study.summary}</p>
      <Points points={study.points} />
    </section>
  );
}

function Points({ points }: { points: readonly string[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {points.map((point) => (
        <li key={point} className="grid grid-cols-[0.75rem_1fr] gap-2">
          <span className="mt-[0.55em] size-1.5 bg-accent" aria-hidden="true" />
          {point}
        </li>
      ))}
    </ul>
  );
}

function TechLine({ tech }: { tech: readonly string[] }) {
  return (
    <p className="mt-3 text-sm text-haze">
      <span className="font-label text-xs text-accent">Packed: </span>
      {tech.join(" · ")}
    </p>
  );
}

interface ContactLinkProps {
  href: string;
  icon: "mail" | "external";
  label: string;
  detail: string;
  external?: boolean;
}

function ContactLink({ href, icon, label, detail, external = false }: ContactLinkProps) {
  return (
    <li>
      <a
        href={href}
        className="contact-link group"
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        <PixelIcon name={icon} className="size-4 shrink-0 text-accent" />
        <span className="font-label text-xs">{label}</span>
        <span className="ml-auto truncate text-haze group-hover:text-snow">{detail}</span>
        {external && <span className="sr-only">(opens in a new tab)</span>}
      </a>
    </li>
  );
}
