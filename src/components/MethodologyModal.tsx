import { AnimatedModal } from "./AnimatedModal";

interface MethodologyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MethodologyModal = ({ isOpen, onClose }: MethodologyModalProps) => {
  return (
    <AnimatedModal
      isOpen={isOpen}
      onClose={onClose}
      title="Understanding Readability Scores"
      titleId="methodology-modal-title"
      modalKey="methodology-modal"
      panelClassName="max-w-2xl min-h-0 max-h-[90vh] sm:max-h-[80vh] font-dm-sans"
      contentClassName="p-4 sm:p-6 space-y-4 sm:space-y-6 rounded-b-none"
    >
      {/* Flesch Reading Ease */}
      <div>
        <h3 className="mb-2 text-[15px] font-semibold text-[#333333] sm:mb-3 sm:text-[16px]">
          Reading Ease Score
        </h3>
        <p className="mb-3 text-[13px] text-[#666666] sm:mb-4 sm:text-[14px]">
          This score rates text on a 0-100 scale. Higher scores indicate easier readability.
        </p>

        <div className="mb-3 rounded-lg bg-[#f4f5f4] p-3 sm:mb-4 sm:p-4">
          <h4 className="mb-1.5 text-[13px] font-semibold text-[#333333] sm:mb-2 sm:text-[14px]">
            Formula:
          </h4>
          <div className="mb-1.5 rounded border border-[#e5e5e5] bg-white p-2 font-mono text-[11px] break-all sm:mb-2 sm:p-3 sm:text-[13px]">
            206.835 - 1.015 × (words/sentences) - 84.6 × (syllables/words)
          </div>
          <p className="text-[13px] text-[#666666] sm:text-[14px]">
            Shorter sentences and words with fewer syllables result in higher scores (easier to
            read).
          </p>
        </div>

        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex items-center gap-2 rounded border border-green-200 bg-green-50 p-2 sm:gap-3 sm:p-3">
            <div className="shrink-0 text-[13px] font-medium text-green-700 sm:text-[14px]">
              90-100
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-green-900 sm:text-[14px]">Very Easy</div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded border border-green-200 bg-green-50 p-2 sm:gap-3 sm:p-3">
            <div className="shrink-0 text-[13px] font-medium text-green-600 sm:text-[14px]">
              80-90
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-green-900 sm:text-[14px]">Easy</div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded border border-lime-200 bg-lime-50 p-2 sm:gap-3 sm:p-3">
            <div className="shrink-0 text-[13px] font-medium text-lime-700 sm:text-[14px]">
              70-80
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-lime-900 sm:text-[14px]">A little Easy</div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded border border-yellow-200 bg-yellow-50 p-2 sm:gap-3 sm:p-3">
            <div className="shrink-0 text-[13px] font-medium text-yellow-700 sm:text-[14px]">
              60-70
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-yellow-900 sm:text-[14px]">Standard</div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded border border-orange-200 bg-orange-50 p-2 sm:gap-3 sm:p-3">
            <div className="shrink-0 text-[13px] font-medium text-orange-600 sm:text-[14px]">
              50-60
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-orange-900 sm:text-[14px]">A little Difficult</div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded border border-red-200 bg-red-50 p-2 sm:gap-3 sm:p-3">
            <div className="shrink-0 text-[13px] font-medium text-red-600 sm:text-[14px]">
              30-50
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-red-900 sm:text-[14px]">Difficult</div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded border border-red-300 bg-red-50 p-2 sm:gap-3 sm:p-3">
            <div className="shrink-0 text-[13px] font-medium text-red-700 sm:text-[14px]">0-30</div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-red-900 sm:text-[14px]">Very Difficult</div>
            </div>
          </div>
        </div>
      </div>

      {/* Grade Level */}
      <div>
        <h3 className="mb-2 text-[15px] font-semibold text-[#333333] sm:mb-3 sm:text-[16px]">
          Education Level Score
        </h3>
        <p className="mb-3 text-[13px] text-[#666666] sm:mb-4 sm:text-[14px]">
          This score translates readability into Singapore's education system. It tells you what
          education level someone needs to understand your text. For example, a score of 8.0 means a
          Secondary 2 student can understand it.
        </p>

        <div className="mb-3 rounded-lg bg-[#f4f5f4] p-3 sm:mb-4 sm:p-4">
          <h4 className="mb-1.5 text-[13px] font-semibold text-[#333333] sm:mb-2 sm:text-[14px]">
            Formula (Flesch-Kincaid Grade Level):
          </h4>
          <div className="mb-1.5 rounded border border-[#e5e5e5] bg-white p-2 font-mono text-[11px] break-all sm:mb-2 sm:p-3 sm:text-[13px]">
            0.39 × (words/sentences) + 11.8 × (syllables/words) - 15.59
          </div>
          <p className="text-[13px] text-[#666666] sm:text-[14px]">
            This formula calculates the approximate years of education needed to understand the
            text. The result corresponds to education levels in Singapore's system.
          </p>
        </div>

        {/* Grade Level Mapping Table */}
        <div className="overflow-x-auto rounded border border-[#e5e5e5]">
          <table className="w-full min-w-[240px] text-[12px] sm:text-[14px]">
            <thead>
              <tr className="bg-[#f4f5f4]">
                <th className="px-2 py-1.5 text-left font-semibold text-[#333333] sm:px-3 sm:py-2">
                  US Grade Level
                </th>
                <th className="px-2 py-1.5 text-left font-semibold text-[#333333] sm:px-3 sm:py-2">
                  Singapore Education
                </th>
              </tr>
            </thead>
            <tbody className="bg-white">
              <tr className="border-t border-[#e5e5e5]">
                <td className="px-2 py-1.5 text-[#666666] sm:px-3 sm:py-2">Below 1</td>
                <td className="px-2 py-1.5 text-[#333333] sm:px-3 sm:py-2">Preschool</td>
              </tr>
              <tr className="border-t border-[#e5e5e5]">
                <td className="px-2 py-1.5 text-[#666666] sm:px-3 sm:py-2">1-3</td>
                <td className="px-2 py-1.5 text-[#333333] sm:px-3 sm:py-2">Primary 1-3</td>
              </tr>
              <tr className="border-t border-[#e5e5e5]">
                <td className="px-2 py-1.5 text-[#666666] sm:px-3 sm:py-2">4-6</td>
                <td className="px-2 py-1.5 text-[#333333] sm:px-3 sm:py-2">Primary 4-6</td>
              </tr>
              <tr className="border-t border-[#e5e5e5]">
                <td className="px-2 py-1.5 text-[#666666] sm:px-3 sm:py-2">7-8</td>
                <td className="px-2 py-1.5 text-[#333333] sm:px-3 sm:py-2">Secondary 1-2</td>
              </tr>
              <tr className="border-t border-[#e5e5e5]">
                <td className="px-2 py-1.5 text-[#666666] sm:px-3 sm:py-2">9-10</td>
                <td className="px-2 py-1.5 text-[#333333] sm:px-3 sm:py-2">Secondary 3-4</td>
              </tr>
              <tr className="border-t border-[#e5e5e5]">
                <td className="px-2 py-1.5 text-[#666666] sm:px-3 sm:py-2">11-12</td>
                <td className="px-2 py-1.5 text-[#333333] sm:px-3 sm:py-2">Pre-University/JC</td>
              </tr>
              <tr className="border-t border-[#e5e5e5]">
                <td className="px-2 py-1.5 text-[#666666] sm:px-3 sm:py-2">13+</td>
                <td className="px-2 py-1.5 text-[#333333] sm:px-3 sm:py-2">University</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Best Practices */}
      <div>
        <h3 className="mb-2 text-[15px] font-semibold text-[#333333] sm:mb-3 sm:text-[16px]">
          Best Practices
        </h3>
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 sm:p-4">
          <ul className="list-inside list-disc space-y-1.5 text-[13px] text-[#333333] sm:space-y-2 sm:text-[14px]">
            <li>Aim for 60-70 for general audiences (Secondary 3-4 level)</li>
            <li>Government and public documents should target 60+ scores</li>
            <li>Technical writing may naturally score lower — that's okay for expert audiences</li>
            <li>Focus on clarity, not dumbing down — preserve nuance while simplifying</li>
          </ul>
        </div>
      </div>
    </AnimatedModal>
  );
};
