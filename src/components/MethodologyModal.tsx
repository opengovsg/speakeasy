import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

const METHODOLOGY_TRANSITION = {
  type: "tween" as const,
  duration: 0.18,
  ease: [0.25, 0.1, 0.25, 1] as const,
};

interface MethodologyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MethodologyModal = ({ isOpen, onClose }: MethodologyModalProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="methodology-modal"
          className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={METHODOLOGY_TRANSITION}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="methodology-modal-title"
        >
          <motion.div
            className="bg-white rounded-t-xl sm:rounded-lg max-w-2xl w-full max-h-[90vh] sm:max-h-[80vh] overflow-hidden font-dm-sans flex flex-col shadow-[0px_0px_8px_2px_rgba(0,0,0,0.15)]"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={METHODOLOGY_TRANSITION}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-[#e5e5e5] px-4 py-3 sm:p-6 flex items-center justify-between gap-2 shrink-0">
              <h2
                id="methodology-modal-title"
                className="text-[#333333] text-[18px] sm:text-[20px] font-semibold min-w-0 flex-1"
              >
                Understanding Readability Scores
              </h2>
              <button
                onClick={onClose}
                className="text-[#999999] hover:text-[#333333] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center -m-2 sm:m-0 touch-manipulation"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 sm:space-y-6 overflow-y-auto flex-1 min-h-0 overscroll-contain rounded-b-none">
              {/* Flesch Reading Ease */}
              <div>
                <h3 className="text-[#333333] text-[15px] sm:text-[16px] font-semibold mb-2 sm:mb-3">
                  Reading Ease Score
                </h3>
                <p className="text-[#666666] text-[13px] sm:text-[14px] mb-3 sm:mb-4">
                  This score rates text on a 0-100 scale. Higher scores indicate easier readability.
                </p>

                <div className="bg-[#f4f5f4] p-3 sm:p-4 rounded-lg mb-3 sm:mb-4">
                  <h4 className="text-[#333333] text-[13px] sm:text-[14px] font-semibold mb-1.5 sm:mb-2">
                    Formula:
                  </h4>
                  <div className="font-mono bg-white p-2 sm:p-3 rounded border border-[#e5e5e5] mb-1.5 sm:mb-2 text-[11px] sm:text-[13px] break-all">
                    206.835 - 1.015 × (words/sentences) - 84.6 × (syllables/words)
                  </div>
                  <p className="text-[#666666] text-[13px] sm:text-[14px]">
                    Shorter sentences and words with fewer syllables result in higher scores (easier
                    to read).
                  </p>
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-green-50 border border-green-200 rounded">
                    <div className="text-green-700 text-[13px] sm:text-[14px] font-medium shrink-0">
                      90-100
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-green-900 text-[13px] sm:text-[14px]">Very Easy</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-green-50 border border-green-200 rounded">
                    <div className="text-green-600 text-[13px] sm:text-[14px] font-medium shrink-0">
                      80-90
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-green-900 text-[13px] sm:text-[14px]">Easy</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-lime-50 border border-lime-200 rounded">
                    <div className="text-lime-700 text-[13px] sm:text-[14px] font-medium shrink-0">
                      70-80
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-lime-900 text-[13px] sm:text-[14px]">A little Easy</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-yellow-50 border border-yellow-200 rounded">
                    <div className="text-yellow-700 text-[13px] sm:text-[14px] font-medium shrink-0">
                      60-70
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-yellow-900 text-[13px] sm:text-[14px]">Standard</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-orange-50 border border-orange-200 rounded">
                    <div className="text-orange-600 text-[13px] sm:text-[14px] font-medium shrink-0">
                      50-60
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-orange-900 text-[13px] sm:text-[14px]">
                        A little Difficult
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-red-50 border border-red-200 rounded">
                    <div className="text-red-600 text-[13px] sm:text-[14px] font-medium shrink-0">
                      30-50
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-red-900 text-[13px] sm:text-[14px]">Difficult</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 bg-red-50 border border-red-300 rounded">
                    <div className="text-red-700 text-[13px] sm:text-[14px] font-medium shrink-0">
                      0-30
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-red-900 text-[13px] sm:text-[14px]">Very Difficult</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Grade Level */}
              <div>
                <h3 className="text-[#333333] text-[15px] sm:text-[16px] font-semibold mb-2 sm:mb-3">
                  Education Level Score
                </h3>
                <p className="text-[#666666] text-[13px] sm:text-[14px] mb-3 sm:mb-4">
                  This score translates readability into Singapore's education system. It tells you
                  what education level someone needs to understand your text. For example, a score
                  of 8.0 means a Secondary 2 student can understand it.
                </p>

                <div className="bg-[#f4f5f4] p-3 sm:p-4 rounded-lg mb-3 sm:mb-4">
                  <h4 className="text-[#333333] text-[13px] sm:text-[14px] font-semibold mb-1.5 sm:mb-2">
                    Formula (Flesch-Kincaid Grade Level):
                  </h4>
                  <div className="font-mono bg-white p-2 sm:p-3 rounded border border-[#e5e5e5] mb-1.5 sm:mb-2 text-[11px] sm:text-[13px] break-all">
                    0.39 × (words/sentences) + 11.8 × (syllables/words) - 15.59
                  </div>
                  <p className="text-[#666666] text-[13px] sm:text-[14px]">
                    This formula calculates the approximate years of education needed to understand
                    the text. The result corresponds to education levels in Singapore's system.
                  </p>
                </div>

                {/* Grade Level Mapping Table */}
                <div className="overflow-x-auto rounded border border-[#e5e5e5]">
                  <table className="w-full text-[12px] sm:text-[14px] min-w-[240px]">
                    <thead>
                      <tr className="bg-[#f4f5f4]">
                        <th className="text-left py-1.5 px-2 sm:py-2 sm:px-3 text-[#333333] font-semibold">
                          US Grade Level
                        </th>
                        <th className="text-left py-1.5 px-2 sm:py-2 sm:px-3 text-[#333333] font-semibold">
                          Singapore Education
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white">
                      <tr className="border-t border-[#e5e5e5]">
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#666666]">Below 1</td>
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#333333]">Preschool</td>
                      </tr>
                      <tr className="border-t border-[#e5e5e5]">
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#666666]">1-3</td>
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#333333]">Primary 1-3</td>
                      </tr>
                      <tr className="border-t border-[#e5e5e5]">
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#666666]">4-6</td>
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#333333]">Primary 4-6</td>
                      </tr>
                      <tr className="border-t border-[#e5e5e5]">
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#666666]">7-8</td>
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#333333]">
                          Secondary 1-2
                        </td>
                      </tr>
                      <tr className="border-t border-[#e5e5e5]">
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#666666]">9-10</td>
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#333333]">
                          Secondary 3-4
                        </td>
                      </tr>
                      <tr className="border-t border-[#e5e5e5]">
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#666666]">11-12</td>
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#333333]">
                          Pre-University/JC
                        </td>
                      </tr>
                      <tr className="border-t border-[#e5e5e5]">
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#666666]">13+</td>
                        <td className="py-1.5 px-2 sm:py-2 sm:px-3 text-[#333333]">University</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Best Practices */}
              <div>
                <h3 className="text-[#333333] text-[15px] sm:text-[16px] font-semibold mb-2 sm:mb-3">
                  Best Practices
                </h3>
                <div className="bg-blue-50 border border-blue-200 p-3 sm:p-4 rounded-lg">
                  <ul className="list-disc list-inside space-y-1.5 sm:space-y-2 text-[#333333] text-[13px] sm:text-[14px]">
                    <li>Aim for 60-70 for general audiences (Secondary 3-4 level)</li>
                    <li>Government and public documents should target 60+ scores</li>
                    <li>
                      Technical writing may naturally score lower — that's okay for expert audiences
                    </li>
                    <li>Focus on clarity, not dumbing down — preserve nuance while simplifying</li>
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
