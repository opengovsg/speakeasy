interface ReadOnlyViewerProps {
  content: string;
}

export function ReadOnlyViewer({ content }: ReadOnlyViewerProps) {
  return (
    <div className="border border-[#ddd] rounded-lg bg-white overflow-hidden flex flex-col h-full">
      {/* Header bar to match the editor style */}
      <div className="sticky top-0 z-10 p-2 bg-[#e8e8e8] border-b border-[#dfdfdf] flex-shrink-0">
        <span className="px-2 py-1 text-[#606060] text-sm">Original (Read-only)</span>
      </div>

      <div
        className="p-6 overflow-y-auto prose prose-slate max-w-none bg-[#f9f9f9] flex-1 min-h-0"
        style={{ fontFamily: "Inter, sans-serif" }}
        dangerouslySetInnerHTML={{ __html: content }}
      />

      <style>{`
        .prose h1 {
          font-size: 1.875rem;
          font-weight: 700;
          margin-top: 1.5rem;
          margin-bottom: 1rem;
          line-height: 1.2;
        }
        
        .prose h1:first-child {
          margin-top: 0;
        }
        
        .prose h2 {
          font-size: 1.5rem;
          font-weight: 600;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
          line-height: 1.3;
        }
        
        .prose h2:first-child {
          margin-top: 0;
        }
        
        .prose h3 {
          font-size: 1.25rem;
          font-weight: 600;
          margin-top: 1.25rem;
          margin-bottom: 0.5rem;
          line-height: 1.4;
        }
        
        .prose h3:first-child {
          margin-top: 0;
        }
        
        .prose p {
          margin-bottom: 1rem;
          line-height: 1.7;
        }
        
        .prose ul,
        .prose ol {
          margin-bottom: 1rem;
          padding-left: 1.5rem;
        }
        
        .prose ul {
          list-style-type: disc;
        }
        
        .prose ol {
          list-style-type: decimal;
        }
        
        .prose li {
          margin-bottom: 0.5rem;
          line-height: 1.6;
          display: list-item;
        }
        
        .prose strong {
          font-weight: 600;
        }
        
        .prose em {
          font-style: italic;
        }
      `}</style>
    </div>
  );
}
