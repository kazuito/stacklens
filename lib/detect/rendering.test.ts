import { afterEach, describe, expect, it, vi } from "vitest";
import { htmlResponse, neverResolves, stubFetch } from "@/test/fetch";
import type { Rendering } from "../types";
import { fetchInitialDocument, judgeRendering } from "./rendering";

const words = (count: number, word = "Docs") => Array(count).fill(word).join(" ");
const article = words(60, "Article");

function serve(body: string | (() => Response | Promise<Response>), headers = {}) {
  return stubFetch({
    [location.href]: typeof body === "string" ? () => htmlResponse(body, headers) : body,
  });
}

const revalidates = ({ signals: [first] }: Rendering) =>
  first?.type === "framework" ? first.mayRevalidate : undefined;

function judge(html: string, headers: Record<string, string> = {}) {
  return judgeRendering(html, new Headers(headers));
}

describe("judgeRendering", () => {
  describe("comparing the initial HTML with the visible text", () => {
    it("is server-rendered when the visible text was already in the initial HTML", () => {
      document.body.innerHTML = `<main><h1>${article}</h1><p>Hello <!-- -->world</p></main>`;

      expect(
        judge(`<body><main><h1>${article}</h1><p>Hello <!-- -->world</p></main></body>`),
      ).toEqual({
        verdict: "server",
        signals: [{ type: "content", matched: 430, visible: 430 }],
      });
    });

    it("is client-rendered when the initial HTML is an empty shell", () => {
      document.body.innerHTML = `<div id="root"><h1>${article}</h1></div>`;

      expect(judge('<body><div id="root"></div><script src="/app.js"></script></body>')).toEqual({
        verdict: "client",
        signals: [{ type: "content", matched: 0, visible: 420 }],
      });
    });

    it("is client-rendered when only a little static text was in the initial HTML", () => {
      document.body.innerHTML = `<header>StackLens</header><main>${article}</main>`;

      expect(judge("<body><header>StackLens</header><main></main></body>")).toMatchObject({
        verdict: "client",
      });
    });

    it("is server-rendered when much of the text came from the server even if more was added", () => {
      const initial = words(250, "Story");
      document.body.innerHTML = `<main>${initial}</main><section>${words(1000, "More")}</section>`;

      expect(judge(`<body><main>${initial}</main></body>`)).toMatchObject({
        verdict: "server",
        signals: [{ type: "content", matched: 1250, visible: 5250 }],
      });
    });

    it("matches text that the browser split or merged into other text nodes", () => {
      document.body.innerHTML = `<p>${article} and more</p>`;

      expect(judge(`<body><p>${article}<span>and more</span></p></body>`)).toMatchObject({
        verdict: "server",
        signals: [{ type: "content", matched: 427, visible: 427 }],
      });
    });

    it("ignores whitespace and script, style, noscript, template and svg text", () => {
      const filler = "x".repeat(300);
      document.body.innerHTML = "";

      expect(
        judge(
          `<body><main>
            Hello   world
            <script>${filler}</script><style>${filler}</style>
            <noscript>${filler}</noscript><template>${filler}</template>
            <svg><text>${filler}</text></svg>
          </main></body>`,
        ).signals,
      ).toEqual([{ type: "initial-text", length: "Helloworld".length }]);
    });

    it("only counts text the page shows", () => {
      Object.defineProperty(Element.prototype, "checkVisibility", {
        configurable: true,
        value(this: Element) {
          return !this.closest("[hidden]");
        },
      });
      document.body.innerHTML = `<div hidden>${article}</div><main>${words(20)}</main>`;

      try {
        expect(judge(`<body><div>${article}</div></body>`)).toEqual({
          verdict: "client",
          signals: [{ type: "content", matched: 0, visible: 80 }],
        });
      } finally {
        delete (Element.prototype as Partial<Element>).checkVisibility;
      }
    });

    it("falls back to the initial text length when the page shows too little text", () => {
      document.body.innerHTML = "<canvas></canvas>";

      expect(judge(`<body><main>${article}</main></body>`)).toEqual({
        verdict: "server",
        signals: [{ type: "initial-text", length: 420 }],
      });
      expect(judge('<body><div id="app"></div></body>')).toEqual({
        verdict: "client",
        signals: [{ type: "initial-text", length: 0 }],
      });
    });

    it("reads the text without DOMParser when the page requires Trusted Types", () => {
      const parse = vi.spyOn(DOMParser.prototype, "parseFromString");
      document.body.innerHTML = `<main>${article} &amp; more</main>`;

      expect(
        judge(
          `<html><head><title>Ignored</title></head><body><main>${article} &amp; more</main></body></html>`,
          {
            "content-security-policy": "require-trusted-types-for 'script'",
          },
        ),
      ).toMatchObject({
        verdict: "server",
        signals: [{ type: "content", matched: 425, visible: 425 }],
      });
      expect(parse).not.toHaveBeenCalled();
    });

    it.each(["&#99999999;", "&#xD800;", "&#0;"])(
      "reads the invalid character reference %s like the browser does",
      (reference) => {
        document.body.innerHTML = `<main>${article} \uFFFD</main>`;

        expect(
          judge(`<body><main>${article} ${reference}</main></body>`, {
            "content-security-policy": "require-trusted-types-for 'script'",
          }),
        ).toMatchObject({
          verdict: "server",
          signals: [{ type: "content", matched: 421, visible: 421 }],
        });
      },
    );
  });

  describe("framework signals", () => {
    const shell = '<body><div id="root"></div></body>';
    const nextData = (data: object) =>
      `<body><div id="__next"></div><script id="__NEXT_DATA__" type="application/json">${JSON.stringify(data)}</script></body>`;

    it.each([
      [{ gssp: true }, "request", "getServerSideProps"],
      [{ gsp: true }, "build", "getStaticProps"],
      [{ gip: true }, "request", "getInitialProps"],
      [{ autoExport: true }, "build", "automatic static optimization"],
      [{ nextExport: true, gip: true }, "build", "output: export"],
    ] as const)("reads the Next.js Pages Router data %o", (data, mode, source) => {
      expect(judge(nextData({ props: {}, ...data }))).toMatchObject({
        verdict: "server",
        timing: mode,
        signals: [{ type: "framework", framework: "Next.js", mode, source }, expect.anything()],
      });
    });

    it("trusts the App Router RSC payload over a shell with little text", () => {
      document.body.innerHTML = `<main>${article}</main>`;

      expect(
        judge(
          "<body><main></main><script>(self.__next_f=self.__next_f||[]).push([0])</script></body>",
        ),
      ).toEqual({
        verdict: "server",
        signals: [
          {
            type: "framework",
            framework: "Next.js",
            mode: "server",
            source: "RSC payload",
            mayRevalidate: true,
          },
          { type: "content", matched: 0, visible: 420 },
        ],
      });
    });

    it.each([
      [{ gsp: true }, true],
      [{ gssp: true }, undefined],
      [{ autoExport: true }, undefined],
      [{ nextExport: true }, undefined],
    ] as const)(
      "notes possible ISR for the Next.js Pages Router data %o",
      (data, mayRevalidate) => {
        expect(revalidates(judge(nextData({ props: {}, ...data })))).toBe(mayRevalidate);
      },
    );

    it("reads the Next.js prerender header", () => {
      expect(
        judge("<body><script>self.__next_f.push([1])</script></body>", {
          "x-nextjs-prerender": "1",
        }),
      ).toMatchObject({
        timing: "build",
        signals: [
          { type: "framework", mode: "build", source: "x-nextjs-prerender", mayRevalidate: true },
          expect.anything(),
        ],
      });
    });

    it("reads a dynamic App Router page from its no-store cache header", () => {
      expect(
        judge("<body><script>self.__next_f.push([1])</script></body>", {
          "cache-control": "private, no-store, max-age=0",
        }),
      ).toMatchObject({
        timing: "request",
        signals: [
          { type: "framework", mode: "request", source: "Cache-Control: no-store" },
          expect.anything(),
        ],
      });
    });

    it("trusts a Nuxt SPA payload over the page text", () => {
      document.body.innerHTML = `<main>${article}</main>`;

      expect(
        judge(
          `<body><main>${article}</main><script type="application/json" data-nuxt-data="nuxt-app" data-ssr="false" id="__NUXT_DATA__">[{}]</script></body>`,
        ),
      ).toMatchObject({
        verdict: "client",
        signals: [
          { type: "framework", framework: "Nuxt", mode: "spa", source: "ssr: false" },
          expect.anything(),
        ],
      });
    });

    it("tells a prerendered Nuxt payload apart from a server-rendered one", () => {
      const payload = (content: string) =>
        `<body><script type="application/json" data-ssr="true" id="__NUXT_DATA__">${content}</script></body>`;

      expect(
        judge(payload('[{"serverRendered":1,"prerenderedAt":2},true,1765000000000]')),
      ).toMatchObject({
        verdict: "server",
        timing: "build",
      });
      expect(judge(payload('[{"serverRendered":1},true]'))).toMatchObject({
        verdict: "server",
        signals: [
          { type: "framework", framework: "Nuxt", mode: "server", mayRevalidate: true },
          expect.anything(),
        ],
      });
      expect(
        judge(payload('[{"serverRendered":1,"prerenderedAt":2},true,1765000000000]')).signals[0],
      ).not.toHaveProperty("mayRevalidate");
    });

    it("reads Nuxt 2 serverRendered", () => {
      expect(
        judge(
          '<body><script>window.__NUXT__=(function(a){return {layout:a,serverRendered:!0}}("default"))</script></body>',
        ),
      ).toMatchObject({
        verdict: "server",
        signals: [{ framework: "Nuxt", mode: "server" }, expect.anything()],
      });
    });

    it.each([
      ['{"ssr":false,"isSpaMode":true}', "client", "spa"],
      ['{"ssr":false,"isSpaMode":false}', "server", "build"],
      ['{"ssr":true,"isSpaMode":false}', "server", "server"],
    ] as const)("reads the React Router context %s", (context, verdict, mode) => {
      expect(
        judge(`${shell}<script>window.__reactRouterContext = ${context};</script>`),
      ).toMatchObject({
        verdict,
        signals: [{ framework: "React Router", mode }, expect.anything()],
      });
    });

    it("reads Remix SPA mode", () => {
      expect(
        judge(`${shell}<script>window.__remixContext = {"isSpaMode":true,"state":{}};</script>`),
      ).toMatchObject({
        verdict: "client",
        signals: [{ framework: "Remix", mode: "spa" }, expect.anything()],
      });
    });

    it.each([
      ["kit.start(app, element, {\n node_ids: [0, 2],", "server", "server", true],
      ["kit.start(app, element);", "client", "spa", undefined],
    ] as const)("reads how SvelteKit starts: %s", (start, verdict, mode, mayRevalidate) => {
      const rendering = judge(`${shell}<script>${start}</script>`);

      expect(rendering).toMatchObject({
        verdict,
        signals: [{ framework: "SvelteKit", mode }, expect.anything()],
      });
      expect(revalidates(rendering)).toBe(mayRevalidate);
    });

    it.each([
      ["ssg", "build"],
      ["ssr", "request"],
    ] as const)("reads Angular ng-server-context=%s", (context, mode) => {
      expect(
        judge(`<body><app-root ng-server-context="${context}"></app-root></body>`),
      ).toMatchObject({
        verdict: "server",
        timing: mode,
        signals: [
          { framework: "Angular", mode, source: `ng-server-context="${context}"` },
          expect.anything(),
        ],
      });
    });
  });

  describe("hydration markers", () => {
    it("trusts React Suspense markers over a shell with little text", () => {
      document.body.innerHTML = `<main>${article}</main>`;

      expect(judge("<body><main><!--$--><p>Loading</p><!--/$--></main></body>")).toMatchObject({
        verdict: "server",
        signals: [
          { type: "markers", framework: "React" },
          { type: "content", matched: 0, visible: 420 },
        ],
      });
    });

    it("names Vue fragment markers after the runtime on the page", () => {
      vi.stubGlobal("__VUE__", true);

      expect(
        judge('<body><div id="app"><!--[--><p>a</p><!--]--></div></body>').signals,
      ).toContainEqual({
        type: "markers",
        framework: "Vue",
      });
    });

    it("lists a framework once when several of its markers are present", () => {
      vi.stubGlobal("__VUE__", true);

      expect(
        judge('<body><div data-server-rendered="true"><!--[--><p>a</p><!--]--></div></body>')
          .signals,
      ).toEqual([
        { type: "markers", framework: "Vue" },
        { type: "initial-text", length: 1 },
      ]);
    });

    it.each([
      ['<div data-server-rendered="true"></div>', "Vue"],
      ['<p data-svelte-h="svelte-1x2y3z">Hi</p>', "Svelte"],
      ['<div data-hk="0-0-0"></div>', "Solid"],
      ['<html q:container="paused"></html>', "Qwik"],
      ['<app-root ngh="0"></app-root>', "Angular"],
      ['<astro-island uid="1" ssr client="load"></astro-island>', "Astro"],
      ["<!--lit-part abc--><p>Hi</p><!--/lit-part-->", "Lit"],
      ["<!-- rmx:h:he058785c --><button>Hi</button><!-- /rmx:h -->", "Remix"],
      ["<!-- rmx:f:f1 --><p>Hi</p><!-- /rmx:f -->", "Remix"],
    ])("recognizes %s", (html, framework) => {
      expect(judge(`<body>${html}</body>`)).toMatchObject({
        verdict: "server",
        signals: [{ type: "markers", framework }, expect.anything()],
      });
    });

    it("ignores conditional comments", () => {
      expect(judge("<body><!--[if IE]><p>Old</p><![endif]--></body>").verdict).toBe("client");
    });
  });

  it.each([
    ["VitePress v2.0.0-alpha.21", "VitePress"],
    ["zensical-0.0.67", "zensical"],
    ["Zola v.TODO", "Zola"],
  ])("recognizes static output from %s", (generator, name) => {
    document.head.innerHTML = `<meta name="generator" content="${generator}">`;
    document.body.innerHTML = `<main>${article}</main>`;

    expect(judge(`<body><main>${article}</main></body>`)).toEqual({
      verdict: "server",
      timing: "build",
      signals: [
        { type: "content", matched: 420, visible: 420 },
        { type: "generator", name },
      ],
    });
  });
});

describe("fetchInitialDocument", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("re-fetches the page with credentials from the cache", async () => {
    const fetchMock = serve("<html></html>");

    await fetchInitialDocument();

    expect(fetchMock).toHaveBeenCalledWith(
      location.href,
      expect.objectContaining({ credentials: "include", cache: "force-cache" }),
    );
  });

  it("judges the fetched HTML", async () => {
    document.body.innerHTML = `<div id="root">${article}</div>`;
    serve('<body><div id="root"></div></body>');

    await expect(fetchInitialDocument()).resolves.toMatchObject({
      rendering: { verdict: "client", signals: [{ type: "content", matched: 0, visible: 420 }] },
    });
  });

  it("passes the response headers along", async () => {
    serve("<body></body>", { "x-powered-by": "Next.js" });

    const { headers } = await fetchInitialDocument();

    expect(headers?.get("x-powered-by")).toBe("Next.js");
  });

  it("is unknown for a non-HTML response but keeps its headers", async () => {
    serve(
      () =>
        new Response("{}", {
          headers: { "content-type": "application/json", server: "cloudflare" },
        }),
    );

    const result = await fetchInitialDocument();

    expect(result.rendering).toEqual({ verdict: "unknown", signals: [] });
    expect(result.headers?.get("server")).toBe("cloudflare");
  });

  it("is unknown for an error response", async () => {
    serve(
      () =>
        new Response(`<main>${article}</main>`, {
          status: 503,
          headers: { "content-type": "text/html" },
        }),
    );

    await expect(fetchInitialDocument()).resolves.toMatchObject({
      rendering: { verdict: "unknown", signals: [] },
    });
  });

  it("keeps the headers when reading the body fails", async () => {
    serve(() => {
      const response = htmlResponse("", { server: "nginx" });
      vi.spyOn(response, "text").mockRejectedValue(new TypeError("network error"));
      return response;
    });

    const result = await fetchInitialDocument();

    expect(result.rendering).toEqual({ verdict: "unknown", signals: [] });
    expect(result.headers?.get("server")).toBe("nginx");
  });

  it("is unknown without headers when the request fails", async () => {
    serve(() => Promise.reject(new TypeError("Failed to fetch")));

    await expect(fetchInitialDocument()).resolves.toEqual({
      headers: null,
      rendering: { verdict: "unknown", signals: [] },
    });
  });

  it("gives up after 2.5 seconds", async () => {
    vi.useFakeTimers();
    serve(neverResolves);

    const result = fetchInitialDocument();
    await vi.advanceTimersByTimeAsync(2500);

    await expect(result).resolves.toEqual({
      headers: null,
      rendering: { verdict: "unknown", signals: [] },
    });
  });
});
