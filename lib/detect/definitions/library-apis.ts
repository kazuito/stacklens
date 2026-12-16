import { type Definition, derive, type LibraryDefinition } from "../definition";
import { globalVersion, hasMethods, readProp, versionString, win } from "../page";

export function browserApi(
  id: string,
  name: string,
  category: LibraryDefinition["category"],
  global: string,
  methods: string[],
  version?: string,
): LibraryDefinition {
  return {
    id,
    name,
    category,
    when: () => hasMethods(readProp(win, global), ...methods),
    signals: [{ global }],
    version: version ? [globalVersion(`${global}.${version}`)] : undefined,
  };
}

const dataTables = derive(() =>
  [readProp(win, "DataTable"), readProp(win, "jQuery.fn.dataTable")].find((api) =>
    hasMethods(api, "isDataTable", "tables"),
  ),
);

export const libraryApiDefinitions: Definition[] = [
  {
    id: "jquery-migrate",
    name: "jQuery Migrate",
    category: "other",
    version: [globalVersion("jQuery.migrateVersion")],
  },
  {
    id: "modernizr",
    name: "Modernizr",
    category: "other",
    version: [globalVersion("Modernizr._version")],
  },
  browserApi("moment", "Moment.js", "other", "moment", ["isMoment", "utc"], "version"),
  browserApi(
    "moment-timezone",
    "Moment Timezone",
    "other",
    "moment.tz",
    ["zone", "guess"],
    "version",
  ),
  {
    id: "underscore",
    name: "Underscore.js",
    category: "other",
    when: () =>
      hasMethods(win, "_", "_.restArguments", "_.mixin") && !hasMethods(win, "_.runInContext"),
    signals: [{ global: "_.restArguments" }],
    version: [globalVersion("_.VERSION")],
  },
  browserApi("lazysizes", "lazysizes", "other", "lazySizes", ["loader.unveil", "init"]),
  browserApi("twemoji", "Twemoji", "other", "twemoji", ["parse", "convert.toCodePoint"]),
  browserApi("axios", "Axios", "other", "axios", ["create", "isAxiosError"], "VERSION"),
  browserApi("dayjs", "Day.js", "other", "dayjs", ["extend", "isDayjs"]),
  browserApi("ramda", "Ramda", "other", "R", ["curryN", "transduce", "assocPath"]),
  browserApi(
    "immutable",
    "Immutable.js",
    "state",
    "Immutable",
    ["Map", "List", "fromJS"],
    "version",
  ),
  browserApi("dexie", "Dexie.js", "state", "Dexie", ["exists", "getDatabaseNames"], "semVer"),
  browserApi("papaparse", "Papa Parse", "other", "Papa", ["parse", "unparse"]),
  browserApi("clipboard", "Clipboard.js", "other", "ClipboardJS", [
    "isSupported",
    "prototype.onClick",
  ]),
  browserApi("hammer", "Hammer.js", "other", "Hammer", ["Manager", "Recognizer"], "VERSION"),
  browserApi("zepto", "Zepto", "other", "Zepto", ["zepto.init", "zepto.qsa"]),
  {
    id: "loadable-components",
    name: "Loadable Components",
    category: "build",
    signals: [
      {
        when: () => Array.isArray(readProp(win, "__LOADABLE_LOADED_CHUNKS__")),
        label: "Loadable Components chunk registry",
      },
      { selector: 'script#__LOADABLE_REQUIRED_CHUNKS__[type="application/json"]' },
    ],
  },
  browserApi("marked", "Marked", "other", "marked", ["parse", "lexer"]),
  browserApi(
    "highlightjs",
    "Highlight.js",
    "other",
    "hljs",
    ["highlight", "listLanguages"],
    "versionString",
  ),
  browserApi("prism", "Prism", "other", "Prism", ["highlight", "highlightElement"]),
  {
    id: "mathjax",
    name: "MathJax",
    category: "graphics",
    when: () => hasMethods(win, "MathJax.typesetPromise") || hasMethods(win, "MathJax.Hub.Queue"),
    signals: [{ global: "MathJax" }],
    version: [globalVersion("MathJax.version")],
  },
  browserApi("katex", "KaTeX", "graphics", "katex", ["render", "renderToString"], "version"),
  {
    ...browserApi("tinymce", "TinyMCE", "components", "tinymce", ["init", "get"]),
    version: [
      {
        label: "tinymce.majorVersion and minorVersion",
        read: () => {
          const major = readProp(win, "tinymce.majorVersion");
          const minor = readProp(win, "tinymce.minorVersion");
          if (typeof major === "string" && /^\d+$/.test(major) && typeof minor === "string")
            return versionString(`${major}.${minor}`);
        },
      },
    ],
  },
  {
    id: "ckeditor",
    name: "CKEditor",
    category: "components",
    when: () =>
      hasMethods(win, "CKEDITOR.replace", "CKEDITOR.replaceAll") ||
      hasMethods(win, "CKEDITOR.ClassicEditor.create", "CKEDITOR.Editor"),
    signals: [{ global: "CKEDITOR" }],
    version: [globalVersion("CKEDITOR.version")],
  },
  browserApi("quill", "Quill", "components", "Quill", ["register", "import"], "version"),
  browserApi(
    "froala",
    "Froala Editor",
    "components",
    "FroalaEditor",
    ["RegisterCommand", "DefineIcon"],
    "VERSION",
  ),
  browserApi("ace", "Ace", "components", "ace", ["edit", "createEditSession"], "version"),
  browserApi(
    "dropzone",
    "Dropzone",
    "components",
    "Dropzone",
    ["discover", "forElement"],
    "version",
  ),
  browserApi("filepond", "FilePond", "components", "FilePond", [
    "create",
    "setOptions",
    "registerPlugin",
  ]),
  browserApi("select2", "Select2", "components", "jQuery.fn.select2", [
    "amd.define",
    "amd.require",
  ]),
  browserApi("selectize", "Selectize", "components", "Selectize", [
    "prototype.addOption",
    "prototype.setValue",
  ]),
  {
    id: "chosen",
    name: "Chosen",
    category: "components",
    when: () => hasMethods(win, "jQuery.fn.chosen"),
    signals: [{ selector: ".chosen-container .chosen-drop .chosen-results" }],
  },
  {
    id: "fancybox",
    name: "Fancybox",
    category: "components",
    signals: [
      {
        label: "Fancybox.show and bind",
        when: () => hasMethods(win, "Fancybox.show", "Fancybox.bind"),
      },
      {
        label: "jQuery.fancybox.open and close",
        when: () => hasMethods(win, "jQuery.fancybox.open", "jQuery.fancybox.close"),
      },
    ],
    version: [globalVersion("Fancybox.version"), globalVersion("jQuery.fancybox.version")],
  },
  browserApi("lightbox2", "Lightbox2", "components", "lightbox", [
    "option",
    "changeImage",
    "start",
  ]),
  browserApi("photoswipe", "PhotoSwipe", "components", "PhotoSwipe", [
    "prototype.init",
    "prototype.close",
  ]),
  browserApi("sweetalert2", "SweetAlert2", "components", "Swal", ["fire", "mixin"], "version"),
  {
    id: "datatables",
    name: "DataTables",
    category: "components",
    signals: [{ label: "DataTables isDataTable and tables API", when: dataTables }],
    version: [
      {
        label: "DataTables API version",
        read: (ctx) => versionString(readProp(dataTables(ctx), "version")),
      },
    ],
  },
  browserApi("tippy", "Tippy.js", "components", "tippy", ["setDefaultProps", "createSingleton"]),
  {
    id: "mediaelement",
    name: "MediaElement.js",
    category: "components",
    when: () => hasMethods(win, "MediaElement") && !!readProp(win, "mejs"),
    signals: [{ global: "MediaElement" }],
    version: [globalVersion("mejs.version")],
  },
  browserApi(
    "videojs",
    "Video.js",
    "components",
    "videojs",
    ["getPlayer", "registerPlugin"],
    "VERSION",
  ),
  {
    id: "howler",
    name: "Howler.js",
    category: "other",
    when: () => hasMethods(win, "Howler.volume", "Howl.prototype.play"),
    signals: [{ global: "Howler" }, { global: "Howl" }],
  },
  browserApi("shaka-player", "Shaka Player", "components", "shaka", [
    "Player",
    "polyfill.installAll",
  ]),
  browserApi(
    "codemirror",
    "CodeMirror",
    "components",
    "CodeMirror",
    ["fromTextArea", "defineMode"],
    "version",
  ),
  browserApi(
    "jszip",
    "JSZip",
    "other",
    "JSZip",
    ["loadAsync", "prototype.generateAsync"],
    "version",
  ),
  browserApi("jquery-validation", "jQuery Validation", "components", "jQuery.validator", [
    "addMethod",
    "setDefaults",
  ]),
  {
    id: "jquery-form",
    name: "jQuery Form",
    category: "components",
    when: () => hasMethods(win, "jQuery.fn.ajaxSubmit", "jQuery.fn.ajaxForm"),
    signals: [{ global: "jQuery.fn.ajaxSubmit" }, { global: "jQuery.fn.ajaxForm" }],
  },
  browserApi(
    "parsley",
    "Parsley.js",
    "components",
    "Parsley",
    ["addValidator", "addMessages"],
    "version",
  ),
  browserApi("imagesloaded", "imagesLoaded", "other", "imagesLoaded", [
    "prototype.getImages",
    "prototype.check",
  ]),
  browserApi("infinite-scroll", "Infinite Scroll", "components", "InfiniteScroll", [
    "prototype.loadNextPage",
    "prototype.appendItems",
  ]),
  browserApi(
    "fullpage",
    "fullPage.js",
    "animation",
    "fullpage_api",
    ["moveSectionDown", "setAutoScrolling"],
    "version",
  ),
  browserApi(
    "signalr",
    "SignalR",
    "other",
    "signalR",
    ["HubConnectionBuilder", "HubConnection"],
    "VERSION",
  ),
  browserApi("mathjs", "Math.js", "other", "math", ["evaluate", "parse", "createUnit"], "version"),
  {
    id: "jquery-typeahead",
    name: "Twitter typeahead.js",
    category: "components",
    when: () =>
      hasMethods(win, "jQuery.fn.typeahead", "Bloodhound", "Bloodhound.prototype.ttAdapter"),
    signals: [{ global: "jQuery.fn.typeahead" }, { global: "Bloodhound" }],
  },
];
