import { __ } from "@wordpress/i18n";
import { Badge } from "../../../../../../../bpl-tools/Components";
import { trendIcon } from "../../../../../../../bpl-tools/utils/icons";

const PremiumBadge = ({ label = __("Pro", "document-emberdder"), className = "" }) => (
  <Badge className={className} label={label} icon={trendIcon} size="medium" color="#fff" background="#FF7A00" borderColor="#FF7A00" />
);

export default PremiumBadge;
