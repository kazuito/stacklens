import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { component, provider, renderTree } from "@/test/react-fiber";
import { mediaDefinitions } from "./media";

const fn = () => {};
const findings = () => runAll(mediaDefinitions).libraries;

function withProps(selector: string, props: object) {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`No ${selector}`);
  return Object.assign(element, props);
}

function registerElements(elements: Record<string, object>) {
  vi.spyOn(customElements, "get").mockImplementation((name) =>
    name in elements
      ? (Object.assign(() => {}, { prototype: elements[name] }) as unknown as typeof HTMLElement)
      : undefined,
  );
}

it.each([
  ["videojs", "videojs", { getPlayers: fn, VERSION: "5.20.4" }, "5.20.4"],
  ["videojs", "videojs", { Player: fn, Component: fn, VERSION: "4.12.15" }, "4.12.15"],
  ["aplayer", "APlayer", { prototype: { setMusic: fn } }],
  [
    "amplitudejs",
    "Amplitude",
    { getActivePlaylist: fn, getSongByIndex: fn, getVersion: () => "3.3.1" },
    "3.3.1",
  ],
  [
    "shaka-player",
    "shaka",
    {
      Player: Object.assign(() => {}, { version: "v4.12.5-uncompiled" }),
      polyfill: { installAll: fn },
    },
    "4.12.5",
  ],
  ["plyr", "Plyr", { setup: fn, supported: fn }],
  ["jw-player", "jwplayer", Object.assign(() => {}, { version: "8.51.22+local.x" }), "8.51.22"],
  ["hls-js", "Hls", { isSupported: fn, version: "1.7.5" }, "1.7.5"],
  [
    "dash-js",
    "dashjs",
    { MediaPlayer: fn, MediaPlayerFactory: { create: fn }, Version: "5.3.0" },
    "5.3.0",
  ],
  ["flowplayer", "flowplayer", Object.assign(() => {}, { version: "3.45.1" }), "3.45.1"],
  [
    "bitmovin-player",
    "bitmovin",
    { player: { Player: Object.assign(() => {}, { version: "8.289.0" }) } },
    "8.289.0",
  ],
  ["theoplayer", "THEOplayer", { Player: fn, version: "11.18.0" }, "11.18.0"],
  ["kaltura-player", "KalturaPlayer", { setup: fn, getPlayers: fn, VERSION: "3.17.0" }, "3.17.0"],
  ["wistia", "Wistia", { api: fn }],
  ["youtube-player", "YT", { Player: fn }],
  ["vimeo-player", "Vimeo", { Player: fn }],
  ["vimeo-player", "VimeoPlayerResizeEmbeds_", true],
  ["remotion", "remotion_isPlayer", true],
  ["cloudinary-video-player", "cloudinary", { videoPlayer: fn }],
  ["dplayer", "DPlayer", { prototype: { switchVideo: fn }, version: "1.27.1" }, "1.27.1"],
  ["aplayer", "APlayer", { prototype: { switchAudio: fn }, version: "1.10.1" }, "1.10.1"],
  ["artplayer", "Artplayer", Object.assign(() => {}, { version: "5.4.0" }), "5.4.0"],
  ["fluid-player", "fluidPlayer", fn],
  ["openplayerjs", "OpenPlayerJS", fn],
  ["ovenplayer", "OvenPlayer", { create: fn, getPlayerByContainerId: fn }],
  ["ableplayer", "AblePlayer", { getActiveDOMElement: fn, localGetElementById: fn }],
  [
    "jplayer",
    "jQuery",
    { jPlayer: { prototype: { setMedia: fn, pauseOthers: fn, version: { script: "2.9.2" } } } },
    "2.9.2",
  ],
  ["clappr", "Clappr", { Player: fn, UIContainerPlugin: fn, version: "0.14.11" }, "0.14.11"],
  ["flv-js", "flvjs", { createPlayer: fn, getFeatureList: fn, version: "1.6.2" }, "1.6.2"],
  ["mpegts-js", "mpegts", { createPlayer: fn, getFeatureList: fn, version: "1.8.2" }, "1.8.2"],
  ["webtorrent", "WebTorrent", { WEBRTC_SUPPORT: false, VERSION: "3.0.21" }, "3.0.21"],
  ["google-ima", "google", { ima: { AdsLoader: fn, VERSION: "3.803.0" } }, "3.803.0"],
  [
    "google-cast",
    "cast",
    { framework: { CastContext: { getInstance: fn }, VERSION: "1.0.15" } },
    "1.0.15",
  ],
  ["wavesurfer", "WaveSurfer", { create: fn, VERSION: "6.6.4" }, "6.6.4"],
  ["tone-js", "Tone", { Synth: fn, Oscillator: fn, start: fn, version: "15.1.22" }, "15.1.22"],
  [
    "soundmanager2",
    "soundManager",
    { createSound: fn, setup: fn, versionNumber: "V2.97a.20170601" },
    "2.97a",
  ],
  [
    "amplitudejs",
    "Amplitude",
    { getActivePlaylist: fn, getSongAtIndex: fn, getVersion: () => "5.3.2" },
    "5.3.2",
  ],
] satisfies [string, string, unknown, string?][])(
  "recognizes %s through window.%s",
  (id, key, api, version?: string) => {
    vi.stubGlobal(key, api);
    const libraries = findings();
    expect([...libraries.keys()]).toEqual([id]);
    expect(libraries.get(id)).toMatchObject({ confidence: "certain" });
    expect(libraries.get(id)?.version).toBe(version);
  },
);

it.each([
  ["vidstack", "<div data-media-player><div data-media-provider></div></div>"],
  ["lite-youtube-embed", '<lite-youtube><button class="lyt-playbtn"></button></lite-youtube>'],
  ["plyr", '<div class="plyr plyr--youtube"></div>'],
  ["remotion", '<div class="__remotion-player"></div>'],
  ["video-react", '<div class="video-react"><video class="video-react-video"></video></div>'],
  ["react-h5-audio-player", '<div class="rhap_container"><div class="rhap_main"></div></div>'],
  ["artplayer", '<div class="art-video-player"><video class="art-video"></video></div>'],
  ["xgplayer", '<div class="xgplayer"><xg-controls></xg-controls></div>'],
])("recognizes %s from its markup", (id, html) => {
  document.body.innerHTML = html;
  expect([...findings().keys()]).toEqual([id]);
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

it("ignores namesakes that lack the player's API", () => {
  vi.stubGlobal("dashjs", { skipAutoCreate: true, isDefaultSubject: fn });
  vi.stubGlobal("Amplitude", { init: fn, track: fn });
  vi.stubGlobal("cloudinary", { Cloudinary: fn, createUploadWidget: fn });
  vi.stubGlobal("google", { maps: {}, ima: {} });
  vi.stubGlobal("cast", { framework: {} });
  vi.stubGlobal(
    "flowplayer",
    Object.assign(() => {}, { version: "latest" }),
  );
  vi.stubGlobal("Artplayer", fn);
  vi.stubGlobal("bc", { VERSION: "1.0.0" });
  document.body.innerHTML =
    '<video-player></video-player><media-player></media-player><lite-youtube></lite-youtube><div class="video-js media-skin"></div>';
  expect(findings().size).toBe(0);
});

describe("Video.js", () => {
  it("reads the version of a bundled Video.js 8 player", () => {
    document.body.innerHTML = '<div class="video-js vjs-v8"></div>';
    withProps(".video-js", {
      player: {
        el: fn,
        getChild: fn,
        techGet_: fn,
        currentSrc: fn,
        version: () => ({ "video.js": "8.23.4" }),
      },
    });
    expect(findings().get("videojs")).toMatchObject({ version: "8.23.4", confidence: "certain" });
  });

  it("reads the major version of bundled players without a version method", () => {
    document.body.innerHTML = '<div class="video-js vjs-v7 vjs-paused"></div>';
    const el = () => document.querySelector(".video-js");
    withProps(".video-js", { player: { el, getChild: fn, techGet_: fn, currentSrc: fn } });
    expect(findings().get("videojs")).toMatchObject({ version: "7.x", confidence: "certain" });
  });

  it("does not take other players on a .video-js element for its own", () => {
    document.body.innerHTML = '<video class="video-js"></video>';
    withProps(".video-js", { player: { play: fn } });
    expect(findings().size).toBe(0);
  });

  it("reads the Video.js 10 version from the skin's shadow root", () => {
    registerElements({ "video-player": { destroyCallback: fn } });
    document.body.innerHTML = "<video-player><video-skin></video-skin></video-player>";
    const root = document.querySelector("video-skin")?.attachShadow({ mode: "open" });
    if (root) root.innerHTML = "<videojs-version>10.10.0</videojs-version>";
    expect(findings().get("videojs")).toMatchObject({ version: "10.10.0", confidence: "certain" });
  });

  it("finds Video.js 10 through its window registry", () => {
    const key = Symbol.for("@videojs/i18n-registry");
    Object.assign(window, { [key]: new Map() });
    try {
      expect(findings().get("videojs")).toMatchObject({ version: "10.x", confidence: "certain" });
    } finally {
      Reflect.deleteProperty(window, key);
    }
  });

  it("finds Video.js 10 through its React context", () => {
    const value = { store: { attach: fn }, setMedia: fn, setContainer: fn, registerExtension: fn };
    renderTree([provider(value)]);
    expect(findings().get("videojs")).toMatchObject({ version: "10.x", confidence: "certain" });
  });

  it("keeps the finding when the player's methods throw", () => {
    const fail = () => {
      throw new Error("disposed");
    };
    document.body.innerHTML = '<div class="video-js"></div>';
    withProps(".video-js", {
      player: { el: fail, version: fail, getChild: fn, techGet_: fn, currentSrc: fn },
    });
    expect(findings().get("videojs")?.confidence).toBe("certain");
  });

  it("finds Video.js 10 audio players without a skin", () => {
    registerElements({ "audio-player": { destroyCallback: fn } });
    expect(findings().get("videojs")).toMatchObject({ version: "10.x", confidence: "certain" });
  });

  it("reads the version from an open React context menu", () => {
    document.body.innerHTML =
      '<div class="media-context-menu-about"><span class="media-context-menu-version">10.10.0</span></div>';
    renderTree([
      provider({
        store: { attach: fn },
        setMedia: fn,
        setContainer: fn,
        registerExtension: fn,
      }),
    ]);
    expect(findings().get("videojs")?.version).toBe("10.10.0");
  });

  it("is only likely from the skin classes", () => {
    document.body.innerHTML = '<div class="media-skin media-container"></div>';
    expect(findings().get("videojs")).toMatchObject({ version: "10.x", confidence: "likely" });
  });
});

it("shows Brightcove Player beside the Video.js it runs on", () => {
  const videojs = { getPlayers: fn, VERSION: "8.24.1" };
  vi.stubGlobal("videojs", videojs);
  vi.stubGlobal(
    "bc",
    Object.assign(() => {}, { videojs, VERSION: "7.58.2" }),
  );
  const libraries = findings();
  expect(libraries.get("videojs")?.version).toBe("8.24.1");
  expect(libraries.get("brightcove")?.version).toBe("7.58.2");
});

it("finds a bundled Plyr but not Vidstack's Plyr layout", () => {
  document.body.innerHTML = '<div class="plyr"><video></video></div>';
  expect(findings().size).toBe(0);
  withProps("video", { plyr: { togglePlay: fn, toggleControls: fn } });
  expect([...findings().keys()]).toEqual(["plyr"]);
});

it("finds Mux Player with the Media Chrome and hls.js inside it", () => {
  registerElements({ "mux-player": {}, "media-controller": { associateElement: fn } });
  const Hls = Object.assign(() => {}, { version: "1.7.5", isSupported: fn });
  document.body.innerHTML = "<mux-player></mux-player>";
  withProps("mux-player", { playerSoftwareVersion: "3.14.1", _hls: { constructor: Hls } });
  const libraries = findings();
  expect([...libraries.keys()]).toEqual(["media-chrome", "mux-player", "hls-js"]);
  expect(libraries.get("mux-player")?.version).toBe("3.14.1");
  expect(libraries.get("hls-js")?.version).toBe("1.7.5");
});

it("ignores an unrelated Hls global when a player element holds hls.js", () => {
  const Hls = Object.assign(() => {}, { version: "1.7.4", isSupported: fn });
  vi.stubGlobal("Hls", { version: "tenant 123" });
  document.body.innerHTML = "<mux-video></mux-video>";
  withProps("mux-video", { engine: { constructor: Hls } });
  const libraries = findings();
  expect([...libraries.keys()]).toEqual(["hls-js"]);
  expect(libraries.get("hls-js")?.version).toBe("1.7.4");
});

it("finds Mux Video by the version its own package exposes", () => {
  document.body.innerHTML = "<mux-video></mux-video>";
  withProps("mux-video", { playerSoftwareVersion: "0.31.6" });
  expect(findings().get("mux-video")?.version).toBe("0.31.6");
});

it("reads the version Mux Player for React sets", () => {
  registerElements({ "mux-player": {} });
  document.body.innerHTML =
    '<mux-player player-software-name="mux-player-react" player-software-version="3.14.1"></mux-player>';
  withProps("mux-player", { playerSoftwareVersion: "3.14.1" });
  expect(findings().get("mux-player")?.version).toBe("3.14.1");
});

it("leaves out a Mux Player version the page set itself", () => {
  registerElements({ "mux-player": {} });
  document.body.innerHTML = '<mux-player player-software-version="9.9.9"></mux-player>';
  withProps("mux-player", { playerSoftwareVersion: "9.9.9" });
  expect(findings().get("mux-player")?.version).toBeUndefined();
});

it("finds a bundled wavesurfer.js in a shadow root", () => {
  document.body.innerHTML = '<div id="wave"></div>';
  const root = document.querySelector("#wave")?.attachShadow({ mode: "open" });
  if (root)
    root.innerHTML =
      '<div part="scroll"><div part="wrapper"><div part="canvases"></div></div></div>';
  expect([...findings().keys()]).toEqual(["wavesurfer"]);
});

it("finds React Player by its component name", () => {
  renderTree([component({ displayName: "ReactPlayer" })]);
  expect([...findings().keys()]).toEqual(["react-player"]);
});

it.each([
  ["youtube-player", "https://www.youtube.com/iframe_api"],
  ["google-ima", "https://imasdk.googleapis.com/js/sdkloader/ima3.js"],
])("recognizes %s from its loader script", (id, src) => {
  const script = document.createElement("script");
  script.type = "text/plain";
  script.src = src;
  document.head.append(script);
  const libraries = findings();
  expect([...libraries.keys()]).toEqual([id]);
  expect(libraries.get(id)?.confidence).toBe("likely");
});
