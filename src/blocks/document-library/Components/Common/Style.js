import {
  getBorderBoxCSS,
  getTypoCSS,
} from "../../../../../../bpl-tools/utils/getCSS";
import { cssAlign, cssBox, cssColor, cssIdent, cssNumber, safeBorder, safeTypo } from "../../../../utils/safeCss";
import { defaultValues, normalizeKeys } from "../../../../DocumentLibrary/Utils/options";

const Style = ({ settingsData: rawSettingsData, id, template = "grid" }) => {
  const settingsData = normalizeKeys(rawSettingsData, defaultValues.settings);
  const { styles, header: settingsHeader, documentLibrary } = settingsData;
  const { toolbarBox, documentBox, docsViewPerRow } = documentLibrary;
  const {
    isDisplayToolbar,
    isDisplayFilterType,
    isDisplaySearchBox,
    isDisplaySortBy,
  } = toolbarBox;
  const { downloadButton, viewButton, options } = documentBox;
  const { displayIcon, displaySize, displayDate } = options;
  const { header } = styles;

  const blockWrapper = `#${cssIdent(id)}`;
  const fullContainer = `${blockWrapper} .bplDl-container`;
  const topHeader = `${fullContainer} .bplDl-header`;
  const headerTitle = `${topHeader} .bplDl-title`;
  const headerDescription = `${topHeader} .bplDl-subtitle`;

  const content = `${fullContainer} .bplDl-content`;
  const toolbar = `${content} .bplDl-toolbar`;
  const searchBox = `${toolbar} .bplDl-search`;
  const searchType = `${toolbar} .bplDl-select`;
  const sortType = `${toolbar} .bplDl-select-sort`;

  const documentGrid = `${content} .bplDl-grid`;
  // Desktop columns; style.scss reduces them on tablets and phones.
  const columns = Math.max(1, Math.round(cssNumber(docsViewPerRow, 3)));
  const docBox = `${documentGrid} .bplDl-card`;
  const fileNameEl = `${docBox} .bplDl-name`;
  const fileSizeEl = `${docBox} .bplDl-size`;
  const fileDateEl = `${docBox} .bplDl-meta`;
  const fileIcon = `${docBox} .bplDl-card-top svg`;

  const downloadBtnEl = `${docBox} .bplDl-actions .bplDl-btn.bplDl-download-btn`;
  const viewBtnEl = `${docBox} .bplDl-actions .bplDl-btn.bplDl-view-btn`;

  // The List layout reuses the Document Box colours so a library keeps its
  // look when the layout changes; its own extras live in templates.list.
  const list = settingsData?.templates?.list || {};
  const rowActions = `${content} .bplDl-row-actions`;
  const listRow = `${content} .bplDl-list-row`;
  const listRadius = cssNumber(list.borderRadius, 10);

  const listCSS = `
    ${rowActions} .bplDl-download-btn {
      color: ${cssColor(downloadButton.textColor.normal)};
      background: ${cssColor(downloadButton.bgColor.normal)};
    }
    ${rowActions} .bplDl-download-btn:hover {
      color: ${cssColor(downloadButton.textColor.hover)};
      background: ${cssColor(downloadButton.bgColor.hover)};
    }
    ${rowActions} .bplDl-view-btn {
      color: ${cssColor(viewButton.textColor.normal)};
      background: ${cssColor(viewButton.bgColor.normal)};
    }
    ${rowActions} .bplDl-view-btn:hover {
      color: ${cssColor(viewButton.textColor.hover)};
      background: ${cssColor(viewButton.bgColor.hover)};
    }
    ${content} .bplDl-list,
    ${content} .bplDl-list-row {
      border-color: ${cssColor(list.dividerColor) || "#e5e7eb"};
    }
    ${content} .bplDl-list {
      border-radius: ${listRadius}px;
    }
    ${listRow} {
      background: ${cssColor(list.rowBg?.normal) || "transparent"};
    }
    ${listRow}:hover {
      background: ${cssColor(list.rowBg?.hover) || "transparent"};
    }
    ${listRow} .bplDl-list-title { color: ${cssColor(documentBox.fileNameColor.normal)}; }
    ${listRow}:hover .bplDl-list-title { color: ${cssColor(documentBox.fileNameColor.hover)}; }
    ${listRow} .bplDl-list-meta { color: ${cssColor(documentBox.sizeColor.normal)}; }
    ${listRow}:hover .bplDl-list-meta { color: ${cssColor(documentBox.sizeColor.hover)}; }
  `;
  

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
          ${getTypoCSS("", safeTypo(header?.title.typo))?.googleFontLink}
          ${getTypoCSS("", safeTypo(header?.description.typo))?.googleFontLink}
          ${getTypoCSS(`${headerTitle}`, safeTypo(header?.title.typo)).styles}
          ${getTypoCSS(`${headerDescription}`, safeTypo(header?.description.typo)).styles}

          ${topHeader} {
            display: ${settingsHeader.isDisplayHeader ? "block" : "none"};
            background: ${cssColor(header.bgColor)};
            text-align: ${cssAlign(settingsHeader.textAlign)};
          }
          ${headerTitle} {
            color: ${cssColor(header.title.color)};  
          }
          ${headerDescription} {
            color: ${cssColor(header.description.color)};  
          }
          ${content} {
            background: ${cssColor(documentLibrary.bgColor)};
            padding: ${cssBox(documentLibrary?.padding)};
          }
          ${toolbar} {
            ${isDisplayToolbar ? "" : "display: none"};
            padding: ${cssBox(toolbarBox?.padding)};
            background: ${cssColor(toolbarBox?.bgColor)};
          }
          ${searchBox} {
            ${isDisplaySearchBox ? "" : "display: none"};
          }
          ${searchType} {
            ${isDisplayFilterType ? "" : "display: none"};
          }
          ${sortType} {
            ${isDisplaySortBy ? "" : "display: none"};
          }
          ${documentGrid} {
            --bpldl-cols: ${columns};
            --bpldl-cols-tablet: ${Math.min(columns, 2)};
            gap: ${cssNumber(documentLibrary?.rowGap, 20)}px;
          }
          ${docBox} {
            background: ${cssColor(documentBox.bgColor.normal)};
            padding: ${cssBox(documentBox?.padding)};
            ${getBorderBoxCSS(safeBorder(documentBox?.border?.normal))};
            border-radius: ${cssNumber(documentBox?.borderRadius, 10)}px;
          }
          ${docBox}:hover  {
            background: ${cssColor(documentBox.bgColor.hover)};
            ${getBorderBoxCSS(safeBorder(documentBox?.border?.hover))};
          }
          ${fileIcon} {
            ${displayIcon ? "" : "display: none"};
            color: ${cssColor(documentBox.iconColor.normal)};
          }
          ${fileNameEl} {
            color: ${cssColor(documentBox.fileNameColor.normal)};
          }
          ${fileSizeEl} {
            ${displaySize ? "" : "display: none"};
            color: ${cssColor(documentBox.sizeColor.normal)};
          }
          ${fileDateEl} {
            ${displayDate ? "" : "display: none"};
            color: ${cssColor(documentBox.dateColor.normal)};
          }
          ${docBox}:hover .bplDl-card-top svg{
            color: ${cssColor(documentBox.iconColor.hover)};
          }
          ${docBox}:hover .bplDl-name {
            color: ${cssColor(documentBox.fileNameColor.hover)};
          }
          ${docBox}:hover .bplDl-size {
            color: ${cssColor(documentBox.sizeColor.hover)};
          }
          ${docBox}:hover .bplDl-meta {
            color: ${cssColor(documentBox.dateColor.hover)};
          }
          ${downloadBtnEl} {
            ${downloadButton.isDisplay ? "" : "display: none"};
            color: ${cssColor(downloadButton.textColor.normal)};
            background: ${cssColor(downloadButton.bgColor.normal)};
          }
          ${downloadBtnEl}:hover {
            color: ${cssColor(downloadButton.textColor.hover)};
            background: ${cssColor(downloadButton.bgColor.hover)};
          }
          ${downloadBtnEl}>span {
            ${downloadButton.isText ? "" : "display: none"};
          }
          ${viewBtnEl} {
            ${viewButton.isDisplay ? "" : "display: none"};
            color: ${cssColor(viewButton.textColor.normal)};
            background: ${cssColor(viewButton.bgColor.normal)};
          }
          ${viewBtnEl}:hover {
            color: ${cssColor(viewButton.textColor.hover)};
            background: ${cssColor(viewButton.bgColor.hover)};
          }
          ${viewBtnEl}>span {
            ${viewButton.isText ? "" : "display: none"};
          }
          ${template === "list" ? listCSS : ""}

          `.replace(/\s+/g, " "),
        }}
      />
    </>
  );
};

export default Style;
