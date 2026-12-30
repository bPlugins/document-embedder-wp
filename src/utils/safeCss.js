// Settings become text inside a <style> tag, where a stray } or ; lets a value restyle the whole
// page. Typed markup reaches the scripts without passing through PHP, so every value is checked
// here, right before the CSS is built. Mirrors Functions::css_size() in PHP.

const UNITS = "px|%|em|rem|vw|vh|vmin|vmax|svw|svh|lvw|lvh|dvw|dvh|ch|ex|cm|mm|in|pt|pc";
const SIZE = new RegExp(`^(\\d+|\\d*\\.\\d+)(${UNITS})$`, "i");
const NUMBER = /^(\d+|\d*\.\d+)$/;
const SIZE_KEYWORDS = ["auto", "min-content", "max-content", "fit-content", "inherit", "initial", "unset"];

const MATH = ["calc", "min", "max", "clamp", "var"];
const COLORS = ["rgb", "rgba", "hsl", "hsla", "hwb", "lab", "lch", "oklab", "oklch", "color", "color-mix"];
const GRADIENTS = ["linear-gradient", "radial-gradient", "conic-gradient", "repeating-linear-gradient", "repeating-radial-gradient", "repeating-conic-gradient"];

const BORDER_STYLES = ["none", "hidden", "solid", "dashed", "dotted", "double", "groove", "ridge", "inset", "outset"];
const SIDES = ["top", "right", "bottom", "left"];

// A trailing semicolon typed by hand always worked, so it is dropped rather than refused.
const tidy = (value) =>
  typeof value === "string" || typeof value === "number" ? String(value).trim().replace(/[\s;]+$/, "") : "";

// One whole function call: `outer` on the outside, only known functions inside, plain characters
// throughout, no comment opener, and parentheses that close exactly at the end.
const isFunction = (value, outer, inner) => {
  const name = /^([a-z-]+)\(/i.exec(value)?.[1].toLowerCase();
  if (!outer.includes(name) || !/^[\w#%.,()+*/\s-]+$/.test(value) || value.includes("/*")) return false;
  if ([...value.matchAll(/([\w-]+)\(/g)].some((m) => !inner.includes(m[1].toLowerCase()))) return false;

  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "(") depth++;
    if (value[i] === ")" && --depth === 0) return i === value.length - 1;
  }
  return false;
};

/** A width, height or padding, or "" when it is not one. A bare number gets `unit`. */
export const cssSize = (value, unit = "px") => {
  const size = tidy(value);
  if (NUMBER.test(size)) {
    return size + (SIZE.test(`1${unit}`) ? unit : "px");
  }
  return SIZE.test(size) || SIZE_KEYWORDS.includes(size.toLowerCase()) || isFunction(size, MATH, MATH) ? size : "";
};

/** A colour, or a gradient typed into a background colour field; "" for anything else. */
export const cssColor = (value) => {
  const color = tidy(value);
  return /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(color) ||
    /^[a-z]+$/i.test(color) ||
    isFunction(color, [...COLORS, ...GRADIENTS, "var"], [...COLORS, ...GRADIENTS, ...MATH])
    ? color
    : "";
};

export const cssNumber = (value, fallback) => {
  const number = typeof value === "string" || typeof value === "number" ? tidy(value) : "";
  return NUMBER.test(number) ? Number(number) : fallback;
};

export const cssAlign = (value) =>
  ["left", "center", "right", "justify", "start", "end"].includes(value) ? value : "";

/** Padding as "10px 0px", or { top, right, bottom, left }. One bad side drops it all, as CSS does. */
export const cssBox = (box) => {
  if (typeof box === "string") {
    const parts = tidy(box).split(/\s+/).map((part) => cssSize(part));
    return parts.length <= 4 && parts.every(Boolean) ? parts.join(" ") : "";
  }
  if (!box || typeof box !== "object") return "";

  const filled = SIDES.map((side) => box[side] || "");
  if (filled.every((side) => !side)) return "";
  const sizes = filled.map((side) => (side ? cssSize(side) : "0"));
  return sizes.every(Boolean) ? sizes.join(" ") : "";
};

/** The border object getBorderBoxCSS() takes, holding only checked values. */
export const safeBorder = (border) => {
  if (!border || typeof border !== "object") return undefined;

  const clean = (b) => {
    const out = {};
    if (b && typeof b === "object") {
      if (cssSize(b.width)) out.width = cssSize(b.width);
      if (BORDER_STYLES.includes(b.style)) out.style = b.style;
      if (cssColor(b.color)) out.color = cssColor(b.color);
    }
    return out;
  };

  return SIDES.some((side) => side in border)
    ? Object.fromEntries(SIDES.filter((side) => border[side]).map((side) => [side, clean(border[side])]))
    : clean(border);
};

/** The typography object getTypoCSS() takes, without any value that is more than plain words. */
export const safeTypo = (typo) => {
  if (!typo || typeof typo !== "object") return {};

  const isPlain = (value) => typeof value === "number" || (typeof value === "string" && /^[\w.%\s-]*$/.test(value));
  const plainOnly = (object) => Object.fromEntries(Object.entries(object).filter(([, value]) => isPlain(value)));

  const clean = plainOnly(typo);
  if (typo.fontSize && typeof typo.fontSize === "object") clean.fontSize = plainOnly(typo.fontSize);
  return clean;
};

/** An element id as part of a selector: typed markup chooses its own id. */
export const cssIdent = (id) => CSS.escape(String(id ?? ""));
