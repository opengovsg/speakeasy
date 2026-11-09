import { Link, useSearchParams } from "react-router-dom";

import { coerceOptionalIsoAlpha2 } from "../lib/isoAlpha2";
import { legalPageStyles } from "../styles/legal-page-styles";

export const GeoAccessHelp = () => {
  const [params] = useSearchParams();
  const country = coerceOptionalIsoAlpha2(params.get("country"));

  return (
    <div className={legalPageStyles.container}>
      <Link to="/" className={legalPageStyles.backLink}>
        ← Back to SpeakEasy
      </Link>
      <article className={legalPageStyles.article}>
        <h1 className={legalPageStyles.h1}>Access from Singapore</h1>
        <p className={legalPageStyles.p}>
          This prototype only accepts requests that appear to come from Singapore. If you tried to
          improve text and saw an error, your network connection was classified as outside
          Singapore.
        </p>
        {country === undefined ? null : (
          <p className={legalPageStyles.p}>
            <span className={legalPageStyles.strong}>Detected region code:</span>{" "}
            <span className="font-mono tabular-nums">{country}</span> (from your connection, not
            necessarily where you are standing).
          </p>
        )}
        <h2 className={legalPageStyles.h2}>If you are in Singapore</h2>
        <p className={legalPageStyles.p}>
          This is usually your network, not your physical location. Common causes:
        </p>
        <ul className={legalPageStyles.ul}>
          <li className={legalPageStyles.li}>
            <span className={legalPageStyles.strong}>VPN</span> or similar software sending your
            traffic through another country
          </li>
          <li className={legalPageStyles.li}>
            <span className={legalPageStyles.strong}>Office, school, or public Wi‑Fi</span> that
            connects to the internet outside Singapore
          </li>
        </ul>
        <p className={legalPageStyles.p}>
          Try turning the VPN off or switching to local mobile data, then run{" "}
          <strong className={legalPageStyles.strong}>Improve text</strong> again. Location checks
          use the country tied to your connection and can occasionally look wrong even on a normal
          network.
        </p>
      </article>
    </div>
  );
};
