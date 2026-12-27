import React from "react";
import { cssIdent, cssSize } from "../../../../utils/safeCss";

const Style = ({ attributes = {}, id = "", uniqueId = "" }) => {
  const { displayDimensions = {} } = attributes;

  const { width = {}, height = {} } = displayDimensions;

  const parseDim = (prop, defaultVal, type = "desktop") =>
    (typeof prop === "object" && prop !== null ? cssSize(prop[type], prop.unit) : cssSize(prop)) || defaultVal;

  // Wide/Full alignment sizes the block itself; the viewer just fills it.
  const isAligned = attributes.align === "wide" || attributes.align === "full";

  // Extract dimensions
  const w_d = isAligned ? "100%" : parseDim(width, "100%", "desktop");
  const w_t = isAligned ? "100%" : parseDim(width, w_d, "tablet");
  const w_m = isAligned ? "100%" : parseDim(width, w_t, "mobile");

  const h_d = parseDim(height, "840px", "desktop");
  const h_t = parseDim(height, h_d, "tablet");
  const h_m = parseDim(height, h_t, "mobile");

  // The class is repeated so these rules keep the specificity they have always had; with less, a
  // theme's own !important rules could start to win and resize documents already on a page.
  const uniqueClass = cssIdent(uniqueId || id);
  const container = `.ppv_container.${uniqueClass}.${uniqueClass}`;

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: `
          ${container} {
            width: ${w_d} !important;
            height: ${h_d} !important;
            position: relative;
            display: flex;
            flex-direction: column;
          }

          @media (max-width: 991px) {
            ${container} {
              width: ${w_t} !important;
              height: ${h_t} !important;
            }
          }

          @media (max-width: 767px) {
            ${container} {
              width: ${w_m} !important;
              height: ${h_m} !important;
            }
          }
        `,
      }}
    />
  );
};

export default Style;
