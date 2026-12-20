import { CHANGE_TYPE_LABELS } from "../../lib/changeTypes";
import type { ChangeType } from "../../lib/changeTypes";
import { getEducationLevel } from "../../utils/textAnalysis";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";
import { changeListBulletClassName, changeListTextClassName } from "./changeListItemClasses";

interface ImprovedChangesListProps {
  changesMade: ChangeType[];
  metrics: ReadabilityMetrics | null;
}

export const ImprovedChangesList = ({ changesMade, metrics }: ImprovedChangesListProps) => {
  if (changesMade.length === 0) {
    return (
      <div className="py-8 text-center">
        <p className="text-[14px] text-ink-placeholder">No changes detected</p>
      </div>
    );
  }

  return (
    <>
      {metrics ? (
        <p className="mb-4 text-[14px] wrap-break-word text-ink-secondary">
          Your original text was at a {getEducationLevel(metrics.gradeLevel).level} level.
        </p>
      ) : null}
      <ul className="space-y-3">
        {changesMade.map((change) => (
          <li key={`desktop-${change}`} className="flex min-w-0 items-baseline gap-2">
            <span className={changeListBulletClassName}>•</span>
            <span className={changeListTextClassName}>{CHANGE_TYPE_LABELS[change]}</span>
          </li>
        ))}
      </ul>
    </>
  );
};
