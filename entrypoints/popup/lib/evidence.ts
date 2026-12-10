import type { Evidence } from "@/lib/types";

export interface EvidencePart {
  text: string;
  code?: true;
  /** Long values are cut in the middle so the end (a file name, a class hash) stays readable */
  middle?: true;
}

const TAIL_LIMIT = 20;

export function shortUrl(url: string): string {
  return url.replace(/^[a-z][\w+.-]*:\/\//i, "");
}

/** Splits a value into a head that may be truncated and a tail that always stays visible */
export function splitTail(text: string): [head: string, tail: string] {
  const slash = text.lastIndexOf("/");
  const start = slash >= 0 && text.length - slash <= TAIL_LIMIT ? slash : text.length - TAIL_LIMIT;
  return start > 0 ? [text.slice(0, start), text.slice(start)] : ["", text];
}

const COLLAPSED_COUNT = 2;
const COLLAPSE_FROM = 4;

/** Long lists start with their first two items; three or fewer are always shown in full */
export function visibleEvidence<T>(items: T[], expanded: boolean): { shown: T[]; hidden: number } {
  if (expanded || items.length < COLLAPSE_FROM) return { shown: items, hidden: 0 };
  return { shown: items.slice(0, COLLAPSED_COUNT), hidden: items.length - COLLAPSED_COUNT };
}

export function evidenceParts(evidence: Evidence): EvidencePart[] {
  switch (evidence.kind) {
    case "global":
      return [{ text: "Global " }, { text: `window.${evidence.path}`, code: true }];
    case "windowKey":
      return [{ text: "Global " }, { text: `window.${evidence.key}`, code: true }];
    case "selector":
      return [{ text: "Element " }, { text: evidence.selector, code: true }];
    case "attribute":
      return [{ text: "Attribute " }, { text: evidence.name, code: true }];
    case "className":
      return [
        { text: evidence.tokens.length > 1 ? "Classes " : "Class " },
        ...evidence.tokens.flatMap((token, index): EvidencePart[] => [
          ...(index ? [{ text: " " }] : []),
          { text: token, code: true, middle: true },
        ]),
      ];
    case "idPrefix":
      return [{ text: "IDs starting with " }, { text: evidence.prefix, code: true }];
    case "cssVar":
      return [
        { text: "CSS variable " },
        { text: evidence.name, code: true },
        ...(evidence.on === "body" ? [{ text: " on body" }] : []),
      ];
    case "meta":
      return [{ text: "Meta tag " }, { text: `${evidence.name}: ${evidence.content}`, code: true }];
    case "script":
      return [{ text: "Script " }, { text: shortUrl(evidence.url), code: true, middle: true }];
    case "header":
      return [
        { text: "Response header " },
        {
          text: evidence.value ? `${evidence.name}: ${evidence.value}` : evidence.name,
          code: true,
        },
      ];
    case "check":
      return [{ text: evidence.label }];
  }
}

export function evidenceText(evidence: Evidence): string {
  const facts = [
    evidence.version && `version ${evidence.version}`,
    evidence.likely && "heuristic",
  ].filter(Boolean);
  const text = evidenceParts(evidence)
    .map(({ text, code }) => (code ? `\`${text}\`` : text))
    .join("");
  return facts.length ? `${text} (${facts.join(", ")})` : text;
}
