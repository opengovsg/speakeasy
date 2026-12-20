import { CHANGE_TYPE_LABELS } from "../../lib/changeTypes";
import type { ChangeType } from "../../lib/changeTypes";
import { getEducationLevel } from "../../utils/textAnalysis";
import type { ReadabilityMetrics } from "../../utils/textAnalysis";
import { changeListBulletClassName, changeListTextClassName } from "./changeListItemClasses";

interface ImprovedResultsChangesProps {
  metrics: ReadabilityMetrics | null;
  changesMade: ChangeType[];
}

export const ImprovedResultsChanges = ({ metrics, changesMade }: ImprovedResultsChangesProps) => (
  <section aria-labelledby="results-changes-made" className="mb-6 sm:mb-8">
    <h3
      id="results-changes-made"
      className="mb-2 text-[15px] font-semibold text-ink-body-soft sm:mb-3 sm:text-[16px]"
    >
      Changes made
    </h3>
    {changesMade.length === 0 ? (
      <p className="text-[14px] text-ink-placeholder">No changes detected</p>
    ) : (
      <>
        {metrics === null ? null : (
          <p className="mb-4 text-[14px] wrap-break-word text-ink-secondary">
            Your original text was at a {getEducationLevel(metrics.gradeLevel).level} level.
          </p>
        )}
        <ul className="space-y-3">
          {changesMade.map((change) => (
            <li key={`modal-${change}`} className="flex min-w-0 items-baseline gap-2">
              <span className={changeListBulletClassName}>•</span>
              <span className={changeListTextClassName}>{CHANGE_TYPE_LABELS[change]}</span>
            </li>
          ))}
        </ul>
      </>
    )}
  </section>
);
