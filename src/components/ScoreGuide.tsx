import { X } from "lucide-react";

interface ScoreGuideProps {
  onClose: () => void;
}

export function ScoreGuide({ onClose }: ScoreGuideProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
          <h2 className="text-slate-900">Understanding readability levels</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div>
          {/* Grade Level */}
          <div>
            <p className="text-slate-600 mb-4">
              The Digital Service Standards (DSS) recommends that services use readability metrics
              to make sure that content is clear for their target audience. (Control BD-4)
            </p>
            <h3 className="text-slate-900 mb-3">Education level</h3>
            <p className="text-slate-600 mb-4">
              This score translates readability into Singapore
              {"'"}s education system. It tells you what education level someone needs to understand
              your text. For example, a score of 8.0 means a Secondary 2 student can understand it.
            </p>

            <div className="bg-slate-50 p-4 rounded-lg mb-4">
              <h4 className="text-slate-900 mb-2">Formula (Flesch-Kincaid Grade Level):</h4>
              <div className="font-mono bg-white p-3 rounded border border-slate-200 mb-2">
                0.39 × (words/sentences) + 11.8 × (syllables/words) - 15.59
              </div>
              <p className="text-slate-600">
                This formula calculates the approximate years of education needed to understand the
                text. The result corresponds to education levels in Singapore's system.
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
            <h3 className="text-slate-900 mb-3">Best practices</h3>
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
              <ul className="list-disc list-inside space-y-2 text-slate-700">
                <li>Aim for Secondary 1-2 level for general audiences</li>
                <li>
                  Technical writing may naturally score lower — that{"'"}s okay for expert audiences
                </li>
                <li>Focus on clarity, not dumbing down — preserve nuance while simplifying</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
