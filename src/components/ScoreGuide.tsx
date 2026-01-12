import { X } from 'lucide-react';

interface ScoreGuideProps {
  onClose: () => void;
}

export function ScoreGuide({ onClose }: ScoreGuideProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
          <h2 className="text-slate-900">Understanding Readability Scores</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Flesch Reading Ease */}
          <div>
            <h3 className="text-slate-900 mb-3">Reading Ease Score</h3>
            <p className="text-slate-600 mb-4">
              This score rates text on a 0-100 scale. Higher scores indicate easier readability.
            </p>

            <div className="bg-slate-50 p-4 rounded-lg mb-4">
              <h4 className="text-slate-900 mb-2">Formula:</h4>
              <div className="font-mono bg-white p-3 rounded border border-slate-200 mb-2">
                206.835 - 1.015 × (words/sentences) - 84.6 × (syllables/words)
              </div>
              <p className="text-slate-600">
                Shorter sentences and words with fewer syllables result in higher scores (easier to read).
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded">
                <div className="text-green-700">90-100</div>
                <div className="flex-1">
                  <div className="text-green-900">Very Easy</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded">
                <div className="text-green-600">80-90</div>
                <div className="flex-1">
                  <div className="text-green-900">Easy</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-lime-50 border border-lime-200 rounded">
                <div className="text-lime-700">70-80</div>
                <div className="flex-1">
                  <div className="text-lime-900">A little Easy</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
                <div className="text-yellow-700">60-70</div>
                <div className="flex-1">
                  <div className="text-yellow-900">Standard</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-orange-50 border border-orange-200 rounded">
                <div className="text-orange-600">50-60</div>
                <div className="flex-1">
                  <div className="text-orange-900">A little Difficult</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded">
                <div className="text-red-600">30-50</div>
                <div className="flex-1">
                  <div className="text-red-900">Difficult</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-300 rounded">
                <div className="text-red-700">0-30</div>
                <div className="flex-1">
                  <div className="text-red-900">Very Difficult</div>
                </div>
              </div>
            </div>
          </div>

          {/* Grade Level */}
          <div>
            <h3 className="text-slate-900 mb-3">Education Level Score</h3>
            <p className="text-slate-600 mb-4">
              This score translates readability into Singapore{"'"}s education system. It tells you what education level 
              someone needs to understand your text. For example, a score of 8.0 means a Secondary 2 student can understand it.
            </p>

            <div className="bg-slate-50 p-4 rounded-lg mb-4">
              <h4 className="text-slate-900 mb-2">Formula (Flesch-Kincaid Grade Level):</h4>
              <div className="font-mono bg-white p-3 rounded border border-slate-200 mb-2">
                0.39 × (words/sentences) + 11.8 × (syllables/words) - 15.59
              </div>
              <p className="text-slate-600">
                This formula calculates the approximate years of education needed to understand the text. The result corresponds to education levels in Singapore's system.
              </p>
            </div>

            {/* Grade Level Mapping Table */}
            <div className="overflow-hidden rounded border border-slate-300">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-200">
                    <th className="text-left py-2 px-3 text-slate-700">US Grade Level</th>
                    <th className="text-left py-2 px-3 text-slate-700">Singapore Education</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  <tr className="border-t border-slate-200">
                    <td className="py-2 px-3 text-slate-600">Below 1</td>
                    <td className="py-2 px-3 text-slate-900">Preschool</td>
                  </tr>
                  <tr className="border-t border-slate-200">
                    <td className="py-2 px-3 text-slate-600">1-3</td>
                    <td className="py-2 px-3 text-slate-900">Primary 1-3</td>
                  </tr>
                  <tr className="border-t border-slate-200">
                    <td className="py-2 px-3 text-slate-600">4-6</td>
                    <td className="py-2 px-3 text-slate-900">Primary 4-6</td>
                  </tr>
                  <tr className="border-t border-slate-200">
                    <td className="py-2 px-3 text-slate-600">7-8</td>
                    <td className="py-2 px-3 text-slate-900">Secondary 1-2</td>
                  </tr>
                  <tr className="border-t border-slate-200">
                    <td className="py-2 px-3 text-slate-600">9-10</td>
                    <td className="py-2 px-3 text-slate-900">Secondary 3-4</td>
                  </tr>
                  <tr className="border-t border-slate-200">
                    <td className="py-2 px-3 text-slate-600">11-12</td>
                    <td className="py-2 px-3 text-slate-900">Pre-University/JC</td>
                  </tr>
                  <tr className="border-t border-slate-200">
                    <td className="py-2 px-3 text-slate-600">13+</td>
                    <td className="py-2 px-3 text-slate-900">University</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Best Practices */}
          <div>
            <h3 className="text-slate-900 mb-3">Best Practices</h3>
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
              <ul className="list-disc list-inside space-y-2 text-slate-700">
                <li>Aim for 60-70 for general audiences (Secondary 3-4 level)</li>
                <li>Government and public documents should target 60+ scores</li>
                <li>Technical writing may naturally score lower — that{"'"}s okay for expert audiences</li>
                <li>Focus on clarity, not dumbing down — preserve nuance while simplifying</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}