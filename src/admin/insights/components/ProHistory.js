import { __ } from "@wordpress/i18n";
import { Check } from "lucide-react";

const features = () => [
  __("Date ranges: 7, 30 or 90 days, or your own", "document-emberdder"),
  __("Daily chart of views, downloads and leads", "document-emberdder"),
  __("Top documents and top host pages", "document-emberdder"),
  __("CSV export", "document-emberdder"),
];

/** What Document Embedder Pro, a separate plugin, adds. This plugin keeps today's figures; see Settings > Insights. */
const ProHistory = ({ keepHistory, settingsUrl, pricingUrl }) => (
  <section className="bplde-ins-card bplde-ins-pro" aria-labelledby="bplde-ins-pro-title">
    <span className="bplde-ins-pro__badge">{__("Document Embedder Pro", "document-emberdder")}</span>
    <h2 id="bplde-ins-pro-title" className="bplde-ins-pro__title">
      {__("See how your documents perform over time", "document-emberdder")}
    </h2>
    <p className="bplde-ins-pro__body">
      {keepHistory
        ? __("Earlier days are being kept in your own database. Document Embedder Pro, a separate plugin, turns them into reports.", "document-emberdder")
        : __("This plugin keeps today's figures only. Document Embedder Pro, a separate plugin, adds history from the day you install it.", "document-emberdder")}
    </p>

    <ul className="bplde-ins-pro__list">
      {features().map((feature) => (
        <li key={feature}>
          <Check size={15} aria-hidden="true" />
          {feature}
        </li>
      ))}
    </ul>

    <div className="bplde-ins-pro__foot">
      <p className={`bplde-ins-pro__status${keepHistory ? " is-on" : ""}`}>
        <strong>{__("Keep earlier days", "document-emberdder")}</strong>
        <span>{keepHistory ? __("On: earlier days are kept", "document-emberdder") : __("Off: today only", "document-emberdder")}</span>
        <a href={settingsUrl}>{__("Change in settings", "document-emberdder")}</a>
      </p>
      <a className="bplde-ins-btn" href={pricingUrl}>
        {__("See what Pro adds", "document-emberdder")}
      </a>
    </div>
  </section>
);

export default ProHistory;
