import type { CSSProperties } from "react";
import { education, experience, moreProjects, siteConfig, skills } from "@/data/portfolio";
import Cloud from "@/scene/Cloud";
import Road from "@/scene/Road";
import { themes } from "@/scene/themes";
import Stage from "./Stage";

const link =
  "underline decoration-1 underline-offset-4 transition-[text-decoration-thickness] hover:decoration-2";

const page = "mx-auto max-w-7xl px-5 sm:px-8";
/* One stop on the road: text on the left, the road beside it. */
const stop = "flex flex-col justify-center py-10 max-lg:max-w-[62ch] lg:max-w-[20.5rem] xl:max-w-[27rem]";
/* The same two columns as the stage above, so everything lines up. */
const columns = "grid gap-x-12 gap-y-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]";
const section = "pt-10 pb-12 md:pt-14 md:pb-16";
const heading = "text-2xl font-semibold leading-tight tracking-[-0.02em]";

const emphasise = (text: string) =>
  text.split("**").map((part, i) => (i % 2 ? <strong key={i} className="font-semibold">{part}</strong> : part));

export default function Portfolio() {
  return (
    <main>
      <Stage />

      {/* Everything below the stage is one night scene, ending at Contact. */}
      <div
        style={
          {
            "--bg": themes.wave.bg,
            "--ink": themes.wave.ink,
            backgroundColor: themes.wave.bg,
            color: themes.wave.ink,
          } as CSSProperties
        }
      >
        <section id="experience" aria-labelledby="experience-title">
          <div className={`relative z-10 py-8 lg:h-28 lg:pb-0 lg:pt-14 ${page}`}>
            <h2 id="experience-title" className={heading}>
              Experience
            </h2>
          </div>
          <Road>
            <ol className={page}>
              {experience.map((job, i) => (
                <li key={job.place} data-stop className={`${stop} ${i ? "lg:min-h-[58svh]" : "lg:min-h-svh lg:pt-28"}`}>
                  <p className="text-sm">{job.dates}</p>
                  <h3 className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.02em]">{job.role}</h3>
                  <p className="mt-1">{job.place}</p>
                  <ul className="mt-5 space-y-3 leading-relaxed">
                    {job.points.map((point) => (
                      <li key={point}>{emphasise(point)}</li>
                    ))}
                  </ul>
                </li>
              ))}
              <li data-stop className={`${stop} lg:min-h-[58svh]`}>
                <p className="text-sm">2020 – 2025</p>
                <h3 className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.02em]">
                  Where it started: statistics
                </h3>
                <ul className="mt-5 space-y-4">
                  {education.map((entry) => (
                    <li key={entry.role}>
                      <p className="font-semibold">{entry.role}</p>
                      <p>{entry.place}</p>
                      <p className="mt-1 text-sm">
                        {entry.dates}, {entry.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </li>
            </ol>
          </Road>
        </section>

        <div className={`pb-16 md:pb-24 ${page}`}>
          <section aria-labelledby="skills-title" className={`rule ${section} ${columns}`}>
            <h2 id="skills-title" className={heading}>
              Skills
            </h2>
            <dl className="space-y-3 md:pt-1">
              {skills.map((skill) => (
                <div key={skill.category} className="grid gap-x-6 sm:grid-cols-[11rem_1fr]">
                  <dt className="font-semibold">{skill.category}</dt>
                  <dd>{skill.items.join(", ")}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="more-title" className={`rule ${section} ${columns}`}>
            <h2 id="more-title" className={heading}>
              More on GitHub
            </h2>
            <ul className="space-y-2 md:pt-1">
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

      <section
        id="contact"
        aria-labelledby="contact-title"
        style={
          {
            "--ink": themes.wave.ink,
            backgroundColor: themes.wave.bg,
            color: themes.wave.ink,
          } as CSSProperties
        }
      >
        <div className="mx-auto grid max-w-7xl items-center gap-x-12 px-5 pt-12 sm:px-8 md:grid-cols-2 md:pt-16">
          <div className="max-md:order-2">
            <h2
              id="contact-title"
              className="text-[clamp(2.5rem,4.4vw,4rem)] font-semibold leading-none tracking-[-0.035em]"
            >
              Say hello
            </h2>
            <p className="mt-6 max-w-[42ch] text-lg">{siteConfig.contact}</p>
            <p className="mt-6">
              <a
                href={`mailto:${siteConfig.email}`}
                className={`text-[clamp(1.125rem,1.8vw,1.5rem)] font-medium ${link}`}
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
          <Cloud scene="wave" className="h-80 md:h-[min(70svh,36rem)]" />
        </div>
        <footer className="mx-auto max-w-7xl px-5 py-6 text-sm sm:px-8">
          © 2026 {siteConfig.name}
        </footer>
      </section>
    </main>
  );
}
