import { __ } from "@wordpress/i18n";
import Button from "../../../../../../../bpl-tools/Components/Button/Button";
import "../../../../../../../bpl-tools/Components/AdvertiseCard/style.scss";
import { getPricingUrl } from "./pricingUrl";

/** The sidebar's last card: the shared AdvertiseCard's look, with this plugin's own wording. */
const ProCard = () => (
  <div className="bPlAdvertiseCard getPro">
    <h4>{__("Document Embedder Pro", "document-emberdder")}</h4>
    <p>{__("Document Embedder Pro adds viewer controls, view access rules, page overlays, a lightbox, more flipbook options and Insights history.", "document-emberdder")}</p>

    <Button variant="primary" href={getPricingUrl()} target="_blank" rel="noopener noreferrer">
      {__("See what Document Embedder Pro adds", "document-emberdder")}
    </Button>
  </div>
);

export default ProCard;
