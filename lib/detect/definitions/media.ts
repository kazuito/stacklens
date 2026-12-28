import { type Definition, derive } from "../definition";
import {
  apiVersion,
  embeddedVersion,
  globalVersion,
  hasMethods,
  readProp,
  versionString,
  win,
} from "../page";
import { browserApi } from "./library-apis";

const isHls = (api: unknown) =>
  hasMethods(api, "isSupported") && !!versionString(readProp(api, "version"));

/** Page methods can throw, which would drop the whole finding */
function attempt<T>(call: () => T): T | undefined {
  try {
    return call();
  } catch {
    return undefined;
  }
}

/** Bundled hls.js leaves no global, but these elements keep the instance or its class on themselves */
const elementHls = derive(() =>
  [
    ...document.querySelectorAll(
      "hls-video, hlsjs-video, mux-video, mux-audio, mux-player, media-player",
    ),
  ]
    .slice(0, 20)
    .flatMap((element) => [
      readProp(element, "api.constructor"),
      readProp(element, "_hls.constructor"),
      readProp(element, "engine.constructor"),
      readProp(element, "provider.ctor"),
    ])
    .find(isHls),
);

/** The player Video.js 5 to 8 keeps on its root element, also when it is bundled */
const videojsPlayer = derive(() =>
  [...document.querySelectorAll(".video-js")]
    .slice(0, 20)
    .map((element) => readProp(element, "player"))
    .find((player) => hasMethods(player, "el", "getChild", "techGet_", "currentSrc")),
);

const VIDEOJS_10_PLAYERS = [
  "video-player",
  "audio-player",
  "live-video-player",
  "live-audio-player",
  "background-video-player",
];

/** The skins' menus name the version: in a shadow root with HTML, only while open with React */
const videojs10Version = derive(({ snapshot }) => {
  const skins = snapshot.elements.filter((element) => /-skin$/.test(element.localName));
  for (const root of [document, ...skins.map((skin) => skin.shadowRoot)]) {
    for (const label of root?.querySelectorAll(
      "videojs-version, .media-context-menu-about .media-context-menu-version",
    ) ?? []) {
      const version = versionString(label.textContent?.trim());
      if (version) return version;
    }
  }
});

const muxVideo = () => document.querySelector("mux-video:not([player-software-version])");

const hasPlyrInstance = () =>
  [...document.querySelectorAll(".plyr video, .plyr audio, .plyr iframe, .plyr__video-embed")]
    .slice(0, 20)
    .some((media) => hasMethods(readProp(media, "plyr"), "togglePlay", "toggleControls"));

export const mediaDefinitions: Definition[] = [
  {
    id: "videojs",
    name: "Video.js",
    category: "components",
    signals: [
      {
        when: () =>
          hasMethods(win, "videojs.getPlayers") ||
          hasMethods(win, "videojs.Player", "videojs.Component"),
        label: "window.videojs API",
      },
      { when: videojsPlayer, label: "Video.js player on a .video-js element" },
      {
        when: () => !!win[Symbol.for("@videojs/i18n-registry")],
        label: "Video.js 10 registry on window",
        version: "10.x",
      },
      {
        when: () =>
          VIDEOJS_10_PLAYERS.some((tag) =>
            hasMethods(customElements.get(tag), "prototype.destroyCallback"),
          ),
        label: "Registered Video.js 10 player element",
        version: "10.x",
      },
      {
        context: (value) =>
          hasMethods(value, "setMedia", "setContainer", "registerExtension", "store.attach"),
        label: "React context holding a Video.js 10 player",
        version: "10.x",
      },
      { selector: ".media-skin.media-container", likely: true, version: "10.x" },
    ],
    version: [
      apiVersion("videojs.VERSION", "videojs.getPlayers"),
      apiVersion("videojs.VERSION", "videojs.Player", "videojs.Component"),
      {
        label: "Video.js player version",
        read: (ctx) => {
          const player = videojsPlayer(ctx);
          return hasMethods(player, "version")
            ? versionString(attempt(() => player.version()["video.js"]))
            : undefined;
        },
      },
      { label: "Version in the Video.js skin", read: videojs10Version },
      {
        label: "vjs-v* class on the Video.js player",
        read: (ctx) => {
          const root = attempt(() => videojsPlayer(ctx).el());
          const major = readProp(root, "className")?.match?.(/\bvjs-v(\d+)\b/)?.[1];
          return major && `${major}.x`;
        },
      },
    ],
  },
  browserApi(
    "brightcove",
    "Brightcove Player",
    "components",
    "bc",
    ["videojs.getPlayers"],
    "VERSION",
  ),
  {
    id: "cloudinary-video-player",
    name: "Cloudinary Video Player",
    category: "components",
    signals: [
      {
        when: () =>
          hasMethods(win, "cloudinary.videoPlayer") || hasMethods(win, "cloudinary.player"),
        label: "window.cloudinary player API",
      },
      { selector: ".cld-video-player.video-js" },
    ],
  },
  {
    id: "vidstack",
    name: "Vidstack",
    category: "components",
    signals: [{ selector: "[data-media-player] [data-media-provider]" }],
  },
  {
    id: "media-chrome",
    name: "Media Chrome",
    category: "components",
    signals: [
      {
        when: () =>
          hasMethods(customElements.get("media-controller"), "prototype.associateElement"),
        label: "Registered media-controller element",
      },
    ],
  },
  {
    id: "mux-player",
    name: "Mux Player",
    category: "components",
    signals: [
      { when: () => customElements.get("mux-player"), label: "Registered mux-player element" },
    ],
    version: [
      {
        label: "mux-player playerSoftwareVersion",
        read: () =>
          versionString(
            readProp(
              document.querySelector(
                'mux-player:not([player-software-version]), mux-player[player-software-name="mux-player-react"]',
              ),
              "playerSoftwareVersion",
            ),
          ),
      },
    ],
  },
  {
    id: "mux-video",
    name: "Mux Video",
    category: "components",
    signals: [
      {
        when: () => typeof readProp(muxVideo(), "playerSoftwareVersion") === "string",
        label: "mux-video element of the Mux package",
      },
    ],
    version: [
      {
        label: "mux-video playerSoftwareVersion",
        read: () => versionString(readProp(muxVideo(), "playerSoftwareVersion")),
      },
    ],
  },
  {
    id: "plyr",
    name: "Plyr",
    category: "components",
    signals: [
      {
        when: () => hasMethods(win, "Plyr.setup", "Plyr.supported"),
        label: "window.Plyr API",
      },
      { when: hasPlyrInstance, label: "Plyr instance on a media element" },
      { selector: ".plyr.plyr--youtube, .plyr.plyr--vimeo" },
    ],
  },
  {
    id: "jw-player",
    name: "JW Player",
    category: "components",
    version: [
      {
        label: "window.jwplayer.version",
        read: () => {
          const player = readProp(win, "jwplayer");
          const version = readProp(player, "version");
          if (typeof player !== "function" || typeof version !== "string") return undefined;
          return version.match(/^\d+\.\d+\.\d+(?:-[\w.]+)?(?=\+|$)/)?.[0];
        },
      },
    ],
  },
  {
    id: "mediaelement",
    name: "MediaElement.js",
    category: "components",
    when: () => hasMethods(win, "MediaElement") && !!readProp(win, "mejs"),
    signals: [{ global: "MediaElement" }],
    version: [globalVersion("mejs.version")],
  },
  {
    id: "flowplayer",
    name: "Flowplayer",
    category: "components",
    version: [apiVersion("flowplayer.version", "flowplayer")],
  },
  browserApi(
    "bitmovin-player",
    "Bitmovin Player",
    "components",
    "bitmovin.player",
    ["Player"],
    "Player.version",
  ),
  browserApi("theoplayer", "THEOplayer", "components", "THEOplayer", ["Player"], "version"),
  browserApi(
    "kaltura-player",
    "Kaltura Player",
    "components",
    "KalturaPlayer",
    ["setup", "getPlayers"],
    "VERSION",
  ),
  {
    id: "wistia",
    name: "Wistia Player",
    category: "components",
    signals: [
      {
        when: () => customElements.get("wistia-player"),
        label: "Registered wistia-player element",
      },
      { when: () => hasMethods(win, "Wistia.api"), label: "window.Wistia API" },
    ],
  },
  {
    id: "youtube-player",
    name: "YouTube Player API",
    category: "components",
    signals: [
      { when: () => hasMethods(win, "YT.Player"), label: "window.YT.Player API" },
      {
        script: /^https?:\/\/www\.youtube(?:-nocookie)?\.com\/(?:iframe_api|player_api)(?:[?#]|$)/,
        likely: true,
      },
    ],
  },
  {
    id: "vimeo-player",
    name: "Vimeo Player SDK",
    category: "components",
    signals: [
      { when: () => hasMethods(win, "Vimeo.Player"), label: "window.Vimeo.Player API" },
      { global: "VimeoPlayerResizeEmbeds_" },
    ],
  },
  {
    id: "lite-youtube-embed",
    name: "Lite YouTube Embed",
    category: "components",
    signals: [{ selector: "lite-youtube > .lyt-playbtn, lite-youtube > .lty-playbtn" }],
  },
  {
    id: "react-player",
    name: "React Player",
    category: "components",
    signals: [
      {
        when: (ctx) => ctx.tree?.componentNames.has("ReactPlayer"),
        label: "React component named ReactPlayer",
      },
    ],
  },
  {
    id: "remotion",
    name: "Remotion",
    category: "components",
    signals: [{ selector: ".__remotion-player", mode: "Player" }, { global: "remotion_isPlayer" }],
  },
  {
    id: "video-react",
    name: "Video-React",
    category: "components",
    signals: [{ selector: ".video-react .video-react-video" }],
  },
  {
    id: "react-h5-audio-player",
    name: "React H5 Audio Player",
    category: "components",
    signals: [{ selector: ".rhap_container .rhap_main" }],
  },
  browserApi("dplayer", "DPlayer", "components", "DPlayer", ["prototype.switchVideo"], "version"),
  {
    id: "aplayer",
    name: "APlayer",
    category: "components",
    when: () =>
      hasMethods(win, "APlayer.prototype.switchAudio") ||
      hasMethods(win, "APlayer.prototype.setMusic"),
    signals: [{ global: "APlayer" }],
    version: [globalVersion("APlayer.version")],
  },
  {
    id: "artplayer",
    name: "ArtPlayer",
    category: "components",
    signals: [{ selector: ".art-video-player > .art-video" }],
    version: [apiVersion("Artplayer.version", "Artplayer")],
  },
  {
    id: "xgplayer",
    name: "XGPlayer",
    category: "components",
    signals: [{ selector: ".xgplayer > xg-controls" }],
  },
  {
    id: "fluid-player",
    name: "Fluid Player",
    category: "components",
    when: () => hasMethods(win, "fluidPlayer"),
    signals: [{ global: "fluidPlayer" }],
  },
  {
    id: "openplayerjs",
    name: "OpenPlayerJS",
    category: "components",
    when: () => hasMethods(win, "OpenPlayerJS"),
    signals: [{ global: "OpenPlayerJS" }],
  },
  browserApi("ovenplayer", "OvenPlayer", "components", "OvenPlayer", [
    "create",
    "getPlayerByContainerId",
  ]),
  browserApi("ableplayer", "Able Player", "components", "AblePlayer", [
    "getActiveDOMElement",
    "localGetElementById",
  ]),
  browserApi(
    "jplayer",
    "jPlayer",
    "components",
    "jQuery.jPlayer",
    ["prototype.setMedia", "prototype.pauseOthers"],
    "prototype.version.script",
  ),
  browserApi(
    "clappr",
    "Clappr",
    "components",
    "Clappr",
    ["Player", "UIContainerPlugin"],
    "version",
  ),
  {
    id: "hls-js",
    name: "hls.js",
    category: "other",
    when: (ctx) => hasMethods(win, "Hls.isSupported") || elementHls(ctx),
    version: [
      apiVersion("Hls.version", "Hls.isSupported"),
      {
        label: "hls.js on a player element",
        read: (ctx) => readProp(elementHls(ctx), "version"),
      },
    ],
  },
  browserApi(
    "dash-js",
    "dash.js",
    "other",
    "dashjs",
    ["MediaPlayer", "MediaPlayerFactory.create"],
    "Version",
  ),
  {
    ...browserApi("shaka-player", "Shaka Player", "components", "shaka", [
      "Player",
      "polyfill.installAll",
    ]),
    version: [embeddedVersion("shaka.Player.version")],
  },
  browserApi("flv-js", "flv.js", "other", "flvjs", ["createPlayer", "getFeatureList"], "version"),
  browserApi(
    "mpegts-js",
    "mpegts.js",
    "other",
    "mpegts",
    ["createPlayer", "getFeatureList"],
    "version",
  ),
  {
    id: "webtorrent",
    name: "WebTorrent",
    category: "other",
    when: () => typeof readProp(win, "WebTorrent.WEBRTC_SUPPORT") === "boolean",
    signals: [{ global: "WebTorrent" }],
    version: [globalVersion("WebTorrent.VERSION")],
  },
  {
    id: "google-ima",
    name: "Google IMA SDK",
    category: "analytics",
    signals: [
      { when: () => hasMethods(win, "google.ima.AdsLoader"), label: "window.google.ima API" },
      {
        script:
          /^https?:\/\/imasdk\.googleapis\.com\/js\/sdkloader\/ima3(?:_dai)?(?:_debug)?\.js(?:[?#]|$)/,
        likely: true,
      },
    ],
    version: [apiVersion("google.ima.VERSION", "google.ima.AdsLoader")],
  },
  {
    id: "google-cast",
    name: "Google Cast SDK",
    category: "other",
    signals: [
      {
        when: () => hasMethods(win, "cast.framework.CastContext.getInstance"),
        label: "window.cast.framework API",
      },
    ],
    version: [apiVersion("cast.framework.VERSION", "cast.framework.CastContext.getInstance")],
  },
  {
    id: "wavesurfer",
    name: "wavesurfer.js",
    category: "components",
    signals: [
      {
        when: () => hasMethods(win, "WaveSurfer.create"),
        label: "window.WaveSurfer API",
      },
      {
        when: ({ snapshot }) =>
          snapshot.elements.some((element) =>
            element.shadowRoot?.querySelector(
              '[part="scroll"] > [part="wrapper"] > [part="canvases"]',
            ),
          ),
        label: "wavesurfer.js waveform in a shadow root",
      },
    ],
    version: [apiVersion("WaveSurfer.VERSION", "WaveSurfer.create")],
  },
  {
    id: "howler",
    name: "Howler.js",
    category: "other",
    when: () => hasMethods(win, "Howler.volume", "Howl.prototype.play"),
    signals: [{ global: "Howler" }, { global: "Howl" }],
  },
  browserApi("tone-js", "Tone.js", "other", "Tone", ["Synth", "Oscillator", "start"], "version"),
  {
    id: "soundmanager2",
    name: "SoundManager 2",
    category: "other",
    when: () => hasMethods(win, "soundManager.createSound", "soundManager.setup"),
    signals: [{ global: "soundManager" }],
    version: [
      {
        label: "window.soundManager.versionNumber",
        read: () => {
          const version = readProp(win, "soundManager.versionNumber");
          return typeof version === "string" ? version.match(/^V(\d+\.\d+[a-z]?)/)?.[1] : undefined;
        },
      },
    ],
  },
  {
    id: "amplitudejs",
    name: "AmplitudeJS",
    category: "components",
    when: () =>
      hasMethods(win, "Amplitude.getActivePlaylist") &&
      (hasMethods(win, "Amplitude.getSongAtIndex") || hasMethods(win, "Amplitude.getSongByIndex")),
    signals: [{ global: "Amplitude" }],
    version: [
      {
        label: "Amplitude.getVersion()",
        read: () =>
          hasMethods(win, "Amplitude.getVersion")
            ? versionString(attempt(() => win.Amplitude.getVersion()))
            : undefined,
      },
    ],
  },
];
