import { Link } from "react-router-dom";

import { legalPageStyles } from "../styles/legal-page-styles";
import { TermsOfUseSection1 } from "./terms-of-use-section-1";
import { TermsOfUseSection2 } from "./terms-of-use-section-2";
import { TermsOfUseSection3 } from "./terms-of-use-section-3";

export const TermsOfUse = () => (
  <div className={legalPageStyles.container}>
    <Link to="/" className={legalPageStyles.backLink}>
      ← Back to SpeakEasy
    </Link>
    <article className={legalPageStyles.article}>
      <TermsOfUseSection1 />
      <TermsOfUseSection2 />
      <TermsOfUseSection3 />
    </article>
  </div>
);
