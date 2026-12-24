import { Link } from "react-router";

import { cn } from "../lib/cn";

const linkClassName =
  "text-[12px] font-normal text-ink text-center transition-colors hover:text-brand";

interface FooterLinkProps {
  to: string;
  children: React.ReactNode;
  className?: string;
  external?: boolean;
}

const FooterLink = ({ to, children, className, external }: FooterLinkProps) =>
  external === true ? (
    <a href={to} target="_blank" rel="noopener noreferrer" className={cn(linkClassName, className)}>
      {children}
    </a>
  ) : (
    <Link to={to} className={cn(linkClassName, className)}>
      {children}
    </Link>
  );

export const Footer = () => (
  <footer className="mx-auto grid max-w-[1400px] grid-cols-2 justify-items-center gap-x-5 gap-y-2 lg:my-2 lg:flex lg:items-center lg:justify-center">
    <FooterLink to="/privacy-policy">Privacy Statement</FooterLink>
    <FooterLink to="/terms-of-use">Terms of Use</FooterLink>
    <FooterLink to="https://go.gov.sg/speakeasy-interest-form" external>
      Contact us
    </FooterLink>
    <FooterLink to="https://github.com/opengovsg/speakeasy" external>
      GitHub
    </FooterLink>
  </footer>
);
