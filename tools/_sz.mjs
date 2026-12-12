import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
GlobalFonts.registerFromPath("scene/assets/fonts/wall-kufi-700.woff2", "WallKufi");
const c = createCanvas(1120, 944).getContext("2d");
for (const size of [210]) {
  c.font = `700 ${size}px WallKufi`;
  for (const t of ["Pellegrino", "lemonade.", "with chips", "everybody", "Baccarat", "is 'bout to be a", "Move your body, this", "homicide scene."]) {
    console.log(size, JSON.stringify(t), Math.round(c.measureText(t).width));
  }
}
