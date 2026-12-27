import SectionTitle from "../../Components/Shared/Shared/SectionTitle";
import SegmentTabs from "../SegmentTabs/SegmentTabs";
import { Settings } from "../../Utils/icons";
import "./Choice.scss";

/**
 * A titled segmented control for picking one of a few options, built from the
 * same SegmentTabs the settings tabs use.
 */
const Choice = ({ title, help, options = [], value, onChange, icon = null }) => (
  <div className="bpldl-choice">
    <SectionTitle title={title} icon={icon || <Settings />} />
    {/* Control and help in one box, so the editor's "label | control" row keeps two columns. */}
    <div className="bpldl-choice__control">
      <SegmentTabs
        className="bpldl-choice__tabs"
        tabs={options.map((o) => ({ id: o.value, label: o.label }))}
        activeTab={value}
        onChange={(next) => onChange(next)}
      />
      {help && <p className="bpldl-choice__help">{help}</p>}
    </div>
  </div>
);

export default Choice;
