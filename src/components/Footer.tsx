import { cn } from "../lib/cn";

const linkClassName =
  "text-[12px] lg:text-[14px] text-[#606060] hover:text-[#2c492e] transition-colors";

type FooterLinkProps = {
  href: string;
  children: React.ReactNode;
  className?: string;
};

const FooterLink = ({ href, children, className }: FooterLinkProps) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={cn(linkClassName, className)}>
    {children}
  </a>
);

export const Footer = () => (
  <footer className="mt-2 mb-2 lg:mb-4 max-w-[1400px] mx-auto flex items-center justify-center gap-4 lg:gap-6">
    <FooterLink href="https://margin-quirky-30157027.figma.site/privacy-policy">
      Privacy Statement
    </FooterLink>
    <FooterLink href="https://margin-quirky-30157027.figma.site/terms-of-use">
      Terms of Use
    </FooterLink>
    <FooterLink href="https://go.gov.sg/speakeasy-interest-form">Contact us</FooterLink>
  </footer>
);
