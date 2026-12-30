import { InspectorControls } from "@wordpress/block-editor";
import { Panel } from "@wordpress/components";
import DocumentSource from "./DocumentSource";
import ViewerFeatures from "./ViewerFeatures";
import Flipbook from "./Flipbook";
import Toolbar from "./Toolbar";
import DisplayDimension from "./DisplayDimension";
import SecurityRestriction from "./SecurityRestriction";
import AccessControl from "./AccessControl";
import Overlays from "./Overlays";
import DownloadManagement from "./DownloadManagement";
import Lightbox from "./Lightbox";
import Performance from "./Performance";
import Insights from "./Insights";
import { ProCard } from "./Premium";

const Settings = ({ attributes, setAttributes }) => {
  
  return (
    <>
      <InspectorControls> 
        <Panel>
          <DocumentSource attributes={attributes} setAttributes={setAttributes} />
          <Insights attributes={attributes} />
          <ViewerFeatures attributes={attributes} setAttributes={setAttributes} />
          <Flipbook attributes={attributes} setAttributes={setAttributes} />
          <Toolbar attributes={attributes} setAttributes={setAttributes} />
          <DisplayDimension attributes={attributes} setAttributes={setAttributes} />
          <SecurityRestriction attributes={attributes} setAttributes={setAttributes}/>
          <AccessControl attributes={attributes} setAttributes={setAttributes}/>
          <Overlays attributes={attributes} setAttributes={setAttributes}/>
          <Lightbox attributes={attributes} setAttributes={setAttributes}/>
          <DownloadManagement attributes={attributes} setAttributes={setAttributes}/>
          <Performance attributes={attributes} setAttributes={setAttributes}/>
        </Panel>
        <ProCard />

      </InspectorControls>
      
      
    </>
  );
};

export default Settings;
