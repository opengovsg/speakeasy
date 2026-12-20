// Blacklist of common Singapore acronyms that should be explained
// Stryker disable StringLiteral: word-list data, not logic
const acronymBlacklist = new Set([
  // Housing
  "HDB",
  "BTO",
  "SBF",
  "DBSS",
  "EC",
  "SERS",
  "MOP",
  "HIP",
  "VERS",
  "S&CC",
  "COV",

  // CPF
  "CPF",
  "OA",
  "SA",
  "MA",
  "RA",
  "BRS",
  "FRS",
  "ERS",
  "SRS",
  "CPFIS",

  // Healthcare
  "MOH",
  "CHAS",
  "PG",
  "MG",
  "IP",
  "MSL",
  "PHI",
  "ILTC",
  "CareShield",
  "ElderShield",

  // Transport
  "LTA",
  "COE",
  "ERP",
  "MRT",
  "LRT",
  "PARF",
  "ARF",
  "OMV",
  "VES",
  "OPC",
  "IU",
  "NSL",
  "EWL",
  "NEL",
  "CCL",
  "DTL",
  "TEL",
  "JRL",
  "CRL",
  "PIE",
  "CTE",
  "AYE",
  "ECP",
  "BKE",
  "SLE",
  "TPE",
  "KPE",
  "MCE",

  // Education
  "MOE",
  "PSLE",
  "GCE",
  "DSA",
  "JC",
  "ITE",
  "CCA",
  "HMT",
  "MOELC",
  "EESIS",
  "ESIS",
  "P1",
  "Sec 1",
  "NUS",
  "NTU",
  "SMU",
  "SUTD",
  "SIT",
  "SUSS",

  // National Service
  "NS",
  "SAF",
  "NSF",
  "NSman",
  "BMT",
  "POP",
  "ORD",
  "ICT",
  "IPPT",
  "SOC",
  "RT",
  "OCS",
  "SCS",
  "SCDF",
  "SPF",
  "MR",

  // Employment & Immigration
  "MOM",
  "EP",
  "WP",
  "PR",
  "LTVP",
  "DP",
  "ICA",
  "AWS",
  "MC",
  "SDL",
  "COMPASS",

  // Government & Statutory Boards
  "MND",
  "MSF",
  "MTI",
  "IRAS",
  "NEA",
  "PUB",
  "URA",
  "BCA",
  "EDB",
  "JTC",
  "STB",
  "IMDA",
  "ESG",
  "WSG",
  "SSG",
  "ACRA",
  "PA",
  "NParks",
  "HPB",
  "HTA",
  "AGC",
  "SLA",

  // Community
  "CDC",
  "CC",
  "RC",
  "NC",
  "CCC",
  "GRC",
  "SMC",
  "MP",
  "SSO",
  "FSC",

  // Digital Services
  "NRIC",
  "FIN",
  "SingPass",
  "CorpPass",
  "MyInfo",
  "LifeSG",

  // Financial
  "GST",
  "GIRO",
  "POSB",
  "DBS",
  "OCBC",
  "UOB",
  "PayNow",
  "FAST",

  // COVID-19 related
  "SHN",
  "ART",
  "TT",
  "SDA",
  "DORSCON",
]);

// File types to exclude
const fileTypes = new Set([
  "PDF",
  "DOC",
  "DOCX",
  "XLS",
  "XLSX",
  "PPT",
  "PPTX",
  "TXT",
  "CSV",
  "JPG",
  "JPEG",
  "PNG",
  "GIF",
  "BMP",
  "SVG",
  "TIFF",
  "WEBP",
  "MP3",
  "MP4",
  "WAV",
  "AVI",
  "MOV",
  "WMV",
  "FLV",
  "MKV",
  "ZIP",
  "RAR",
  "TAR",
  "GZ",
  "EXE",
  "DMG",
  "ISO",
  "HTML",
  "CSS",
  "JS",
  "JSON",
  "XML",
  "SQL",
]);

// Units and measurements to exclude
const unitsAndMeasurements = new Set([
  // Time
  "AM",
  "PM",
  "GMT",
  "UTC",
  "EST",
  "PST",
  // Weight
  "KG",
  "G",
  "MG",
  "LB",
  "OZ",
  "TON",
  // Length/Distance
  "KM",
  "M",
  "CM",
  "MM",
  "MI",
  "FT",
  "IN",
  "YD",
  // Volume
  "L",
  "ML",
  "GAL",
  "QT",
  "PT",
  // Area
  "SQM",
  "SQF",
  "HA",
  // Temperature
  "C",
  "F",
  "K",
  // Speed
  "KMH",
  "MPH",
  "KPH",
  // Digital
  "KB",
  "MB",
  "GB",
  "TB",
  "PB",
  "BPS",
  "KBPS",
  "MBPS",
  "GBPS",
  // Other
  "PSI",
  "RPM",
  "HP",
  "KW",
  "V",
  "W",
  "A",
  "HZ",
  "DB",
]);
// Stryker restore StringLiteral

// Returns the detected acronym form (raw or cleaned) or null.
// Checks the raw input against the blacklist first so entries with digits or
// spaces (e.g. "P1", "Sec 1") remain reachable.
export const detectAcronymForm = (word: string, commonWords?: Set<string>): string | null => {
  const trimmed = word.trim();

  // Check raw input against blacklist (supports entries with digits/whitespace)
  if (acronymBlacklist.has(trimmed)) {
    return trimmed;
  }

  const cleanWord = trimmed.replaceAll(/[^a-zA-Z&]/gu, "");

  if (cleanWord.length === 0) {
    return null;
  }

  // Exclude file types
  if (fileTypes.has(cleanWord.toUpperCase())) {
    return null;
  }

  // Exclude units and measurements
  if (unitsAndMeasurements.has(cleanWord.toUpperCase())) {
    return null;
  }

  // Exclude common words from Oxford list
  if (commonWords && commonWords.has(cleanWord.toLowerCase())) {
    return null;
  }

  // Check if in blacklist
  if (acronymBlacklist.has(cleanWord)) {
    return cleanWord;
  }

  // Check if ALL CAPS and length >= 3 (no upper cap)
  if (cleanWord.length >= 3 && cleanWord === cleanWord.toUpperCase()) {
    return cleanWord;
  }

  return null;
};

// Check if a word is an acronym
export const isAcronym = (word: string, commonWords?: Set<string>): boolean =>
  detectAcronymForm(word, commonWords) !== null;
