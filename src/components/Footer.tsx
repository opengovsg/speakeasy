import { Link } from "react-router-dom";
import { cn } from "../lib/cn";

const linkClassName =
  "text-[12px] lg:text-[14px] text-[#606060] hover:text-[#2c492e] transition-colors";

type FooterLinkProps = {
  to: string;
  children: React.ReactNode;
  className?: string;
  external?: boolean;
};

const FooterLink = ({ to, children, className, external }: FooterLinkProps) =>
  external ? (
    <a
      href={to}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(linkClassName, className)}
    >
      {children}
    </a>
  ) : (
    <Link to={to} className={cn(linkClassName, className)}>
      {children}
    </Link>
  );

export const Footer = () => (
    <footer className="mt-2 mb-2 lg:mb-4 max-w-[1400px] mx-auto flex items-center justify-center gap-4 lg:gap-6">
      <FooterLink to="/privacy-policy">Privacy Statement</FooterLink>
      <FooterLink to="/terms-of-use">Terms of Use</FooterLink>
      <FooterLink to="https://go.gov.sg/speakeasy-interest-form" external>
        Contact us
      </FooterLink>
    </footer>
);
