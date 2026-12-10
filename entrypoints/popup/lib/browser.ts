import brave from "@thesvg/icons/brave-browser";
import chrome from "@thesvg/icons/chrome";
import chromium from "@thesvg/icons/chromium";
import edge from "@thesvg/icons/microsoft-edge";
import opera from "@thesvg/icons/opera";
import vivaldi from "@thesvg/icons/vivaldi";

const CHROMIUM = { name: "Chromium", icon: chromium };

const BROWSERS = new Map([
  ["Brave", { name: "Brave", icon: brave }],
  ["Google Chrome", { name: "Chrome", icon: chrome }],
  ["Microsoft Edge", { name: "Edge", icon: edge }],
  ["Opera", { name: "Opera", icon: opera }],
  ["Vivaldi", { name: "Vivaldi", icon: vivaldi }],
]);

interface NavigatorUAData {
  brands: { brand: string }[];
}

export interface Browser {
  name: string;
  logo: string;
}

export function currentBrowser(): Browser {
  const { userAgentData } = navigator as Navigator & { userAgentData?: NavigatorUAData };
  const known = userAgentData?.brands.map(({ brand }) => BROWSERS.get(brand)).find(Boolean);
  const { name, icon } = known ?? CHROMIUM;
  return { name, logo: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(icon.svg)}` };
}
