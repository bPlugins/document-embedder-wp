import { useState, useEffect } from "react";
import { __ } from "@wordpress/i18n";
import PDFJSViewer from "./PDFJSViewer";
import IframePreview from "./IframePreview";
import { isBoxUrl, getBoxEmbedUrl } from "./boxUrl";
import FlipbookViewer from "./FlipbookViewer";
import Style from "./Style";
import DocToolbar from "./DocToolbar";
import { safeDocUrl } from "../../../../utils/safeUrl";
import { isDropboxUrl, getDropboxFileUrl } from "../../../../utils/dropboxUrl";

const Viewer = ({ attributes, userData = {}, pluginUrl = "", postId = 0, id = "", isEditor = false }) => {
  const {
    documentSource = {},
    toolbar = {},
    downloadManagement = {},
    performance = {},
    // Set by render.php only for the document metabox's live preview request. Never set on
    // the front end.
    _de_preview_editing = false,
  } = attributes;

  // The document metabox's live preview iframe, as flagged by render.php.
  const isMetaboxPreview = _de_preview_editing === true || _de_preview_editing === "1";

  // Authoring context: the block editor's own preview, or the metabox live preview iframe.
  const isAuthoring = isEditor || isMetaboxPreview;

  const { doc: storedDoc = "", viewer = "default", googleDrive = false } = documentSource;
  // Straight from post_content in the editor, so it is checked here as well as in render.php.
  const doc = safeDocUrl(storedDoc);
  const { showName = false, download = false, _de_download_position = "toolbar" } = toolbar;
  // Reliability: auto-fallback if the Google Docs Viewer times out. Defaults on; only acts on failure.
  const { gviewFallback = true } = performance;
  const {
    downloadButtonText = "Download",
    _de_download_behavior = "download",
    _de_download_filename = "",
    _de_download_show_count = false,
    // Only used to tell the server that a limit is set, so it knows to keep the hashed IP the
    // limit is counted by. The allowance itself is per IP and only the server can evaluate it,
    // so the verdict arrives as limit_reached on the tracking response.
    _de_download_limit = 0,
    // Blocks saved in 2.3.0 and 2.3.1 can hold a download restriction, set when the free editor
    // offered one. It must keep working: ignoring it would open those files to everyone.
    _de_download_access = "everyone",
    _de_download_access_roles = [],
    _de_download_access_message = "Access Denied",
  } = downloadManagement;

  const [downloadCount, setDownloadCount] = useState(0);
  const [limitReached, setLimitReached] = useState(false);

  // Google Docs Viewer downtime fallback state.
  const [gviewFailed, setGviewFailed] = useState(false);

  const handleGViewError = () => {
    if (gviewFallback) {
      setGviewFailed(true);
    }
  };

  useEffect(() => {
    if (userData.limitReached) {
      setLimitReached(true);
    }
    if (userData.downloadCount) {
      setDownloadCount(userData.downloadCount);
    }
  }, [userData]);

  const filename = doc ? doc.substring(doc.lastIndexOf("/") + 1) : "";

  const getFileExtension = (url) => {
    if (!url) return "";
    try {
      const cleanUrl = url.split(/[?#]/)[0];
      return cleanUrl.substring(cleanUrl.lastIndexOf(".") + 1).toLowerCase();
    } catch (e) {
      return "";
    }
  };

  // A Dropbox shared link is a page; the viewers need the file behind it.
  const isDropbox = isDropboxUrl(doc);
  const dropboxFile = getDropboxFileUrl(doc);
  const fileUrl = dropboxFile || doc;

  const ext = getFileExtension(fileUrl);
  const pdfjsUrl = `${pluginUrl}assets/pdfjs-new/web/viewer.html?file=${encodeURIComponent(doc)}&toolbar_theme=dark`;
  let frameUrl = "";

  const isGoogleUrl = doc.includes("drive.google.com") || doc.includes("docs.google.com");
  // Checked first, and only on a Box shared-link URL, so no URL an existing block holds changes engine.
  const isBox = isBoxUrl(doc);

  if (isBox) {
    frameUrl = getBoxEmbedUrl(doc);
  } else if (isGoogleUrl) {
    frameUrl = doc.replace("/view", "/preview");
  } else if (googleDrive) {
    frameUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(doc)}`;
  } else if (ext === "pdf") {
    // The bundled PDF.js viewer refuses files from another site, so Dropbox PDFs go to Google.
    if (viewer === "custom" && !isDropbox) {
      frameUrl = pdfjsUrl;
    } else {
      frameUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(fileUrl)}`;
    }
  } else if (["ppt", "pptx", "xls", "xlsx", "doc", "docx", "odt", "ods", "odp"].includes(ext)) {
    // Office Online also renders OpenDocument files (odt/ods/odp). rtf/csv fall through to Google.
    frameUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`;
  } else {
    frameUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(fileUrl)}`;
  }

  const isDownloadRestricted = () => {
    if (_de_download_access === "loggedin" && !userData.isLoggedIn) {
      return true;
    }
    if (_de_download_access === "roles") {
      if (!userData.isLoggedIn) return true;
      const allowedRoles = Array.isArray(_de_download_access_roles) ? _de_download_access_roles : [];
      const userRoles = Array.isArray(userData.userRoles) ? userData.userRoles : [];
      const hasAccess = allowedRoles.some((role) => userRoles.includes(role));
      return !hasAccess;
    }
    return false;
  };

  const trackDownload = (behavior, newTab) => {
    if (typeof window.bplde_obj === "undefined") {
      if (behavior === "newtab" && newTab) {
        newTab.location.href = doc;
      } else {
        const link = document.createElement("a");
        link.href = doc;
        link.download = _de_download_filename || true;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      return;
    }

    const formData = new FormData();
    formData.append("action", "de_track_download");
    formData.append("nonce", window.bplde_obj.track_nonce);
    formData.append("document_id", postId);
    if (Number(_de_download_limit) > 0) {
      formData.append("limited", "1");
    }

    fetch(window.bplde_obj.ajax_url, {
      method: "POST",
      body: formData,
    })
      .then((res) => res.json())
      .then((res) => {
        if (res.success) {
          setDownloadCount(res.data.count);
          // Trust only the server's per-IP verdict. res.data.count is the document's
          // site-wide total, and comparing that against a per-IP limit locks the button
          // after one download on any document that already has history.
          if (res.data.limit_reached) {
            setLimitReached(true);
          }
          let downloadUrl = `${window.bplde_obj.rest_url}download/${postId}?de_nonce=${res.data.nonce}&behavior=${encodeURIComponent(behavior)}&filename=${encodeURIComponent(_de_download_filename)}`;
          // Only present for logged-in users; see the rest_nonce comment in PHP.
          if (window.bplde_obj.rest_nonce) {
            downloadUrl += `&_wpnonce=${encodeURIComponent(window.bplde_obj.rest_nonce)}`;
          }
          if (behavior === "newtab" && newTab) {
            newTab.location.href = downloadUrl;
          } else {
            window.location.href = downloadUrl;
          }
        } else if (res.data && res.data.limit_reached) {
          // A refusal, not a failure. The fallback below hands over the raw file, which
          // would undo the server's decision, so the limit case has to be handled first.
          setLimitReached(true);
          if (typeof res.data.count === "number") {
            setDownloadCount(res.data.count);
          }
          if (newTab) newTab.close();
        } else {
          if (behavior === "newtab" && newTab) {
            newTab.location.href = doc;
          } else {
            const link = document.createElement("a");
            link.href = doc;
            link.download = _de_download_filename || true;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }
        }
      })
      .catch(() => {
        if (behavior === "newtab" && newTab) {
          newTab.location.href = doc;
        } else {
          const link = document.createElement("a");
          link.href = doc;
          link.download = _de_download_filename || true;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      });
  };

  const handleDownloadClick = (e) => {
    e.preventDefault();
    let newTab = null;
    if (_de_download_behavior === "newtab") {
      newTab = window.open("about:blank", "_blank");
    }
    trackDownload(_de_download_behavior, newTab);
  };


  const isRestricted = isDownloadRestricted();
  const toolbarPosition = _de_download_position || "toolbar";

  const renderPreviewContent = () => {
    const isImage = ["jpg", "jpeg", "png", "gif", "webp"].includes(ext);
    const isVideo = ["mp4", "webm", "ogg"].includes(ext);

    // Google Docs Viewer downtime fallback: the gview iframe timed out / errored.
    if (gviewFailed && gviewFallback) {
      if (ext === "pdf" && !isDropbox) {
        // Best UX for PDFs: retry the same file with the bundled pdf.js renderer.
        return (
          <PDFJSViewer
            attributes={attributes}
            source={pdfjsUrl}
            className=""
            isBackend={false}
            onGViewError={() => {}}
          />
        );
      }
      // Non-PDF: no alternate renderer, so show a graceful message + direct download.
      return (
        <div className="ppv-preview-unavailable" style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px", padding: "20px", textAlign: "center", boxSizing: "border-box" }}>
          <p style={{ margin: 0 }}>{__("Preview temporarily unavailable.", "document-emberdder")}</p>
          <a
            className="ppv_download_bttn"
            href={doc}
            download={_de_download_filename || true}
            style={{ display: "inline-block", padding: "8px 16px", borderRadius: "4px", border: "1px solid #cececf", color: "inherit", textDecoration: "none", cursor: "pointer" }}
          >
            {downloadButtonText || __("Download", "document-emberdder")}
          </a>
        </div>
      );
    }

    // Box renders every type in its own previewer, whichever engine is selected: the shared link is
    // a Box page, not the file, so pdf.js and dFlip have nothing to load.
    if (isBox) {
      return (
        <IframePreview src={frameUrl} title={filename} className="bplDl-preview-iframe" />
      );
    }

    // A Dropbox folder, or a link that is not to one file: nothing to preview.
    if (isDropbox && !dropboxFile) {
      return (
        <div className="ppv-preview-unavailable" style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", textAlign: "center", boxSizing: "border-box" }}>
          <a href={doc} target="_blank" rel="noopener noreferrer">
            {__("Open in Dropbox", "document-emberdder")}
          </a>
        </div>
      );
    }

    if (isGoogleUrl || googleDrive) {
      return (
        <IframePreview
          src={frameUrl}
          title={filename}
          onError={gviewFallback ? handleGViewError : undefined}
        />
      );
    }

    // Standard Library file types
    if (isImage) {
      return (
        <img
          src={fileUrl}
          alt={filename}
          className="bplDl-preview-image"
          style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
        />
      );
    }

    if (isVideo) {
      return (
        <video
          src={fileUrl}
          controls
          className="bplDl-preview-video"
          style={{ width: "100%", height: "100%", display: "block" }}
        />
      );
    }

    if (ext === "pdf") {
      if (viewer === "flipbook" || viewer === "slider") {
        return (
          <FlipbookViewer
            attributes={attributes}
            source={fileUrl}
            viewerType={viewer}
          />
        );
      }
      if (viewer === "custom" && !isDropbox) {
        return (
          <PDFJSViewer
            attributes={attributes}
            source={frameUrl}
            className=""
            isBackend={false}
            onGViewError={() => {
              // no-op
            }}
          />
        );
      } else {
        return (
          <IframePreview
            src={frameUrl}
            title={filename}
            className="bplDl-preview-iframe"
            onError={gviewFallback ? handleGViewError : undefined}
          />
        );
      }
    }

    if (["ppt", "pptx", "xls", "xlsx", "doc", "docx", "odt", "ods", "odp", "txt", "rtf", "csv", "pages", "xps", "ai", "psd", "eps", "dxf", "ttf", "zip", "rar"].includes(ext)) {
      return (
        <IframePreview
          src={frameUrl}
          title={filename}
          className="bplDl-preview-iframe"
          onError={gviewFallback ? handleGViewError : undefined}
        />
      );
    }

    return (
      <div style={{ width: "100%", height: "100%", position: "relative" }}>
        <p style={{ paddingLeft: "10px" }}>Preview not available for this file type.</p>
      </div>
    );
  };

  return (
    <>
      <Style attributes={attributes} id={id} uniqueId={id} />

      <div
        id={`ppv_frame_wrapper${id}`}
        className={`ppv_container ${id}`}
      >
        {doc === "" ? (
          <div className="bplde-empty-state" role="status">
            <span className="bplde-empty-state-icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M13.5 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5L13.5 3Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <path d="M13.5 3v4a1.5 1.5 0 0 0 1.5 1.5h4" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                <path d="M12 11.5v5M9.5 14h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </span>

            <h3 className="bplde-empty-state-title">
              {isAuthoring
                ? __("No document added yet", "document-emberdder")
                : __("Document unavailable", "document-emberdder")}
            </h3>

            <p className="bplde-empty-state-text">
              {isAuthoring
                ? __(
                    "Upload a file from your Media Library or paste a document link in the settings, and it will appear here.",
                    "document-emberdder"
                  )
                : __("No document has been added to this embed yet.", "document-emberdder")}
            </p>

            {/* Only in the metabox preview, where this path is the accurate one. The block
                editor's settings live in the sidebar instead, so the generic line above is
                all it gets. */}
            {isMetaboxPreview && (
              <span className="bplde-empty-state-path">
                {__("Document Configuration → General → Document File", "document-emberdder")}
              </span>
            )}
          </div>
        ) : (
          <>
            {toolbarPosition === "toolbar" && (
              <DocToolbar
                filename={filename}
                showName={showName}
                download={download}
                position="toolbar"
                limitReached={limitReached}
                isRestricted={isRestricted}
                downloadAccessMessage={_de_download_access_message}
                downloadButtonText={downloadButtonText}
                downloadShowCount={_de_download_show_count}
                downloadCount={downloadCount}
                handleDownloadClick={handleDownloadClick}
                doc={doc}
                downloadFilename={_de_download_filename}
                behavior={_de_download_behavior}
              />
            )}

            {isDropbox ? (
              <div className="dropbox-preview" style={{ width: "100%", flex: 1, minHeight: 0, position: "relative" }}>
                {renderPreviewContent()}
              </div>
            ) : isGoogleUrl ? (
              <div className="drive-preview" style={{ width: "100%", flex: 1, minHeight: 0, position: "relative" }}>
                {renderPreviewContent()}
              </div>
            ) : (
              <div className="document-preview" style={{ flex: 1, minHeight: 0, width: "100%", position: "relative" }}>
                {renderPreviewContent()}
              </div>
            )}

            {toolbarPosition === "below" && (
              <DocToolbar
                filename={filename}
                showName={showName}
                download={download}
                position="below"
                limitReached={limitReached}
                isRestricted={isRestricted}
                downloadAccessMessage={_de_download_access_message}
                downloadButtonText={downloadButtonText}
                downloadShowCount={_de_download_show_count}
                downloadCount={downloadCount}
                handleDownloadClick={handleDownloadClick}
                doc={doc}
                downloadFilename={_de_download_filename}
                behavior={_de_download_behavior}
              />
            )}
          </>
        )}
      </div>
    </>
  );
};

export default Viewer;
