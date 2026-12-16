import { expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { libraryApiDefinitions } from "./library-apis";

const fn = () => {};
const findings = () => runAll(libraryApiDefinitions).libraries;

it.each([
  ["jquery-migrate", "jQuery", { migrateVersion: "3.4.1" }, "3.4.1"],
  ["modernizr", "Modernizr", { _version: "3.13.0" }, "3.13.0"],
  ["moment", "moment", { isMoment: fn, utc: fn, version: "2.30.1" }, "2.30.1"],
  ["moment-timezone", "moment", { tz: { zone: fn, guess: fn, version: "0.5.48" } }, "0.5.48"],
  [
    "underscore",
    "_",
    Object.assign(() => {}, { restArguments: fn, mixin: fn, VERSION: "1.13.7" }),
    "1.13.7",
  ],
  ["lazysizes", "lazySizes", { loader: { unveil: fn }, init: fn }],
  ["twemoji", "twemoji", { parse: fn, convert: { toCodePoint: fn } }],
  ["axios", "axios", { create: fn, isAxiosError: fn, VERSION: "1.9.0" }, "1.9.0"],
  ["dayjs", "dayjs", { isDayjs: fn, extend: fn }],
  ["ramda", "R", { curryN: fn, assocPath: fn, transduce: fn }],
  ["immutable", "Immutable", { Map: fn, List: fn, fromJS: fn, version: "5.1.2" }, "5.1.2"],
  ["dexie", "Dexie", { exists: fn, getDatabaseNames: fn, semVer: "4.1.0" }, "4.1.0"],
  ["papaparse", "Papa", { parse: fn, unparse: fn }],
  ["clipboard", "ClipboardJS", { isSupported: fn, prototype: { onClick: fn } }],
  ["hammer", "Hammer", { Manager: fn, Recognizer: fn, VERSION: "2.0.8" }, "2.0.8"],
  ["zepto", "Zepto", { zepto: { init: fn, qsa: fn } }],
  ["loadable-components", "__LOADABLE_LOADED_CHUNKS__", []],
  ["marked", "marked", { parse: fn, lexer: fn }],
  [
    "highlightjs",
    "hljs",
    { highlight: fn, listLanguages: fn, versionString: "11.11.1" },
    "11.11.1",
  ],
  ["prism", "Prism", { highlight: fn, highlightElement: fn }],
  ["mathjax", "MathJax", { typesetPromise: fn, version: "3.2.2" }, "3.2.2"],
  ["mathjax", "MathJax", { Hub: { Queue: fn }, version: "2.7.9" }, "2.7.9"],
  ["katex", "katex", { render: fn, renderToString: fn, version: "0.16.0" }, "0.16.0"],
  ["tinymce", "tinymce", { init: fn, get: fn, majorVersion: "7", minorVersion: "4.1" }, "7.4.1"],
  ["ckeditor", "CKEDITOR", { replace: fn, replaceAll: fn, version: "4.22.1" }, "4.22.1"],
  ["ckeditor", "CKEDITOR", { ClassicEditor: { create: fn }, Editor: fn }],
  ["quill", "Quill", { register: fn, import: fn, version: "2.0.3" }, "2.0.3"],
  ["froala", "FroalaEditor", { RegisterCommand: fn, DefineIcon: fn, VERSION: "4.0.1" }, "4.0.1"],
  ["ace", "ace", { edit: fn, createEditSession: fn, version: "1.15.2" }, "1.15.2"],
  ["dropzone", "Dropzone", { discover: fn, forElement: fn, version: "5.9.3" }, "5.9.3"],
  ["filepond", "FilePond", { create: fn, setOptions: fn, registerPlugin: fn }],
  ["select2", "jQuery", { fn: { select2: { amd: { define: fn, require: fn } } } }],
  ["selectize", "Selectize", { prototype: { addOption: fn, setValue: fn } }],
  ["fancybox", "Fancybox", { show: fn, bind: fn, version: "5.0.1" }, "5.0.1"],
  ["fancybox", "jQuery", { fancybox: { open: fn, close: fn, version: "3.5.7" } }, "3.5.7"],
  ["lightbox2", "lightbox", { option: fn, changeImage: fn, start: fn }],
  ["photoswipe", "PhotoSwipe", { prototype: { init: fn, close: fn } }],
  ["sweetalert2", "Swal", { fire: fn, mixin: fn, version: "11.0.0" }, "11.0.0"],
  [
    "datatables",
    "jQuery",
    { fn: { dataTable: { tables: fn, isDataTable: fn, version: "2.3.0" } } },
    "2.3.0",
  ],
  ["datatables", "DataTable", { tables: fn, isDataTable: fn, version: "3.1.8" }, "3.1.8"],
  ["tippy", "tippy", { setDefaultProps: fn, createSingleton: fn }],
  ["videojs", "videojs", { getPlayer: fn, registerPlugin: fn, VERSION: "8.0.0" }, "8.0.0"],
  ["shaka-player", "shaka", { Player: fn, polyfill: { installAll: fn } }],
  ["codemirror", "CodeMirror", { fromTextArea: fn, defineMode: fn, version: "5.65.16" }, "5.65.16"],
  [
    "jszip",
    "JSZip",
    { loadAsync: fn, prototype: { generateAsync: fn }, version: "3.10.1" },
    "3.10.1",
  ],
  ["jquery-validation", "jQuery", { validator: { addMethod: fn, setDefaults: fn } }],
  ["jquery-form", "jQuery", { fn: { ajaxSubmit: fn, ajaxForm: fn } }],
  ["parsley", "Parsley", { addValidator: fn, addMessages: fn, version: "2.9.2" }, "2.9.2"],
  ["imagesloaded", "imagesLoaded", { prototype: { getImages: fn, check: fn } }],
  ["infinite-scroll", "InfiniteScroll", { prototype: { loadNextPage: fn, appendItems: fn } }],
  [
    "fullpage",
    "fullpage_api",
    { moveSectionDown: fn, setAutoScrolling: fn, version: "4.0.1" },
    "4.0.1",
  ],
  [
    "signalr",
    "signalR",
    { HubConnectionBuilder: fn, HubConnection: fn, VERSION: "8.0.1" },
    "8.0.1",
  ],
  ["mathjs", "math", { evaluate: fn, parse: fn, createUnit: fn, version: "14.2.0" }, "14.2.0"],
] satisfies [string, string, unknown, string?][])(
  "recognizes %s through %s",
  (id, key, api, version?: string) => {
    vi.stubGlobal(key, api);
    const libraries = findings();
    expect([...libraries.keys()]).toEqual([id]);
    expect(libraries.get(id)?.version).toBe(version);
  },
);

it("distinguishes Chosen and Twitter typeahead from unrelated jQuery plugins", () => {
  vi.stubGlobal("jQuery", { fn: { chosen: fn, typeahead: fn } });
  expect(findings().size).toBe(0);
  document.body.innerHTML =
    '<div class="chosen-container"><div class="chosen-drop"><ul class="chosen-results"></ul></div></div>';
  vi.stubGlobal(
    "Bloodhound",
    class {
      ttAdapter() {}
    },
  );
  expect([...findings().keys()]).toEqual(["chosen", "jquery-typeahead"]);
});

it("checks paired audio globals", () => {
  vi.stubGlobal("Howler", { volume: fn });
  vi.stubGlobal("mejs", { version: "7.0.1" });
  expect(findings().size).toBe(0);
  vi.stubGlobal(
    "Howl",
    class {
      play() {}
    },
  );
  vi.stubGlobal("MediaElement", fn);
  expect([...findings().keys()]).toEqual(["mediaelement", "howler"]);
  expect(findings().get("mediaelement")?.version).toBe("7.0.1");
});

it("rejects namesakes, configuration objects, Lodash and invalid versions", () => {
  vi.stubGlobal(
    "_",
    Object.assign(() => {}, { VERSION: "4.17.21", runInContext: fn, restArguments: fn, mixin: fn }),
  );
  vi.stubGlobal("MathJax", { tex: {}, version: "3.0.0" });
  vi.stubGlobal("axios", { VERSION: "1.2.3", create: fn });
  vi.stubGlobal("Modernizr", { _version: "1.2.3 plus page data" });
  vi.stubGlobal("__LOADABLE_LOADED_CHUNKS__", {});
  vi.stubGlobal("jQuery", { migrateVersion: "2026", fn: { select2: fn, ajaxForm: fn } });
  vi.stubGlobal("math", { parse: fn, version: "1.0.1" });
  expect(findings().size).toBe(0);
  vi.stubGlobal("tinymce", { init: fn, get: fn, majorVersion: "8", minorVersion: "2 secret" });
  expect(findings().get("tinymce")?.version).toBeUndefined();
});

it("recognizes Loadable Components from the SSR chunk list", () => {
  document.head.innerHTML =
    '<script type="application/json" id="__LOADABLE_REQUIRED_CHUNKS__">[]</script>';
  expect(findings().has("loadable-components")).toBe(true);
});
