"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { projects, siteConfig, type Project } from "@/data/portfolio";
import Cloud from "@/scene/Cloud";
import {
  GestureControl,
  LayerControl,
  LineCount,
  MotionToggle,
  RatingControl,
  SentimentControl,
} from "@/scene/controls";
import { themes } from "@/scene/themes";
import ProjectDrum from "./ProjectDrum";

const demos: Partial<Record<Project["scene"], ReactNode>> = {
  town: <LayerControl />,
  crowd: <LineCount />,
  hand: <GestureControl />,
  star: <RatingControl />,
  face: <SentimentControl />,
};

const scenes = projects.map((project) => project.scene);

/* Every project on one screen: roll to a name and the cloud becomes it. */
export default function Stage() {
  const [selected, setSelected] = useState(0);
  const theme = themes[projects[selected].scene];

  return (
    <div
      style={
        { "--bg": theme.bg, "--ink": theme.ink, backgroundColor: theme.bg, color: theme.ink } as CSSProperties
      }
      className="transition-colors duration-500"
    >
      <div className="mx-auto flex min-h-svh max-w-7xl flex-col px-5 sm:px-8">
        <header className="flex flex-wrap items-baseline justify-between gap-x-8 py-4">
          <p className="font-medium">
            {siteConfig.role}, {siteConfig.location}
          </p>
          <nav aria-label="Sections" className="-mx-2 flex flex-wrap">
            <a href="#experience" className="px-2 py-2 underline-offset-4 hover:underline">
              Experience
            </a>
            <a href="#contact" className="px-2 py-2 underline-offset-4 hover:underline">
              Contact
            </a>
            <MotionToggle />
          </nav>
        </header>

        <div className="grid flex-1 gap-x-12 gap-y-6 pb-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:pb-10">
          <div className="flex flex-col justify-between gap-6 md:gap-8">
            <div className="pt-2 md:pt-4">
              <h1 className="text-[clamp(2.5rem,4.4vw,4rem)] font-semibold leading-[1] tracking-[-0.035em]">
                Rishikesh
                <br />
                Mankar
              </h1>
              <p className="mt-4 max-w-[44ch] text-[1.0625rem] leading-relaxed md:mt-5">
                {siteConfig.intro}
              </p>
            </div>
            <ProjectDrum selected={selected} onSelect={setSelected} />
          </div>

          <div className="flex min-w-0 flex-col">
            <Cloud
              scene={projects[selected].scene}
              upcoming={scenes}
              className="h-[42svh] min-h-64 md:h-auto md:min-h-80 md:flex-1"
            />
            <div className="mt-4 grid">
              {projects.map((project, i) => (
                <section
                  key={project.scene}
                  role="tabpanel"
                  id={`panel-${project.scene}`}
                  aria-labelledby={`tab-${project.scene}`}
                  /* Panels share one cell on desktop, so the layout never jumps. */
                  className={`project-panel [grid-area:1/1] ${i === selected ? "" : "max-md:hidden md:invisible"}`}
                >
                  <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
                    {demos[project.scene]}
                    {project.facts && (
                      <dl className="flex flex-wrap gap-x-8 gap-y-2">
                        {project.facts.map((fact) => (
                          <div key={fact.label} className="flex flex-col-reverse">
                            <dt className="text-sm">{fact.label}</dt>
                            <dd className="text-lg font-semibold">{fact.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                  <p className="mt-4 max-w-[68ch]">{project.description}</p>
                  <p className="mt-3">
                    {project.repoUrl ? (
                      <a
                        href={project.repoUrl}
                        className="mr-4 font-medium underline decoration-1 underline-offset-4 hover:decoration-2"
                      >
                        {project.linkLabel ?? "View the code"}
                      </a>
                    ) : (
                      <span className="mr-4 font-medium">{project.status}</span>
                    )}
                    <span className="text-sm">{project.stack.join(", ")}</span>
                  </p>
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>
      <noscript>
        <style>{`.project-panel{grid-area:auto!important;display:block!important;visibility:visible!important;margin-bottom:2rem}`}</style>
      </noscript>
    </div>
  );
}
