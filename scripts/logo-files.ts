import { resolve } from "node:path";
import { normalizePath, type Plugin, runnerImport } from "vite";

const SOURCE = normalizePath(resolve(import.meta.dirname, "../lib/logos.ts"));
const DATA_URI = /^data:image\/(svg\+xml|png)(?:;charset=utf-8)?(;base64)?,(.*)$/s;

function decode(uri: string) {
  const [, type, base64, data] = uri.match(DATA_URI) ?? [];
  if (!type || data === undefined) throw new Error(`Unsupported logo: ${uri.slice(0, 60)}`);
  return {
    extension: type === "png" ? "png" : "svg",
    source: base64 ? Buffer.from(data, "base64") : decodeURIComponent(data),
  };
}

/** Builds `lib/logos.ts` into image files and a map of their paths, so the popup doesn't parse every logo to open */
export function logoFiles(): Plugin {
  return {
    name: "stacklens:logo-files",
    apply: "build",
    enforce: "pre",
    async load(id) {
      if (id !== SOURCE) return;
      const { module } = await runnerImport<typeof import("../lib/logos")>(SOURCE, {
        configFile: false,
        logLevel: "error",
      });

      const paths = new Map<string, string>();
      const emit = (uri: string, name: string) => {
        const known = paths.get(uri);
        if (known) return known;
        const { extension, source } = decode(uri);
        const fileName = `logos/${name}.${extension}`;
        this.emitFile({ type: "asset", fileName, source });
        paths.set(uri, `/${fileName}`);
        return `/${fileName}`;
      };

      const logos = module.logoIds.flatMap((id) => {
        const logo = module.logoFor(id);
        if (!logo) return [];
        const light = emit(logo.light, id);
        return [[id, { ...logo, light, dark: emit(logo.dark, `${id}.dark`) }]];
      });
      return `const LOGOS = new Map(${JSON.stringify(logos)});
export const logoIds = [...LOGOS.keys()];
export const logoFor = (id) => LOGOS.get(id) ?? null;`;
    },
  };
}
