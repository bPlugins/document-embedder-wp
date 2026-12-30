import { __ } from "@wordpress/i18n";
import Button from "../../../../../../../bpl-tools/Components/Button/Button";
import { externalIcon, trendIcon } from "../../../../../../../bpl-tools/utils/icons";
import "./style.scss";

const PremiumPanel = ({ title, description, pricingUrl, demoUrl = "", buttonLabel = __("Get Pro", "document-emberdder"), children }) => (
  <div className="bPlPremiumPanel">
    <div className="icon">{trendIcon}</div>

    {title && (
      <h3 className={demoUrl ? "hasDemo" : ""}>
        {demoUrl ? (
          <a href={demoUrl} target="_blank" rel="noopener noreferrer">
            {title}
            {externalIcon}
          </a>
        ) : (
          title
        )}
      </h3>
    )}

    {description && <p>{description}</p>}

    {children}

    <Button href={pricingUrl} variant="secondary" size="medium" target="_blank" rel="noopener noreferrer">
      {trendIcon} {buttonLabel}
    </Button>
  </div>
);

export default PremiumPanel;
