import { Link } from "react-router-dom";

import { cn } from "../lib/cn";

const linkClassName =
  "text-[12px] font-normal text-[#1A201B] text-center transition-colors hover:text-[#2c492e]";

type FooterLinkProps = {
  to: string;
  children: React.ReactNode;
  className?: string;
  external?: boolean;
};

const FooterLink = ({ to, children, className, external }: FooterLinkProps) =>
  external ? (
    <a href={to} target="_blank" rel="noopener noreferrer" className={cn(linkClassName, className)}>
      {children}
    </a>
  ) : (
    <Link to={to} className={cn(linkClassName, className)}>
      {children}
    </Link>
  );

export const Footer = () => (
  <footer
    className="mx-auto flex max-w-[1400px] items-center justify-center gap-5 lg:mt-2 lg:mb-2"
    style={{ fontFamily: "DM Sans" }}
  >
    <FooterLink to="/privacy-policy">Privacy Statement</FooterLink>
    <FooterLink to="/terms-of-use">Terms of Use</FooterLink>
    <FooterLink to="https://go.gov.sg/speakeasy-interest-form" external>
      Contact us
    </FooterLink>
  </footer>
);
