import projects from "./generated/projects.json";
import work from "../content/work.json";

/** Title and description of a project page. {title} is replaced by the project name. */
export const projectSeo = (slug) => {
  const project = projects.find((p) => p.slug === slug);
  const fill = (text) => text.replaceAll("{title}", project?.title ?? "").replaceAll("{description}", project?.description ?? "");
  return { title: fill(work.projectSeo.title), description: fill(work.projectSeo.description) };
};
