import "./Colors.scss";
import { ColorIcon } from "../../Utils/icons";
import Color from "../Color/Color";
import SectionTitle from "../../Components/Shared/Shared/SectionTitle";

const Colors = ({
  value = {},
  onChange = () => {},
  title = "Colors",
}) => {
  const handleChange = (key, val) => {
    onChange({ ...value, [key]: val });
  };

  return (
    <div className="bplvf-colors-field">
      <SectionTitle title={title} icon={<ColorIcon />} />

      <div
        className="bplvf-colors-group"
      >
        <div className="bplvf-bg-color">
          <Color
            label="Normal"
            value={value.normal ? value.normal : "#ffffff"}
            onChange={(val) => handleChange("normal", val)}
          />
        </div>
        <div className="bplvf-text-color">
          <Color
            label="Hover"
            value={value.hover ? value.hover : "#000000"}
            onChange={(val) => handleChange("hover", val)}
          />
        </div>
      </div>
    </div>
  );
};

export default Colors;
