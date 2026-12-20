export const AnalyzedAcronymsCard = ({ detectedAcronyms }: { detectedAcronyms: string[] }) => (
  <div className="hidden shrink-0 rounded-md border border-border-ui bg-white p-5 lg:block">
    <div className="mb-2 flex flex-col gap-0.5 sm:mb-5 sm:gap-1">
      <h3 className="mb-0 text-[17px] font-semibold text-ink-body-soft sm:text-[20px]">Acronyms</h3>
      <p className="text-[12px] text-ink-secondary sm:text-[12px] lg:text-[14px]">
        Acronyms should be explained the first time they appear to ensure clarity for all readers.
      </p>
    </div>
    {detectedAcronyms.length === 0 ? (
      <div className="py-6 text-center lg:py-8">
        <p className="text-[12px] text-ink-placeholder sm:text-[14px]">No acronyms detected</p>
      </div>
    ) : (
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {detectedAcronyms.map((acronym) => (
          <div
            key={acronym}
            className="rounded bg-brand-subtle-fill px-2 py-1 text-[12px] text-brand sm:text-[14px]"
          >
            {acronym}
          </div>
        ))}
      </div>
    )}
  </div>
);
