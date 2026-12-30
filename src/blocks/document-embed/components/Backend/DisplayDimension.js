import { PanelBody, __experimentalUnitControl as UnitControl } from "@wordpress/components";
import { __ } from "@wordpress/i18n";
import { useState } from "@wordpress/element";
import { useSelect } from "@wordpress/data";
import { Label, Device } from "../../../../../../bpl-tools/Components";

const DisplayDimension = ({ attributes, setAttributes }) => {
  // The Widgets screen does not load core/editor, so the device is kept here instead.
  const editorDevice = useSelect((select) => select("core/editor")?.getDeviceType?.()?.toLowerCase(), []);
  const [localDevice, setLocalDevice] = useState("desktop");
  const device = editorDevice || localDevice;
  const deviceProps = editorDevice ? {} : { device, setDevice: (next) => setLocalDevice(next.toLowerCase()) };

  const { displayDimensions, align } = attributes;
  const isAligned = align === "wide" || align === "full";
  const { width = {}, height = {} } = displayDimensions;

  const getDimensionValue = (dimObj, deviceType, fallback) => {
    if (typeof dimObj === "string") {
      return dimObj;
    }
    return dimObj?.[deviceType] || fallback;
  };

  const updateDimension = (type, deviceType, value) => {
    const currentVal = displayDimensions[type];
    const baseObj = typeof currentVal === "object" && currentVal !== null ? currentVal : { desktop: "", tablet: "", mobile: "" };
    setAttributes({
      displayDimensions: {
        ...displayDimensions,
        [type]: {
          ...baseObj,
          [deviceType]: value,
        },
      },
    });
  };

  return (
    <PanelBody
      className="bPlPanelBody"
      title={
        <div className="bplde-panel-title">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="#0f766e"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flexShrink: 0 }}
          >
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
          </svg>
          <span>{__("Display & Dimensions", "document-emberdder")}</span>
        </div>
      }
      initialOpen={false}
    >
      <UnitControl
        label={<Label className="bPlGap5">{__("Width", "document-emberdder")}  <Device {...deviceProps} /></Label>}
        labelPosition="top"
        className="bPlMT10"
        onChange={(value) => updateDimension("width", device, value)}
        value={getDimensionValue(width, device, "100%")}
        units={[
          { value: "px", label: "px", default: 1000 },
          { value: "%", label: "%", default: 100 },
          { value: "vw", label: "vw", default: 100 },
        ]}
        isResetValueOnUnitChange={true}
        disabled={isAligned}
        help={isAligned ? __("Width follows the block's Wide/Full alignment. Set alignment to None to use a custom width.", "document-emberdder") : device === 'tablet' ? __("Set the width of the viewer for tablet.", "document-emberdder") : device === 'mobile' ? __("Set the width of the viewer for mobile.", "document-emberdder") : __("Set the width of the viewer for desktop.", "document-emberdder")}
      />

      <UnitControl
        label={<Label className="bPlGap5">{__("Height", "document-emberdder")}  <Device {...deviceProps} /></Label>}
        labelPosition="top"
        className="bPlMT10"
        onChange={(value) => updateDimension("height", device, value)}
        value={getDimensionValue(height, device, device === 'tablet' ? '700px' : device === 'mobile' ? '400px' : '840px')}
        units={[
          { value: "px", label: "px", default: 840 },
          { value: "%", label: "%", default: 100 },
          { value: "vh", label: "vh", default: 100 },
        ]}
        isResetValueOnUnitChange={true}
        help={device === 'tablet' ? __("Set the height of the viewer for tablet.", "document-emberdder") : device === 'mobile' ? __("Set the height of the viewer for mobile.", "document-emberdder") : __("Set the height of the viewer for desktop.", "document-emberdder")}
      />
    </PanelBody>
  );
};

export default DisplayDimension;
