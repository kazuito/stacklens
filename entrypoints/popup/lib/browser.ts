import brave from "@thesvg/icons/brave-browser";
import chrome from "@thesvg/icons/chrome";
import chromium from "@thesvg/icons/chromium";
import edge from "@thesvg/icons/microsoft-edge";
import opera from "@thesvg/icons/opera";
import operaGx from "@thesvg/icons/opera-gx";
import vivaldi from "@thesvg/icons/vivaldi";
import { useEffect, useState } from "react";
import dia from "@/assets/browsers/dia.png";

export interface Browser {
  name: string;
  logo: string;
}

const svgUrl = ({ svg }: { svg: string }) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const CHROMIUM: Browser = { name: "Chromium", logo: svgUrl(chromium) };
const DIA: Browser = { name: "Dia", logo: dia };

/** Most specific first: other browsers can list Edge or Chrome next to their own brand */
const BROWSERS = [
  { brand: "Brave", name: "Brave", logo: svgUrl(brave) },
  { brand: "Opera GX", name: "Opera GX", logo: svgUrl(operaGx) },
  { brand: "Opera Air", name: "Opera Air", logo: svgUrl(opera) },
  { brand: "Opera", name: "Opera", logo: svgUrl(opera) },
  { brand: "Vivaldi", name: "Vivaldi", logo: svgUrl(vivaldi) },
  { brand: "Microsoft Edge", name: "Edge", logo: svgUrl(edge) },
  { brand: "Google Chrome", name: "Chrome", logo: svgUrl(chrome) },
];

/** Dia lists only Chromium among its brands, but always runs this built-in extension (its ID is fixed by the manifest key) */
const DIA_CHAT_EXTENSION = "cnmkapobonpnoikggfbonmdkknnglejo";
/** Messages to Dia chat fail this way because it opts into another serialization; missing extensions fail with "does not exist" */
const DIA_CHAT_REPLY = "different message serialization format";
const PROBE_TIMEOUT = 500;
const GREASE_BRAND = /^Not.A.Brand$/;

interface NavigatorUAData {
  brands: { brand: string }[];
}

function brands(): string[] {
  const { userAgentData } = navigator as Navigator & { userAgentData?: NavigatorUAData };
  return userAgentData?.brands.map(({ brand }) => brand) ?? [];
}

function brandedBrowser(): Browser | undefined {
  const listed = new Set(brands());
  const found = BROWSERS.find(({ brand }) => listed.has(brand));
  return found && { name: found.name, logo: found.logo };
}

const onlyChromium = () => {
  const listed = brands();
  return (
    listed.includes("Chromium") &&
    listed.every((brand) => brand === "Chromium" || GREASE_BRAND.test(brand))
  );
};

async function isDia(): Promise<boolean> {
  const reply = browser.runtime.sendMessage(DIA_CHAT_EXTENSION, {}).then(
    () => false,
    (error: unknown) => String(error).includes(DIA_CHAT_REPLY),
  );
  const timeout = new Promise<boolean>((resolve) => setTimeout(resolve, PROBE_TIMEOUT, false));
  return Promise.race([reply, timeout]);
}

let detected: Promise<Browser> | undefined;
let known: Browser | undefined;

export function detectBrowser(): Promise<Browser> {
  detected ??= (async () => {
    const dia = onlyChromium() && (await isDia().catch(() => false));
    known = dia ? DIA : (brandedBrowser() ?? CHROMIUM);
    return known;
  })();
  return detected;
}

export function useBrowser(): Browser {
  const [current, setCurrent] = useState(() => known ?? brandedBrowser() ?? CHROMIUM);
  useEffect(() => {
    let live = true;
    detectBrowser().then((browser) => live && setCurrent(browser));
    return () => {
      live = false;
    };
  }, []);
  return current;
}
