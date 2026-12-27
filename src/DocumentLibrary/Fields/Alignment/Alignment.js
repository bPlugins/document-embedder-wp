import "./Alignment.scss";
import { AlignmentIcon } from "../../Utils/icons";
import SectionTitle from "../../Components/Shared/Shared/SectionTitle";

const Alignment = ({
  value = "left",
  onChange,
  title = "Alignment",
  positions = [],
}) => {
  const handleClick = (posValue, e) => {
    e.stopPropagation();
    onChange?.(posValue);
  };

  return (
    <div className="positioning-field">
      <SectionTitle
        title={title}
        icon={<AlignmentIcon />}
      />

      <div
        className="positioning-wrapper"
      >
        <div className="position-options">
          {positions.map((pos) => (
            <button
              type="button"
              key={pos.value}
              onClick={(e) => handleClick(pos.value, e)}
              className={`position-option ${
                value === pos.value ? "active" : ""
              }`}
            >
              {pos.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Alignment;
