import "@opengovsg/confetti/confetti.css";
import { PopoverConfetti, useVisibleAfterDelay } from "@opengovsg/confetti";

/** Survey confetti popover; lazy-loaded so confetti only loads when this component mounts. */
export const Confetti = () => {
  const { isVisible } = useVisibleAfterDelay({ delay: 7 * 1000 });

  return (
    <div style={{ position: "fixed", bottom: "1rem", right: "1rem" }}>
      <PopoverConfetti
        surveyId="zol13qa4flssa9yh2n7lfi38"
        publishableKey="cfti_pk_0997d2597f71f89b3f90e1e70aa4dcb6"
        isSurveyVisible={isVisible}
      />
    </div>
  );
};
