import type { Definition, Signal } from "../definition";
import { globalVersion, hasMethods, metaContents, readProp, scriptMatch, win } from "../page";

function generator(id: string, name: string, product: RegExp, signals: Signal[] = []): Definition {
  const pattern = new RegExp(
    `^${product.source}(?:\\s+\\([^)]*\\))?(?:(?:\\s+|-)v?(\\d+(?:\\.\\d+)+(?:-[\\da-z.-]+)?)(?=$|[\\s,+]|\\.[a-z])|(?=$|[\\s,]))`,
    "i",
  );
  return {
    id,
    name,
    role: "meta",
    signals: [{ meta: "generator", pattern }, ...signals],
    version: [{ meta: "generator", pattern }],
  };
}

export const publishingDefinitions: Definition[] = [
  generator("blogger", "Blogger", /Blogger/, [
    {
      when: () => hasMethods(win, "_WidgetManager._Init", "_WidgetManager._RegisterWidget"),
      label: "Blogger widget manager",
    },
  ]),
  generator("joomla", "Joomla", /Joomla!?/, [
    {
      when: () => hasMethods(win, "Joomla.getOptions", "Joomla.loadOptions"),
      label: "Joomla options API",
    },
    { header: "x-content-encoded-by", pattern: /^Joomla!(?=\s|$)/i },
  ]),
  generator("typo3", "TYPO3", /TYPO3(?: CMS)?/, [
    { script: /^https?:\/\/[^?#]+\/typo3(?:conf|temp)\//i, likely: true },
    {
      when: () => Array.isArray(readProp(win, "webpackChunkTYPO3Webpack")),
      label: "TYPO3 webpack chunks",
    },
  ]),
  generator("hugo", "Hugo", /Hugo/),
  {
    id: "studio",
    name: "STUDIO",
    role: "meta",
    signals: [{ meta: "generator", pattern: /^(?:STUDIO|Studio\.Design\.HRC)$/i }],
  },
  generator("ghost", "Ghost", /Ghost/, [{ header: "x-ghost-cache-status" }]),
  generator("jekyll", "Jekyll", /Jekyll/),
  generator("gitbook", "GitBook", /GitBook/, [
    { global: "__GITBOOK_INITIAL_PROPS__" },
    { global: "__GITBOOK_INITIAL_STATE__" },
    { global: "__GITBOOK_LAZY_MODULES__" },
  ]),
  generator("mkdocs", "MkDocs", /MkDocs/, [
    {
      // Zensical, its successor, keeps the same helpers
      when: () =>
        hasMethods(win, "__md_get", "__md_set", "__md_hash") &&
        !metaContents("generator").some((value) => /^zensical\b/i.test(value)),
      label: "Material for MkDocs storage helpers",
      mode: "Material",
    },
  ]),
  {
    id: "mintlify",
    name: "Mintlify",
    role: "meta",
    signals: [
      { meta: "generator", pattern: /^Mintlify$/i },
      { header: "x-mintlify-client-version" },
      { header: "x-mint-proxy-version" },
    ],
  },
  generator("eleventy", "Eleventy", /Eleventy/),
  generator("hexo", "Hexo", /Hexo/),
  generator("gridsome", "Gridsome", /Gridsome/),
  generator("zola", "Zola", /Zola/),
  generator("quarto", "Quarto", /Quarto/, [
    {
      when: () => hasMethods(win, "quartoToggleReader", "quartoToggleHeadroom"),
      label: "Quarto reader and navigation controls",
    },
  ]),
  generator("rspress", "Rspress", /Rspress/),
  generator("pelican", "Pelican", /Pelican/),
  {
    id: "docsify",
    name: "Docsify",
    role: "meta",
    signals: [
      {
        when: () => hasMethods(win, "Docsify.dom.find", "DocsifyCompiler"),
        label: "Docsify DOM helpers and compiler",
      },
    ],
    version: [globalVersion("Docsify.version")],
  },
  generator("sphinx", "Sphinx", /Sphinx/, [
    { selector: ".sphinxsidebar > .sphinxsidebarwrapper" },
    { selector: "html[data-content_root]" },
    { selector: "script#documentation_options" },
    {
      when: ({ snapshot }) =>
        scriptMatch(snapshot, /^[^?#]+\/_static\/documentation_options\.js(?:[?#]|$)/),
      label: "Sphinx documentation_options.js",
    },
    {
      when: () =>
        readProp(win, "DOCUMENTATION_OPTIONS") &&
        (readProp(win, "SphinxHighlight") ||
          readProp(win, "SphinxRtdTheme") ||
          typeof readProp(win, "SPHINX_HIGHLIGHT_ENABLED") === "boolean"),
      label: "Sphinx documentation options and theme or highlighting API",
    },
  ]),
  {
    id: "tilda",
    name: "Tilda",
    role: "meta",
    signals: [
      { selector: ".t-records[data-tilda-project-id]" },
      {
        script:
          /^https?:\/\/static\.tildacdn\.(?:com|net|info|ru)\/js\/tilda-(?:scripts|blocks|grid|lazyload)-[^/?#]+\.js(?:[?#]|$)/i,
        likely: true,
      },
    ],
  },
  generator("prestashop", "PrestaShop", /PrestaShop/, [
    { header: "powered-by", pattern: /^PrestaShop$/i },
    {
      when: () => hasMethods(win, "prestashop.emit", "prestashop.on"),
      label: "PrestaShop event API",
    },
  ]),
  {
    id: "bitrix",
    name: "1C-Bitrix",
    role: "meta",
    signals: [
      { header: "x-powered-cms", pattern: /^Bitrix Site Manager(?=$|\s)/i },
      { script: /^https?:\/\/[^?#]+\/bitrix\/js\/main\/core\//i },
    ],
  },
  {
    id: "duda",
    name: "Duda",
    role: "meta",
    when: () => !!readProp(win, "SystemID") || !!document.querySelector("#dm .dmBody"),
    signals: [
      {
        when: ({ snapshot }) =>
          scriptMatch(
            snapshot,
            /^https?:\/\/(?:static\.cdn-website\.com\/mnlt\/|(?:dd|ms)-cdn\.multiscreensite\.com\/)/i,
          ),
        label: "Duda site runtime scripts",
      },
    ],
  },
  {
    id: "magento",
    name: "Magento",
    role: "meta",
    signals: [
      { selector: 'script[type="text/x-magento-init"]' },
      { selector: "[data-mage-init]" },
      {
        when: ({ snapshot }) =>
          scriptMatch(snapshot, /^[^?#]+\/static\/version\d+\/frontend\/[^/?#]+\/[^/?#]+\//),
        label: "Magento versioned theme assets",
      },
    ],
  },
  {
    id: "jimdo",
    name: "Jimdo",
    role: "meta",
    signals: [
      { header: "x-jimdo-instance" },
      { header: "x-jimdo-wid" },
      { global: "jimdoDolphinData" },
      { global: "jimdoData.pageId" },
    ],
  },
  {
    id: "weebly",
    name: "Weebly",
    role: "meta",
    signals: [
      {
        when: () => {
          const domain = readProp(win, "_W.configDomain");
          return (
            typeof domain === "string" &&
            /^(?:https?:\/\/)?(?:[a-z\d-]+\.)*(?:weebly|editmysite)\.com\/?$/i.test(domain)
          );
        },
        label: "Weebly configuration domain (window._W.configDomain)",
      },
      { script: /^https?:\/\/cdn\d+\.editmysite\.com\/js\/site\//i, likely: true },
    ],
  },
  {
    id: "bigcommerce",
    name: "BigCommerce",
    role: "meta",
    signals: [
      { meta: "platform", pattern: /^bigcommerce(?:\.stencil)?$/i },
      {
        when: ({ snapshot }) =>
          scriptMatch(
            snapshot,
            /^https?:\/\/cdn\d+\.bigcommerce\.com\/s-[a-z\d]+\/stencil\/[^?#]+\.js(?:[?#]|$)/i,
          ),
        label: "BigCommerce Stencil theme bundle",
      },
    ],
  },
  generator("odoo", "Odoo", /Odoo/, [
    { global: "odoo.__session_info__" },
    { global: "odoo.session_info" },
    {
      when: () => hasMethods(win, "odoo.define", "odoo.loader.addJob"),
      label: "Odoo module loader",
    },
  ]),
  {
    id: "craft-cms",
    name: "Craft CMS",
    role: "meta",
    signals: [{ header: "x-powered-by", pattern: /(?<![^,\s])Craft CMS(?=$|[,\s])/i }],
  },
  {
    id: "shopware",
    name: "Shopware",
    role: "meta",
    signals: [
      { header: "sw-language-id" },
      { header: "sw-currency-id" },
      {
        when: () =>
          hasMethods(win, "PluginManager.register", "PluginManager.getPluginInstances") &&
          typeof readProp(win, "salesChannelId") === "string",
        label: "Shopware storefront plugin manager",
      },
      { header: "sw-invalidation-states" },
      { header: "sw-version-id" },
      { selector: 'script[data-plugin-version^="Shopware"]' },
    ],
  },
  generator("contao", "Contao", /Contao(?: Open Source CMS)?/),
  {
    id: "statamic",
    name: "Statamic",
    role: "meta",
    signals: [{ header: "x-powered-by", pattern: /(?<![^,\s])Statamic(?=$|[,\s])/i }],
  },
  {
    id: "ecwid",
    name: "Ecwid",
    category: "other",
    signals: [
      {
        when: () => hasMethods(win, "Ecwid.OnAPILoaded.add", "Ecwid.OnPageLoaded.add"),
        label: "Ecwid storefront event API",
      },
      { script: /^https?:\/\/app\.ecwid\.com\/script\.js(?:[?#]|$)/i },
    ],
  },
  {
    id: "bubble",
    name: "Bubble",
    role: "meta",
    signals: [
      { header: "x-bubble-capacity-used" },
      { header: "x-bubble-perf" },
      {
        when: () => readProp(win, "_bubble_page_load_data") && readProp(win, "bubble_version"),
        label: "Bubble page load data and version",
      },
    ],
  },
  {
    id: "builder-io",
    name: "Builder.io",
    category: "components",
    signals: [
      { selector: ".builder-content[data-builder-content-id]" },
      { selector: "builder-component[model]" },
    ],
  },
];
