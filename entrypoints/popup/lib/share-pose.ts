export interface Size {
  width: number;
  height: number;
}

const POPUP_WIDTH = 360;
const MAX_POPUP_HEIGHT = 600;
/** The image as laid out before its transform, hanging out of the band's bottom right */
const SHEET = { width: 600, height: 600 / 1.91, left: 110, below: 60 };
const TEXT_TOP = 16;
const IMAGE_GAP = 14;
const FOOTER = 58;
const STANDING = { width: 328, minHeight: 120, radius: 10 };

export const BAND_HEIGHT = 144;

export interface SharePose {
  /** Height of the whole section */
  height: number;
  image: { height: number; borderRadius: number; transform: string };
}

/** Both poses list the same functions, so the transition interpolates each one instead of a matrix */
const transform = (x: number, y: number, tilt: number, turn: number, scale: number) =>
  `translate(${x}px, ${y}px) rotateX(${tilt}deg) rotateZ(${turn}deg) scale(${scale})`;

export const LYING: SharePose = {
  height: BAND_HEIGHT,
  image: { height: SHEET.height, borderRadius: 0, transform: transform(0, 0, 55, -30, 1) },
};

/** The image upright and uncropped below the text, small enough to fit the popup with it */
export function standingPose(textHeight: number, natural: Size): SharePose {
  const ratio = natural.width / natural.height;
  const room = MAX_POPUP_HEIGHT - TEXT_TOP - textHeight - IMAGE_GAP - FOOTER;
  const height = Math.min(STANDING.width / ratio, Math.max(room, STANDING.minHeight));
  const scale = (height * ratio) / SHEET.width;
  return {
    height: Math.round(TEXT_TOP + textHeight + IMAGE_GAP + height + FOOTER),
    image: {
      height: height / scale,
      borderRadius: STANDING.radius / scale,
      transform: transform(
        POPUP_WIDTH / 2 - (SHEET.left + SHEET.width / 2),
        -(SHEET.below + FOOTER),
        0,
        0,
        scale,
      ),
    },
  };
}
