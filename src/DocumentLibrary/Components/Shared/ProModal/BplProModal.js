import React from "react";
import "./BplProModal.scss";
import bPlugins from "../../../../../assets/bPlugins.png";
import { PluginIcon } from "../../../Utils/icons";

// `message` and `highlight` say which Pro feature the user clicked.
const BplProModal = ({ isProModalOpen, onClose, message, highlight }) => {
  if (!isProModalOpen) return null;

  return (
    <div className="bpl-modal-overlay" onClick={onClose}>
      <div className="bpl-modal-content" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="bpl-modal-close" onClick={onClose}>
          ×
        </button>

        <div className="bpl-modal-icon-container">
          <div className="bpl-modal-icons">
            <div className="bpl-company-logo">
              <img src={bPlugins} alt="" />
            </div>
            <div className="bpl-plugin-logo">
              <PluginIcon />
            </div>
          </div>
          <div className="bpl-premium-icon">🔒</div>
        </div>

        <div className="bpl-content-area">
          <h2>Premium Feature</h2>
          <p>
            {message}
          </p>

          <div className="bpl-highlight-box">
            <div className="bpl-highlight-icon">✅</div>
            <div className="bpl-highlight-text">
              <strong>{highlight?.title}</strong>
              <span>{highlight?.text}</span>
            </div>
          </div>

          <div className="bpl-benefits">
            <div className="bpl-benefit">
              <span className="bpl-check">✓</span>
              <span>Browse your Google Drive, Dropbox and Box accounts</span>
            </div>
            <div className="bpl-benefit">
              <span className="bpl-check">✓</span>
              <span>Insights history, daily chart and CSV export</span>
            </div>
            <div className="bpl-benefit">
              <span className="bpl-check">✓</span>
              <span>Email gate for document downloads</span>
            </div>
            <div className="bpl-benefit">
              <span className="bpl-check">✓</span>
              <span>Priority customer support 24Hours</span>
            </div>
          </div>

          <button type="button" className="bpl-upgrade-btn">
            <a
              href={`${window.bpldeSettings.adminUrl}edit.php?post_type=ppt_viewer&page=bplde-dashboard#/pricing`}
              target="_blank"
              rel="noreferrer"
            >
              Upgrade to Pro
            </a>
          </button>
        </div>
      </div>
    </div>
  );
};

export default BplProModal;
