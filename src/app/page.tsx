import type { CSSProperties, ReactNode } from "react";
import {
  education,
  experience,
  moreProjects,
  projects,
  siteConfig,
  skills,
  type Project,
} from "@/data/portfolio";
import PointCloud from "@/scene/PointCloud";
import {
  DocControl,
  GestureControl,
  LayerControl,
  LineCount,
  MotionToggle,
  RatingControl,
  SentimentControl,
} from "@/scene/controls";
import { themes, type SceneName } from "@/scene/themes";

const link =
  "underline decoration-2 underline-offset-4 transition-[text-decoration-thickness] hover:decoration-4";

/* The cloud sits above section backgrounds (z-10) and below text (z-20). */
const themed = (scene: SceneName) =>
  ({
    "--bg": themes[scene].bg,
    "--ink": themes[scene].ink,
    backgroundColor: themes[scene].bg,
    color: themes[scene].ink,
  }) as CSSProperties;

const demos: Partial<Record<Project["scene"], ReactNode>> = {
  town: <LayerControl />,
  pages: <DocControl />,
  crowd: <LineCount />,
  hand: <GestureControl />,
  star: <RatingControl />,
  face: <SentimentControl />,
};

const Results = ({ results }: { results: NonNullable<Project["results"]> }) => (
  <table className="w-full text-left">
    <caption className="caption-bottom pt-2 text-left text-sm">
      {results.caption}
    </caption>
    <thead>
      <tr className="align-bottom text-sm">
        <td />
        {results.columns.map((column) => (
          <th key={column} scope="col" className="pb-1 pl-4 font-semibold">
            {column}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {results.rows.map((row) => (
        <tr key={row.label} className="border-t border-current">
          <th scope="row" className="py-1.5 text-sm font-normal">
            {row.label}
          </th>
          {row.values.map((value, i) => (
            <td
              key={results.columns[i]}
              className="whitespace-nowrap py-1.5 pl-4 font-semibold"
            >
              {value}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

const ProjectScene = ({ project }: { project: Project }) => (
  <article data-scene={project.scene} style={themed(project.scene)} className="min-h-[155svh]">
    <div className="sticky top-0 mx-auto flex min-h-svh max-w-7xl flex-col justify-end px-5 pb-8 pt-[46svh] sm:px-8 md:justify-center md:py-16">
      <div className="relative z-20 max-w-xl md:w-[44%] md:max-w-none">
        <h3 className="text-[clamp(2.25rem,5.2vw,4.75rem)] font-extrabold leading-[0.95] tracking-[-0.03em]">
          {project.title}
        </h3>
        <p className="mt-4 max-w-[46ch] md:mt-6 md:text-lg">{project.description}</p>
        {project.results && (
          <div className="mt-5 max-w-md">
            <Results results={project.results} />
          </div>
        )}
        {demos[project.scene] && <div className="mt-6">{demos[project.scene]}</div>}
        <p className="mt-5 md:mt-8">
          {project.repoUrl ? (
            <a href={project.repoUrl} className={`mr-4 font-semibold ${link}`}>
              {project.linkLabel ?? "View the code"}
            </a>
          ) : (
            project.status && <span className="mr-4 font-semibold">{project.status}</span>
          )}
          <span className="text-sm">{project.stack.join(", ")}</span>
        </p>
      </div>
    </div>
  </article>
);

export default function Portfolio() {
  return (
    <>
      <a
        href="#projects"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-30 focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to projects
      </a>
      <PointCloud />

      <main>
        <section data-scene="landscape" style={themed("landscape")} className="min-h-[150svh]">
          <div className="sticky top-0 mx-auto flex min-h-svh max-w-7xl flex-col px-5 sm:px-8">
            <header className="relative z-20 flex flex-wrap items-baseline justify-between gap-x-8 py-5">
              <p className="font-semibold">{siteConfig.role}</p>
              <nav aria-label="Sections" className="-mx-2 flex flex-wrap">
                {[
                  ["Projects", "#projects"],
                  ["Experience", "#experience"],
                  ["Contact", "#contact"],
                ].map(([label, href]) => (
                  <a key={href} href={href} className="px-2 py-2 underline-offset-4 hover:underline">
                    {label}
                  </a>
                ))}
                <MotionToggle />
              </nav>
            </header>
            <div className="relative z-20 pt-[5svh]">
              <h1 className="text-[clamp(3.25rem,min(16.5vw,27svh),16rem)] font-black leading-[0.84] tracking-[-0.045em]">
                Rishikesh
                <br />
                Mankar
              </h1>
              <p className="mt-6 max-w-[34ch] text-xl leading-snug md:mt-8 md:text-2xl md:leading-snug">
                {siteConfig.intro}
              </p>
            </div>
          </div>
        </section>

        <section id="projects" aria-label="Projects">
          {projects.map((project) => (
            <ProjectScene key={project.title} project={project} />
          ))}
        </section>

        <div className="relative z-20 bg-white">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 md:py-32">
            <section id="experience" aria-labelledby="experience-title" className="scroll-mt-12">
              <h2 id="experience-title" className="text-xl font-bold">
                Experience
              </h2>
              <ol className="mt-8 border-b-2 border-ink">
                {experience.map((job) => (
                  <li
                    key={job.place}
                    className="grid gap-x-12 gap-y-3 border-t-2 border-ink py-7 md:grid-cols-[1.25fr_1fr] md:py-9"
                  >
                    <h3 className="text-[clamp(1.9rem,4.2vw,3.75rem)] font-extrabold leading-none tracking-[-0.03em]">
                      {job.place}
                    </h3>
                    <div>
                      <p className="font-semibold">
                        {job.role}, {job.dates}
                      </p>
                      <ul className="mt-2 max-w-prose space-y-2 text-muted">
                        {job.points.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <div className="mt-20 grid gap-x-12 gap-y-16 md:mt-28 md:grid-cols-[1.25fr_1fr]">
              <section aria-labelledby="skills-title">
                <h2 id="skills-title" className="text-xl font-bold">
                  Skills
                </h2>
                <dl className="mt-6 space-y-4">
                  {skills.map((skill) => (
                    <div key={skill.category} className="grid gap-x-8 sm:grid-cols-[10rem_1fr]">
                      <dt className="font-semibold">{skill.category}</dt>
                      <dd className="max-w-prose text-muted">{skill.items.join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <div className="space-y-12">
                <section aria-labelledby="education-title">
                  <h2 id="education-title" className="text-xl font-bold">
                    Education
                  </h2>
                  <ul className="mt-6 space-y-4">
                    {education.map((entry) => (
                      <li key={entry.role}>
                        <p className="font-semibold">{entry.role}</p>
                        <p className="text-muted">
                          {entry.place}, {entry.dates}. {entry.description}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
                <section aria-labelledby="more-title">
                  <h2 id="more-title" className="text-xl font-bold">
                    More on GitHub
                  </h2>
                  <ul className="mt-6 space-y-2">
                    {moreProjects.map((item) => (
                      <li key={item.title}>
                        <a href={item.url} className={link}>
                          {item.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>
          </div>
        </div>

        <section
          id="contact"
          data-scene="wave"
          aria-labelledby="contact-title"
          style={themed("wave")}
          className="flex min-h-svh flex-col"
        >
          <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-5 pb-8 pt-[46svh] sm:px-8 md:justify-center md:py-16">
            <div className="relative z-20 md:w-1/2">
              <h2
                id="contact-title"
                className="text-[clamp(3rem,8vw,7rem)] font-black leading-[0.9] tracking-[-0.04em]"
              >
                Say hello
              </h2>
              <p className="mt-6 max-w-[42ch] text-lg">{siteConfig.contact}</p>
              <p className="mt-6">
                <a
                  href={`mailto:${siteConfig.email}`}
                  className={`text-[clamp(1.125rem,2.5vw,2rem)] font-bold ${link}`}
                >
                  {siteConfig.email}
                </a>
              </p>
              <p className="mt-6 flex gap-6 font-semibold">
                <a href={siteConfig.github} className={link}>
                  GitHub
                </a>
                <a href={siteConfig.linkedin} className={link}>
                  LinkedIn
                </a>
              </p>
            </div>
          </div>
          <footer className="relative z-20 mx-auto flex w-full max-w-7xl justify-between px-5 py-5 text-sm sm:px-8">
            <p>© 2026 {siteConfig.name}</p>
            <p>{siteConfig.location}</p>
          </footer>
        </section>
      </main>
    </>
  );
}
