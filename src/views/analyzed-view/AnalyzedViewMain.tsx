import { LoadingOverlay } from "../../components/LoadingOverlay";
import { AnalyzedViewDesktop } from "./AnalyzedViewDesktop";
import { AnalyzedViewMobile } from "./AnalyzedViewMobile";
import type { AnalyzedViewSectionProps } from "./analyzedViewSectionProps";

export type AnalyzedViewMainProps = AnalyzedViewSectionProps;

export const AnalyzedViewMain = (props: AnalyzedViewMainProps) => (
  <>
    <AnalyzedViewMobile {...props} />
    <AnalyzedViewDesktop {...props} />
    {props.isGenerating ? <LoadingOverlay /> : null}
  </>
);
