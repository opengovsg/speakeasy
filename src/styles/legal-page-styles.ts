/** Shared Tailwind styles for legal pages (Privacy Policy, Terms of Use). */
export const legalPageStyles = {
  container:
    "h-full min-h-0 overflow-y-auto max-w-[800px] mx-auto px-4 py-6 lg:py-10 text-gray-800",
  backLink: "inline-flex items-center text-[#2c492e] hover:underline font-medium mb-2",
  article: "mt-4 space-y-4",
  h1: "text-2xl lg:text-3xl font-bold text-gray-900 mt-8 mb-4 first:mt-0",
  h2: "text-xl font-semibold text-gray-900 mt-8 mb-3 pb-1 border-b border-gray-200",
  h3: "text-lg font-medium text-gray-900 mt-6 mb-2",
  p: "text-gray-700 leading-relaxed",
  ul: "list-disc pl-6 my-4 space-y-2 text-gray-700 leading-relaxed",
  li: "pl-1",
  strong: "font-semibold text-gray-900",
  link: "text-[#2c492e] hover:underline",
} as const;
