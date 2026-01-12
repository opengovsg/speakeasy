import { useState, useEffect } from 'react';
import { FileText, Info, AlertCircle, CheckCircle2, Sparkles, FileText as FileTextIcon, MessageSquare, Hash, ChevronDown, ChevronUp } from 'lucide-react';
import { ScoreGuide } from './components/ScoreGuide';
import { commonWords } from './utils/commonWords';
import { analyzeToneAndCoherence, ToneAnalysis } from './utils/toneAnalysis';
import { projectId, publicAnonKey } from './utils/supabase/info';

interface ReadabilityMetrics {
  fleschReadingEase: number;
  fleschKincaidGrade: number;
  wordCount: number;
  sentenceCount: number;
  syllableCount: number;
  abbreviationCount: number;
  abbreviations: string[];
  avgWordsPerSentence: number;
  avgSyllablesPerWord: number;
  complexWordCount: number;
  complexWords: string[];
  complexWordPercentage: number;
  sentences: string[];
  headingIndices: number[];
  words: string[];
  excludedWords: string[];
}

function countSyllables(word: string): number {
  word = word.toLowerCase().trim();
  if (word.length <= 3) return 1;
  
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  
  const syllables = word.match(/[aeiouy]{1,2}/g);
  return syllables ? syllables.length : 1;
}

function isTitleCase(text: string): boolean {
  const words = text.split(/\s+/);
  if (words.length < 2) return false;
  
  // Check if most words start with capital letter (allowing for small words like "of", "the", "and")
  const capitalizedWords = words.filter(word => /^[A-Z]/.test(word));
  return capitalizedWords.length >= words.length * 0.6;
}

function hasVerb(text: string): boolean {
  // Common verb patterns and words
  const verbPatterns = [
    /\b(is|are|was|were|be|been|being)\b/i,
    /\b(has|have|had)\b/i,
    /\b(do|does|did|done)\b/i,
    /\b(will|would|should|could|can|may|might|must)\b/i,
    /\b(get|got|make|made|take|took|come|came|go|went|know|knew)\b/i,
    /\b\w+(s|ed|ing)\b/i, // Words ending in common verb suffixes
  ];
  
  return verbPatterns.some(pattern => pattern.test(text));
}

function isHeading(line: string): boolean {
  const trimmed = line.trim();
  
  // Not a heading if longer than 120 characters
  if (trimmed.length > 120) return false;
  
  // Not a heading if it ends with sentence-ending punctuation
  const endsWithPunctuation = /[.!?]$/.test(trimmed);
  
  // Check if ALL CAPS (at least 2 words and mostly uppercase)
  const isAllCaps = /^[A-Z\s\d\-:]+$/.test(trimmed) && trimmed.length >= 2;
  
  // Check if Title Case
  const titleCase = isTitleCase(trimmed);
  
  // Check if appears to end with a date (year or full date)
  const endsWithDate = /\b(19|20)\d{2}\b$/.test(trimmed) || /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b$/.test(trimmed) || /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+(19|20)\d{2}\b$/i.test(trimmed);
  
  // Short ALL CAPS or Title Case without punctuation
  if ((isAllCaps || titleCase) && trimmed.length < 60 && !endsWithPunctuation) {
    return true;
  }
  
  // Ends with a date
  if (endsWithDate) {
    return true;
  }
  
  // Doesn't end with punctuation and appears to be a noun phrase (no clear verb)
  if (!endsWithPunctuation && !hasVerb(trimmed) && trimmed.split(/\s+/).length <= 10) {
    return true;
  }
  
  // Contains a clear verb and reads like a complete sentence - not a heading
  if (hasVerb(trimmed) && endsWithPunctuation) {
    return false;
  }
  
  return false;
}

function calculateReadability(text: string): ReadabilityMetrics | null {
  if (!text.trim()) return null;
  
  // Process text to extract sentences and words according to PlainSpeak rules
  
  // === PROTECT URLs AND EMAILS ===
  // Replace URLs and emails with placeholders to prevent them from being split
  const urlEmailMap: { [key: string]: string } = {};
  let placeholderCounter = 0;
  
  // Match URLs (http://, https://, www., etc.)
  const urlPattern = /\b(?:https?:\/\/|www\.)[^\s]+/gi;
  // Match email addresses
  const emailPattern = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  
  let protectedText = text;
  
  // Replace URLs
  protectedText = protectedText.replace(urlPattern, (match) => {
    const placeholder = `__URL_PLACEHOLDER_${placeholderCounter}__`;
    urlEmailMap[placeholder] = match;
    placeholderCounter++;
    return placeholder;
  });
  
  // Replace emails
  protectedText = protectedText.replace(emailPattern, (match) => {
    const placeholder = `__EMAIL_PLACEHOLDER_${placeholderCounter}__`;
    urlEmailMap[placeholder] = match;
    placeholderCounter++;
    return placeholder;
  });
  
  // === SENTENCE SPLITTING ===
  // Split by newlines first to handle headings and bullet points
  const lines = protectedText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const sentences: string[] = [];
  const headingIndices: number[] = [];
  
  lines.forEach(line => {
    // Skip separator lines like "......" or "------"
    if (/^[.\-_=]{4,}$/.test(line)) {
      return;
    }
    
    // Check if this line is a heading
    if (isHeading(line)) {
      sentences.push(line);
      headingIndices.push(sentences.length - 1);
    } else {
      // Split by sentence boundaries: ., ?, !
      // But preserve them within the sentence
      const sentenceParts = line.split(/([.!?]+)/).filter(s => s.trim().length > 0);
      
      let currentSentence = '';
      for (let i = 0; i < sentenceParts.length; i++) {
        const part = sentenceParts[i].trim();
        
        if (/^[.!?]+$/.test(part)) {
          // This is punctuation - add to current sentence and push
          if (currentSentence) {
            sentences.push(currentSentence.trim() + part);
            currentSentence = '';
          }
        } else {
          // This is text
          if (currentSentence) {
            currentSentence += ' ' + part;
          } else {
            currentSentence = part;
          }
        }
      }
      
      // Push any remaining sentence (one without ending punctuation)
      if (currentSentence.trim()) {
        sentences.push(currentSentence.trim());
      }
    }
  });
  
  // Restore URLs and emails in sentences
  const restoredSentences = sentences.map(sentence => {
    let restored = sentence;
    Object.keys(urlEmailMap).forEach(placeholder => {
      restored = restored.replace(placeholder, urlEmailMap[placeholder]);
    });
    return restored;
  });
  
  const sentenceCount = restoredSentences.length || 1;
  
  // === WORD SPLITTING ===
  // What counts as a word:
  // - Acronyms (CPF) - 1 word
  // - Years (1984.) - 1 word (including trailing period)
  // - Decimals (3.5) - 1 word
  // - Hyphenated words (e.g., well-known) - 1 word
  
  const wordPattern = /\S+/g;
  const rawWords = text.match(wordPattern) || [];
  
  const words: string[] = [];
  const excludedWords: string[] = [];
  
  rawWords.forEach(rawWord => {
    const trimmed = rawWord.trim();
    
    // Skip empty
    if (!trimmed) {
      excludedWords.push(rawWord);
      return;
    }
    
    // Skip separators like "......" or "------"
    if (/^[.\-_=]{4,}$/.test(trimmed)) {
      excludedWords.push(trimmed);
      return;
    }
    
    // Everything else counts as a word
    // Hyphenated words stay as one word
    // Acronyms (CPF) stay as one word
    // Years (1984.) stay as one word
    // Decimals (3.5) stay as one word
    words.push(trimmed);
  });
  
  const wordCount = words.length;
  
  if (wordCount === 0) return null;
  
  // === SYLLABLE COUNTING ===
  let syllableCount = 0;
  words.forEach(word => {
    // Remove punctuation but keep letters for syllable counting
    const cleanWord = word.replace(/[^a-zA-Z]/g, '');
    if (cleanWord) {
      syllableCount += countSyllables(cleanWord);
    }
  });
  
  // === ABBREVIATION DETECTION ===
  const abbreviations = words.filter(word => {
    const cleanWord = word.replace(/[^a-zA-Z.]/g, '');
    return (
      (cleanWord.length >= 2 && cleanWord === cleanWord.toUpperCase() && /[A-Z]/.test(cleanWord)) ||
      (cleanWord.includes('.') && cleanWord.length <= 10)
    );
  });
  
  const uniqueAbbreviations = [...new Set(abbreviations)];
  
  // === CALCULATE METRICS ===
  const avgWordsPerSentence = wordCount / sentenceCount;
  const avgSyllablesPerWord = syllableCount / wordCount;
  
  // Flesch Reading Ease: 206.835 - 1.015(total words/total sentences) - 84.6(total syllables/total words)
  const fleschReadingEase = 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);
  
  // Flesch-Kincaid Grade Level: 0.39(total words/total sentences) + 11.8(total syllables/total words) - 15.59
  const fleschKincaidGrade = (0.39 * avgWordsPerSentence) + (11.8 * avgSyllablesPerWord) - 15.59;
  
  // === COMPLEX WORD DETECTION ===
  const complexWords = words.filter(word => {
    const cleanWord = word.replace(/[^a-zA-Z]/g, '').toLowerCase();
    // Only flag as complex if it has 3+ syllables AND is not in the common words list
    return cleanWord && countSyllables(cleanWord) >= 3 && !commonWords.has(cleanWord);
  });
  
  const uniqueComplexWords = [...new Set(complexWords)];
  const complexWordCount = uniqueComplexWords.length;
  const complexWordPercentage = (complexWordCount / wordCount) * 100;
  
  return {
    fleschReadingEase: Math.max(0, Math.min(100, fleschReadingEase)),
    fleschKincaidGrade: Math.max(0, fleschKincaidGrade),
    wordCount,
    sentenceCount,
    syllableCount,
    abbreviationCount: uniqueAbbreviations.length,
    abbreviations: uniqueAbbreviations,
    avgWordsPerSentence,
    avgSyllablesPerWord,
    complexWordCount,
    complexWords: uniqueComplexWords,
    complexWordPercentage,
    sentences: restoredSentences,
    headingIndices,
    words,
    excludedWords,
  };
}

function getReadingLevel(score: number): { level: string; color: string; description: string } {
  if (score >= 90) return { level: 'Very Easy', color: 'text-green-600', description: 'Primary 1-3' };
  if (score >= 80) return { level: 'Easy', color: 'text-green-500', description: 'Primary 4-6' };
  if (score >= 70) return { level: 'A little Easy', color: 'text-lime-600', description: 'Secondary 1-2' };
  if (score >= 60) return { level: 'Standard', color: 'text-yellow-600', description: 'Secondary 3-4' };
  if (score >= 50) return { level: 'A little Difficult', color: 'text-orange-500', description: 'Pre-University' };
  if (score >= 30) return { level: 'Difficult', color: 'text-red-500', description: 'University' };
  return { level: 'Very Difficult', color: 'text-red-700', description: 'University+' };
}

function getEducationLevel(grade: number): { level: string; color: string } {
  if (grade < 1) return { level: 'Preschool', color: 'text-green-600' };
  if (grade < 4) return { level: 'Primary 1-3', color: 'text-green-500' };
  if (grade < 7) return { level: 'Primary 4-6', color: 'text-lime-600' };
  if (grade < 9) return { level: 'Secondary 1-2', color: 'text-yellow-600' };
  if (grade < 11) return { level: 'Secondary 3-4', color: 'text-orange-500' };
  if (grade < 13) return { level: 'Pre-University/JC', color: 'text-red-500' };
  return { level: 'University', color: 'text-red-700' };
}

export default function App() {
  const [text, setText] = useState('');
  const [metrics, setMetrics] = useState<ReadabilityMetrics | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [improvedVersion, setImprovedVersion] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [toneAnalysis, setToneAnalysis] = useState<ToneAnalysis | null>(null);

  useEffect(() => {
    if (text.trim()) {
      const results = calculateReadability(text);
      setMetrics(results);
      
      // Analyze tone and coherence
      setIsAnalyzing(true);
      analyzeToneAndCoherence(text).then(analysis => {
        setToneAnalysis(analysis);
        setIsAnalyzing(false);
      });
    } else {
      setMetrics(null);
      setToneAnalysis(null);
      setIsAnalyzing(false);
    }
  }, [text]);

  const readingLevel = metrics ? getReadingLevel(metrics.fleschReadingEase) : null;
  const educationLevel = metrics ? getEducationLevel(metrics.fleschKincaidGrade) : null;

  // Calculate debug info - use the sentences from metrics which includes heading detection
  const debugInfo = metrics ? {
    sentences: metrics.sentences,
    sentenceCount: metrics.sentenceCount,
    wordCount: metrics.wordCount,
    syllableCount: metrics.syllableCount,
    headingIndices: metrics.headingIndices,
    words: metrics.words,
    excludedWords: metrics.excludedWords
  } : null;

  const generateImprovedVersion = async () => {
    if (!text || !metrics || !toneAnalysis) return;

    setIsGenerating(true);
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-044aeb7a/generate-improved-version`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({
          text,
          metrics,
          toneAnalysis,
          readingLevel: readingLevel?.level,
          educationLevel: educationLevel?.level
        })
      });

      const data = await response.json();
      
      if (data.error) {
        console.error('Server Error:', data.error);
        setImprovedVersion(`❌ Error: ${data.error}\n\nPlease make sure your OpenAI API key is configured in Supabase environment variables.`);
      } else {
        setImprovedVersion(data.improvedText);
      }
    } catch (error) {
      console.error('Error generating improved version:', error);
      setImprovedVersion(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}\n\nPlease try again.`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <FileText className="w-8 h-8 text-slate-700" />
            <h1 className="text-slate-900">SpeakEasy</h1>
          </div>
          <p className="text-slate-600">
            Simplify language without losing meaning.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-slate-900">Your Content</h2>
              {metrics && (
                <span className="text-slate-500">
                  {metrics.wordCount} words · {metrics.sentenceCount} sentences
                </span>
              )}
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste your content here to analyze its readability..."
              className="w-full h-96 p-4 border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-transparent"
            />
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {/* Score Display */}
            {metrics && (
              <>
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <FileTextIcon className="w-5 h-5 text-slate-700" />
                      <h2 className="text-slate-900">Sentence length and complexity</h2>
                    </div>
                    <button
                      onClick={() => setShowGuide(!showGuide)}
                      className="flex items-center gap-1 text-slate-600 hover:text-slate-900 transition-colors"
                    >
                      <Info className="w-4 h-4" />
                      How to read this
                    </button>
                  </div>

                  <div className="space-y-4">
                    {/* Flesch Reading Ease */}
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-slate-600">Reading ease score</span>
                        <span className={`${readingLevel?.color}`}>
                          {Math.round(metrics.fleschReadingEase)}/100
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2 mb-2">
                        <div
                          className={`h-2 rounded-full ${
                            metrics.fleschReadingEase >= 60 ? 'bg-green-500' :
                            metrics.fleschReadingEase >= 30 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${metrics.fleschReadingEase}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={readingLevel?.color}>
                          {readingLevel?.level}
                        </span>
                      </div>
                    </div>

                    {/* Flesch-Kincaid Grade Level */}
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Education Level</span>
                        <span className={`${educationLevel?.color}`}>
                          {educationLevel?.level}
                        </span>
                      </div>
                    </div>

                    {/* Key Metrics */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <div className="text-slate-600 mb-1">Avg Words/Sentence</div>
                        <div className="text-slate-900">{Math.round(metrics.avgWordsPerSentence)}</div>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <div className="text-slate-600 mb-1">Avg Syllables/Word</div>
                        <div className="text-slate-900">{Math.round(metrics.avgSyllablesPerWord)}</div>
                      </div>
                    </div>

                    {/* Sentence Length Tips */}
                    <div className="mt-4 pt-4 border-t border-slate-200">
                      {metrics.avgWordsPerSentence > 25 ? (
                        <div className="flex gap-3 p-3 rounded-lg bg-red-50 border border-red-200">
                          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                          <p className="text-red-800">
                            Your average sentence is {Math.round(metrics.avgWordsPerSentence)} words long. Try breaking long sentences into shorter ones (aim for 15-20 words).
                          </p>
                        </div>
                      ) : metrics.avgWordsPerSentence > 20 ? (
                        <div className="flex gap-3 p-3 rounded-lg bg-yellow-50 border border-yellow-200">
                          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                          <p className="text-yellow-800">
                            Your sentences average {Math.round(metrics.avgWordsPerSentence)} words. Consider shortening some sentences for better readability.
                          </p>
                        </div>
                      ) : (
                        <div className="flex gap-3 p-3 rounded-lg bg-green-50 border border-green-200">
                          <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                          <p className="text-green-800">
                            Good sentence length! Your sentences average {Math.round(metrics.avgWordsPerSentence)} words.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Plain, everyday language */}
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <MessageSquare className="w-5 h-5 text-slate-700" />
                    <h2 className="text-slate-900">Plain, everyday language</h2>
                  </div>
                  
                  {metrics.complexWordCount > 0 && (
                    <div className={`p-4 border rounded-lg mb-4 ${
                      metrics.complexWordPercentage <= 10 
                        ? 'bg-green-50 border-green-200' 
                        : metrics.complexWordPercentage <= 20
                        ? 'bg-amber-50 border-amber-200'
                        : 'bg-red-50 border-red-200'
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        {metrics.complexWordPercentage <= 10 ? (
                          <CheckCircle2 className="w-4 h-4 text-green-600" />
                        ) : (
                          <AlertCircle className={`w-4 h-4 ${
                            metrics.complexWordPercentage <= 20 ? 'text-amber-600' : 'text-red-600'
                          }`} />
                        )}
                        <span className={
                          metrics.complexWordPercentage <= 10 
                            ? 'text-green-900' 
                            : metrics.complexWordPercentage <= 20
                            ? 'text-amber-900'
                            : 'text-red-900'
                        }>
                          {metrics.complexWordCount} complex word{metrics.complexWordCount !== 1 ? 's' : ''} detected ({metrics.complexWordPercentage.toFixed(1)}% of text)
                        </span>
                      </div>
                      <p className={`mb-3 ${
                        metrics.complexWordPercentage <= 10 
                          ? 'text-green-700' 
                          : metrics.complexWordPercentage <= 20
                          ? 'text-amber-800'
                          : 'text-red-800'
                      }`}>
                        {metrics.complexWordPercentage <= 10 
                          ? 'Great! Your text uses plain, everyday language.'
                          : metrics.complexWordPercentage <= 20
                          ? 'Consider simplifying some complex words for broader accessibility.'
                          : 'Try replacing complex words with simpler alternatives.'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {metrics.complexWords.map((word, i) => (
                          <span
                            key={i}
                            className={`px-2 py-1 rounded text-sm ${
                              metrics.complexWordPercentage <= 10 
                                ? 'bg-green-100 text-green-900' 
                                : metrics.complexWordPercentage <= 20
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-red-100 text-red-900'
                            }`}
                          >
                            {word}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Word Complexity Tips */}
                  <div className="mb-4">
                    {metrics.avgSyllablesPerWord > 1.8 ? (
                      <div className="flex gap-3 p-3 rounded-lg bg-red-50 border border-red-200">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <p className="text-red-800">
                          Your words average {Math.round(metrics.avgSyllablesPerWord)} syllables. Use simpler words where possible — choose "use" over "utilize", "help" over "facilitate".
                        </p>
                      </div>
                    ) : metrics.avgSyllablesPerWord > 1.6 ? (
                      <div className="flex gap-3 p-3 rounded-lg bg-yellow-50 border border-yellow-200">
                        <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                        <p className="text-yellow-800">
                          Words average {Math.round(metrics.avgSyllablesPerWord)} syllables. Look for opportunities to use simpler alternatives.
                        </p>
                      </div>
                    ) : (
                      <div className="flex gap-3 p-3 rounded-lg bg-green-50 border border-green-200">
                        <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                        <p className="text-green-800">
                          Good word choice! Your words average {Math.round(metrics.avgSyllablesPerWord)} syllables.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Plain Language Tips */}
                  <div className="pt-4 border-t border-slate-200">
                    <h3 className="text-slate-900 mb-3">Quick Tips</h3>
                    <ul className="space-y-2 text-slate-600">
                      <li className="flex gap-2">
                        <span className="text-slate-400">•</span>
                        <span>Use active voice: "We reviewed your application" not "Your application was reviewed"</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-slate-400">•</span>
                        <span>Put the most important information first</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-slate-400">•</span>
                        <span>Use "you" to speak directly to readers</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-slate-400">•</span>
                        <span>Replace jargon with everyday words</span>
                      </li>
                      <li className="flex gap-2">
                        <span className="text-slate-400">•</span>
                        <span>Break up long paragraphs and use headings</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Abbreviations */}
                {metrics.abbreviationCount > 0 && (
                  <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Hash className="w-5 h-5 text-slate-700" />
                      <h2 className="text-slate-900">Acronyms</h2>
                    </div>
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertCircle className="w-4 h-4 text-amber-600" />
                        <span className="text-amber-900">
                          {metrics.abbreviationCount} abbreviation{metrics.abbreviationCount !== 1 ? 's' : ''} found
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {metrics.abbreviations.map((abbr, i) => (
                          <span
                            key={i}
                            className="px-2 py-1 bg-amber-100 text-amber-900 rounded text-sm"
                          >
                            {abbr}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Adult and Trustworthy Tone */}
                {toneAnalysis && (
                  <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Sparkles className="w-5 h-5 text-purple-600" />
                      <h2 className="text-slate-900">Adult and Trustworthy Tone</h2>
                      {isAnalyzing && (
                        <span className="text-sm text-slate-500">Analyzing...</span>
                      )}
                    </div>

                    <div className={`p-4 border rounded-lg mb-4 ${
                      toneAnalysis.toneRating === 'professional' 
                        ? 'bg-green-50 border-green-200' 
                        : toneAnalysis.toneRating === 'neutral'
                        ? 'bg-blue-50 border-blue-200'
                        : 'bg-amber-50 border-amber-200'
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        {toneAnalysis.toneRating === 'professional' ? (
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        ) : (
                          <AlertCircle className={`w-5 h-5 ${
                            toneAnalysis.toneRating === 'neutral' ? 'text-blue-600' : 'text-amber-600'
                          }`} />
                        )}
                        <span className={
                          toneAnalysis.toneRating === 'professional' 
                            ? 'text-green-900' 
                            : toneAnalysis.toneRating === 'neutral'
                            ? 'text-blue-900'
                            : 'text-amber-900'
                        }>
                          {toneAnalysis.toneRating === 'professional' ? 'Professional' : toneAnalysis.toneRating === 'neutral' ? 'Neutral' : 'Needs attention'}
                        </span>
                      </div>
                      <p className={
                        toneAnalysis.toneRating === 'professional' 
                          ? 'text-green-700' 
                          : toneAnalysis.toneRating === 'neutral'
                          ? 'text-blue-700'
                          : 'text-amber-800'
                      }>
                        {toneAnalysis.toneDescription}
                      </p>
                    </div>

                    {toneAnalysis.toneSuggestions && toneAnalysis.toneSuggestions.length > 0 && (
                      <div className="pt-4 border-t border-slate-200">
                        <h3 className="text-slate-900 mb-3">Suggestions</h3>
                        <ul className="space-y-2">
                          {toneAnalysis.toneSuggestions.map((suggestion, i) => (
                            <li key={i} className="flex gap-2 text-slate-700">
                              <span className="text-purple-500 flex-shrink-0">•</span>
                              <span>{suggestion}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Logical Coherence and Flow */}
                {toneAnalysis && (
                  <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Sparkles className="w-5 h-5 text-blue-600" />
                      <h2 className="text-slate-900">Logical Coherence and Flow</h2>
                    </div>

                    <div className={`p-4 border rounded-lg mb-4 ${
                      toneAnalysis.coherenceRating === 'strong' 
                        ? 'bg-green-50 border-green-200' 
                        : toneAnalysis.coherenceRating === 'moderate'
                        ? 'bg-blue-50 border-blue-200'
                        : 'bg-amber-50 border-amber-200'
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        {toneAnalysis.coherenceRating === 'strong' ? (
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        ) : (
                          <AlertCircle className={`w-5 h-5 ${
                            toneAnalysis.coherenceRating === 'moderate' ? 'text-blue-600' : 'text-amber-600'
                          }`} />
                        )}
                        <span className={
                          toneAnalysis.coherenceRating === 'strong' 
                            ? 'text-green-900' 
                            : toneAnalysis.coherenceRating === 'moderate'
                            ? 'text-blue-900'
                            : 'text-amber-900'
                        }>
                          {toneAnalysis.coherenceRating === 'strong' ? 'Strong coherence' : toneAnalysis.coherenceRating === 'moderate' ? 'Moderate coherence' : 'Needs improvement'}
                        </span>
                      </div>
                      <p className={
                        toneAnalysis.coherenceRating === 'strong' 
                          ? 'text-green-700' 
                          : toneAnalysis.coherenceRating === 'moderate'
                          ? 'text-blue-700'
                          : 'text-amber-800'
                      }>
                        {toneAnalysis.coherenceDescription}
                      </p>
                    </div>

                    {toneAnalysis.coherenceSuggestions && toneAnalysis.coherenceSuggestions.length > 0 && (
                      <div className="pt-4 border-t border-slate-200">
                        <h3 className="text-slate-900 mb-3">Suggestions</h3>
                        <ul className="space-y-2">
                          {toneAnalysis.coherenceSuggestions.map((suggestion, i) => (
                            <li key={i} className="flex gap-2 text-slate-700">
                              <span className="text-blue-500 flex-shrink-0">•</span>
                              <span>{suggestion}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {!metrics && (
              <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-12 text-center">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">
                  Paste your content to see readability insights
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Improved Version Section */}
        {metrics && toneAnalysis && !isAnalyzing && (
          <div className="mt-6 bg-white rounded-lg shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-slate-900 mb-1">Improved Version</h2>
                <p className="text-slate-600 text-sm">
                  AI-generated content with all suggestions incorporated
                </p>
              </div>
              <button
                onClick={generateImprovedVersion}
                disabled={isGenerating}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-4 h-4" />
                {isGenerating ? 'Generating...' : 'Generate Improved Version'}
              </button>
            </div>

            {improvedVersion && (
              <div className="mt-4">
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="whitespace-pre-wrap text-slate-900">{improvedVersion}</div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      // Fallback copy method for better compatibility
                      const textArea = document.createElement('textarea');
                      textArea.value = improvedVersion;
                      textArea.style.position = 'fixed';
                      textArea.style.left = '-999999px';
                      document.body.appendChild(textArea);
                      textArea.select();
                      try {
                        document.execCommand('copy');
                        // You could add a toast notification here
                        console.log('Copied to clipboard');
                      } catch (err) {
                        console.error('Failed to copy:', err);
                      }
                      document.body.removeChild(textArea);
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm bg-slate-100 text-slate-700 rounded hover:bg-slate-200 transition-colors"
                  >
                    Copy to clipboard
                  </button>
                  <button
                    onClick={() => {
                      setText(improvedVersion);
                      setImprovedVersion('');
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                  >
                    Use as new content
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Score Guide Modal */}
        {showGuide && (
          <ScoreGuide onClose={() => setShowGuide(false)} />
        )}

        {/* Debug Panel */}
        {debugInfo && (
          <div className="mt-6 bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
            <button
              onClick={() => setShowDebug(!showDebug)}
              className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
            >
              <span className="text-slate-700 font-mono">Debug Panel</span>
              {showDebug ? (
                <ChevronUp className="w-5 h-5 text-slate-500" />
              ) : (
                <ChevronDown className="w-5 h-5 text-slate-500" />
              )}
            </button>
            
            {showDebug && (
              <div className="p-4 border-t border-slate-200 space-y-4 font-mono text-sm">
                {/* Sentence Count */}
                <div>
                  <div className="text-slate-600 mb-1">Sentence count:</div>
                  <div className="text-slate-900">{debugInfo.sentenceCount}</div>
                </div>

                {/* Word Count */}
                <div>
                  <div className="text-slate-600 mb-1">Word count:</div>
                  <div className="text-slate-900">{debugInfo.wordCount}</div>
                </div>

                {/* Syllable Count */}
                <div>
                  <div className="text-slate-600 mb-1">Syllable count:</div>
                  <div className="text-slate-900">{debugInfo.syllableCount}</div>
                </div>

                {/* Sentences List */}
                <div>
                  <div className="text-slate-600 mb-2">Sentences list:</div>
                  <div className="bg-slate-50 rounded p-3 max-h-64 overflow-y-auto">
                    {debugInfo.sentences.map((sentence, i) => {
                      const isHeadingSentence = debugInfo.headingIndices.includes(i);
                      return (
                        <div key={i} className={`mb-2 pb-2 border-b border-slate-200 last:border-0 ${isHeadingSentence ? 'bg-blue-50 -mx-1 px-1 rounded' : ''}`}>
                          <span className="text-slate-400 mr-2">[{i + 1}]</span>
                          {isHeadingSentence && (
                            <span className="text-blue-600 text-xs mr-2">[HEADING]</span>
                          )}
                          <span className="text-slate-900">{sentence.trim()}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Word List */}
                <div>
                  <div className="text-slate-600 mb-2">Word list:</div>
                  <div className="bg-slate-50 rounded p-3 max-h-64 overflow-y-auto">
                    <div className="flex flex-wrap gap-1">
                      {debugInfo.words.map((word, i) => (
                        <span key={i} className="text-slate-900">
                          {word}{i < debugInfo.words.length - 1 ? ',' : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Excluded Words */}
                {debugInfo.excludedWords.length > 0 && (
                  <div>
                    <div className="text-slate-600 mb-2">Excluded words:</div>
                    <div className="bg-slate-50 rounded p-3 max-h-64 overflow-y-auto">
                      <div className="flex flex-wrap gap-1">
                        {debugInfo.excludedWords.map((word, i) => (
                          <span key={i} className="text-red-600">
                            {word}{i < debugInfo.excludedWords.length - 1 ? ',' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}