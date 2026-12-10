import brave from "@thesvg/icons/brave-browser";
import chrome from "@thesvg/icons/chrome";
import chromium from "@thesvg/icons/chromium";
import edge from "@thesvg/icons/microsoft-edge";
import opera from "@thesvg/icons/opera";
import operaGx from "@thesvg/icons/opera-gx";
import vivaldi from "@thesvg/icons/vivaldi";

const CHROMIUM = { name: "Chromium", icon: chromium };

/** Most specific first: other browsers can list Edge or Chrome next to their own brand */
const BROWSERS = [
  { brand: "Brave", name: "Brave", icon: brave },
  { brand: "Opera GX", name: "Opera GX", icon: operaGx },
  { brand: "Opera Air", name: "Opera Air", icon: opera },
  { brand: "Opera", name: "Opera", icon: opera },
  { brand: "Vivaldi", name: "Vivaldi", icon: vivaldi },
  { brand: "Microsoft Edge", name: "Edge", icon: edge },
  { brand: "Google Chrome", name: "Chrome", icon: chrome },
];

interface NavigatorUAData {
  brands: { brand: string }[];
}

export interface Browser {
  name: string;
  logo: string;
}

export function currentBrowser(): Browser {
  const { userAgentData } = navigator as Navigator & { userAgentData?: NavigatorUAData };
  const brands = new Set(userAgentData?.brands.map(({ brand }) => brand));
  const { name, icon } = BROWSERS.find(({ brand }) => brands.has(brand)) ?? CHROMIUM;
  return { name, logo: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(icon.svg)}` };
}
