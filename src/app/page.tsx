import {
  education,
  experience,
  moreProjects,
  projects,
  siteConfig,
  skills,
  type Project,
} from "@/data/portfolio";

const link =
  "underline decoration-line decoration-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent";

/* Heading on the left, content on the right; stacks on small screens. */
const Section = ({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) => (
  <section
    id={id}
    aria-labelledby={`${id}-title`}
    className="grid scroll-mt-4 gap-x-12 gap-y-8 border-t-2 border-ink py-10 md:grid-cols-[13rem_1fr] md:py-14"
  >
    <h2 id={`${id}-title`} className="text-2xl font-bold tracking-tight">
      {title}
    </h2>
    <div className="min-w-0">{children}</div>
  </section>
);

const Results = ({ results }: { results: NonNullable<Project["results"]> }) => (
  <table className="mt-6 w-full max-w-prose text-left">
    <caption className="caption-bottom pt-2 text-left text-sm text-muted">
      {results.caption}
    </caption>
    <thead>
      <tr className="align-bottom text-sm">
        <td />
        {results.columns.map((column) => (
          <th key={column} scope="col" className="pb-2 pl-4 font-semibold">
            {column}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {results.rows.map((row) => (
        <tr key={row.label} className="border-t border-line">
          <th scope="row" className="py-2 text-sm font-normal text-muted">
            {row.label}
          </th>
          {row.values.map((value, i) => (
            <td key={results.columns[i]} className="whitespace-nowrap py-2 pl-4">
              {value}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

const Timeline = ({ entries }: { entries: typeof experience }) => (
  <ol className="space-y-8">
    {entries.map((entry) => (
      <li
        key={`${entry.role}-${entry.place}`}
        className="grid gap-x-8 gap-y-1 sm:grid-cols-[1fr_auto]"
      >
        <h3 className="text-lg font-semibold leading-snug">
          {entry.role}, {entry.place}
        </h3>
        <p className="tabular-nums text-muted">{entry.dates}</p>
        <p className="max-w-prose text-muted sm:col-start-1">
          {entry.description}
        </p>
      </li>
    ))}
  </ol>
);

export default function Portfolio() {
  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-8">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      <header className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-5">
        <p className="font-semibold">{siteConfig.role}</p>
        <nav aria-label="Sections" className="-mx-2 flex flex-wrap">
          {[
            ["Projects", "#projects"],
            ["Experience", "#experience"],
            ["Skills", "#skills"],
            ["Contact", "#contact"],
          ].map(([label, href]) => (
            <a
              key={href}
              href={href}
              className="px-2 py-2 transition-colors hover:text-accent"
            >
              {label}
            </a>
          ))}
        </nav>
      </header>

      <main id="main">
        <div className="pb-16 pt-12 md:pb-24 md:pt-20">
          <h1 className="text-[clamp(2.75rem,10vw,6.5rem)] font-extrabold leading-[0.95] tracking-[-0.03em] text-accent [word-spacing:0.06em]">
            {siteConfig.name}
          </h1>
          <div className="mt-8 max-w-2xl space-y-4 text-xl leading-relaxed md:mt-10 md:text-2xl md:leading-relaxed">
            <p>{siteConfig.intro}</p>
            <p className="text-muted">{siteConfig.now}</p>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-3 text-lg font-semibold">
            <li>
              <a href={`mailto:${siteConfig.email}`} className={link}>
                Email
              </a>
            </li>
            <li>
              <a href={siteConfig.github} className={link}>
                GitHub
              </a>
            </li>
            <li>
              <a href={siteConfig.linkedin} className={link}>
                LinkedIn
              </a>
            </li>
          </ul>
        </div>

        <Section id="projects" title="Projects">
          <ul className="space-y-12">
            {projects.map((project) => (
              <li key={project.title}>
                <h3 className="text-xl font-semibold leading-snug">
                  <a href={project.repoUrl} className={link}>
                    {project.title}
                  </a>
                </h3>
                <p className="mt-3 max-w-prose">{project.description}</p>
                <p className="mt-2 text-sm text-muted">
                  {project.stack.join(", ")}
                </p>
                {project.results && <Results results={project.results} />}
              </li>
            ))}
          </ul>
          <p className="mt-12 max-w-prose text-muted">
            Smaller things on GitHub:{" "}
            {moreProjects.map((item, i) => (
              <span key={item.title}>
                {i > 0 && ", "}
                <a href={item.url} className={link}>
                  {item.title}
                </a>
              </span>
            ))}
          </p>
        </Section>

        <Section id="experience" title="Experience">
          <Timeline entries={experience} />
        </Section>

        <Section id="education" title="Education">
          <Timeline entries={education} />
        </Section>

        <Section id="skills" title="Skills">
          <dl className="space-y-4">
            {skills.map((skill) => (
              <div
                key={skill.category}
                className="grid gap-x-8 sm:grid-cols-[11rem_1fr]"
              >
                <dt className="font-semibold">{skill.category}</dt>
                <dd className="text-muted">{skill.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="contact" title="Contact">
          <p className="max-w-prose text-lg">{siteConfig.contact}</p>
          <a
            href={`mailto:${siteConfig.email}`}
            className={`mt-6 inline-block text-[clamp(1.125rem,4vw,2.25rem)] font-bold tracking-tight ${link}`}
          >
            {siteConfig.email}
          </a>
        </Section>
      </main>

      <footer className="flex flex-wrap justify-between gap-x-8 gap-y-1 border-t border-line py-6 text-sm text-muted">
        <p>© 2026 {siteConfig.name}</p>
        <p>{siteConfig.location}</p>
      </footer>
    </div>
  );
}
