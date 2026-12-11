import { server } from "@jahia/javascript-modules-library";
import type { JCRNodeWrapper } from "org.jahia.services.content";
import type { RenderContext } from "org.jahia.services.render";

// Internal services of formidable-engine, not part of its public API (engine/api): they are what
// Formidable's own choice views call, and may change with any release.
const PKG = "org.jahia.modules.formidable.engine.options";
const SOURCED = ["fmdbmix:sourcedOptions", "fmdbmix:categoryOptions", "fmdbmix:contentOptions"];

const toArray = (java: { length: number }): string[] =>
  Array.from({ length: java.length }, (_, i) => String((java as unknown as string[])[i]));

const parse = (raw: string[]) =>
  raw.flatMap((entry) => {
    try {
      const { value, label, selected } = JSON.parse(entry);
      return [{ value: String(value), label: String(label), selected: selected === true }];
    } catch (error) {
      console.error(`[samples] Invalid choice: ${entry}`, error);
      return [];
    }
  });

/** The choices to render, or null when the options source failed. */
export const resolveChoices = (
  node: JCRNodeWrapper,
  manual: string[] = [],
  renderContext: RenderContext,
) => {
  try {
    if (!SOURCED.some((mixin) => node.isNodeType(mixin))) {
      // Manual options: the default language's values, the current language's labels
      server.render.addCacheDependency({ node: node.getResolveSite() }, renderContext);
      const aligned = server.osgi
        .getService(`${PKG}.ManualOptionsDisplayService`)
        .forDisplay(node, node.getLanguage());
      return parse(aligned ? toArray(aligned) : manual);
    }

    // Categories or contents: flush the fragment when the source tree changes
    for (const property of ["optionsRootCategory", "optionsRootNode"]) {
      if (node.hasProperty(property)) {
        const root = node.getProperty(property).getNode().getPath();
        const escaped = root.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        server.render.addCacheDependency(
          { flushOnPathMatchingRegexp: `${escaped}(/.*)?` },
          renderContext,
        );
      }
    }

    const resolved = server.osgi
      .getService(`${PKG}.FormidableOptionsSourceService`)
      .resolveForField(node, node.getLanguage());
    return parse(resolved ? toArray(resolved) : manual);
  } catch (error) {
    console.error(`[samples] Options of ${node.getPath()} unavailable`, error);
    return null;
  }
};
