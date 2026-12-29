import type {
  CountryCode,
  DurationTier,
  MarketConfig,
  NichePreset,
} from "./types";

export const MARKETS: Record<CountryCode, MarketConfig> = {
  US: {
    code: "US",
    name: "United States",
    flag: "🇺🇸",
    languageCode: "en",
    languageName: "English (US)",
    tierLabel: "Tier 1 • Highest RPM",
    rpmMultiplier: 1.0,
    curiosityModifiers: [
      "untold story",
      "dark truth",
      "rise and fall",
      "what happened to",
      "secret history",
      "explained",
      "documentary",
      "nobody talks about",
      "psychology of",
      "iceberg",
    ],
    questionPrefixes: [
      "why",
      "how",
      "what if",
      "who really",
      "the truth about",
      "why nobody",
    ],
  },
  GB: {
    code: "GB",
    name: "United Kingdom",
    flag: "🇬🇧",
    languageCode: "en",
    languageName: "English (UK)",
    tierLabel: "Tier 1 • High RPM",
    rpmMultiplier: 0.86,
    curiosityModifiers: [
      "untold story",
      "dark truth",
      "rise and fall",
      "what happened to",
      "secret history",
      "explained",
      "documentary",
      "hidden truth",
    ],
    questionPrefixes: ["why", "how", "what if", "the truth about", "how did"],
  },
  CA: {
    code: "CA",
    name: "Canada",
    flag: "🇨🇦",
    languageCode: "en",
    languageName: "English (CA)",
    tierLabel: "Tier 1 • High RPM",
    rpmMultiplier: 0.85,
    curiosityModifiers: [
      "untold story",
      "dark truth",
      "rise and fall",
      "what happened to",
      "explained",
      "documentary",
    ],
    questionPrefixes: ["why", "how", "what happened", "the truth about"],
  },
  AU: {
    code: "AU",
    name: "Australia",
    flag: "🇦🇺",
    languageCode: "en",
    languageName: "English (AU)",
    tierLabel: "Tier 1 • Very High RPM",
    rpmMultiplier: 0.92,
    curiosityModifiers: [
      "untold story",
      "dark truth",
      "rise and fall",
      "what happened to",
      "explained",
      "documentary",
    ],
    questionPrefixes: ["why", "how", "what happened", "the truth about"],
  },
  DE: {
    code: "DE",
    name: "Germany (Đức)",
    flag: "🇩🇪",
    languageCode: "de",
    languageName: "Deutsch",
    tierLabel: "EU High RPM • Ít cạnh tranh",
    rpmMultiplier: 0.82,
    curiosityModifiers: [
      "dunkle wahrheit",
      "aufstieg und fall",
      "was geschah mit",
      "geheime geschichte",
      "erklärt",
      "doku",
      "psychologie",
    ],
    questionPrefixes: ["warum", "wie", "was wäre wenn", "die wahrheit über"],
  },
  FR: {
    code: "FR",
    name: "France (Pháp)",
    flag: "🇫🇷",
    languageCode: "fr",
    languageName: "Français",
    tierLabel: "EU RPM khá • Ngách rộng",
    rpmMultiplier: 0.72,
    curiosityModifiers: [
      "vérité cachée",
      "ascension et chute",
      "histoire secrète",
      "que devient",
      "documentaire",
      "explication",
    ],
    questionPrefixes: ["pourquoi", "comment", "la vérité sur", "que se passe"],
  },
  ES: {
    code: "ES",
    name: "Spain / Global ES",
    flag: "🇪🇸",
    languageCode: "es",
    languageName: "Español",
    tierLabel: "Volume khổng lồ • Dễ viral",
    rpmMultiplier: 0.52,
    curiosityModifiers: [
      "oscura verdad",
      "ascenso y caída",
      "qué pasó con",
      "historia secreta",
      "documental",
      "explicado",
    ],
    questionPrefixes: ["por qué", "cómo", "la verdad sobre", "qué pasaría si"],
  },
  JP: {
    code: "JP",
    name: "Japan (Nhật Bản)",
    flag: "🇯🇵",
    languageCode: "ja",
    languageName: "日本語",
    tierLabel: "Asia Tier 1 • Faceless cực mạnh",
    rpmMultiplier: 0.78,
    curiosityModifiers: [
      "ゆっくり解説",
      "闇",
      "真実",
      "歴史",
      "末路",
      "理由",
      "解説",
    ],
    questionPrefixes: ["なぜ", "どうして", "本当は怖い", "衝撃の"],
  },
  KR: {
    code: "KR",
    name: "South Korea (Hàn)",
    flag: "🇰🇷",
    languageCode: "ko",
    languageName: "한국어",
    tierLabel: "Asia High Engagement",
    rpmMultiplier: 0.7,
    curiosityModifiers: [
      "충격적인 진실",
      "몰락",
      "비하인드",
      "역사",
      "다큐",
      "이유",
    ],
    questionPrefixes: ["왜", "어떻게", "아무도 모르는", "진짜 이유"],
  },
};

export const MARKET_LIST: MarketConfig[] = Object.values(MARKETS);

export const DURATION_TIERS: Array<{
  id: DurationTier;
  label: string;
  shortLabel: string;
  badgeNote: string;
  minSeconds: number;
  maxSeconds: number;
  rpmFactor: number;
}> = [
  {
    id: "all",
    label: "Tất cả thời lượng",
    shortLabel: "Tất cả",
    badgeNote: "Mọi định dạng",
    minSeconds: 0,
    maxSeconds: Number.MAX_SAFE_INTEGER,
    rpmFactor: 1.0,
  },
  {
    id: "shorts",
    label: "YouTube Shorts (≤ 3 phút)",
    shortLabel: "Shorts ≤ 3p",
    badgeNote: "Kéo sub nhanh",
    minSeconds: 1,
    maxSeconds: 180,
    rpmFactor: 0.018,
  },
  {
    id: "short_form",
    label: "Video ngắn (3 – 8 phút)",
    shortLabel: "3 – 8 phút",
    badgeNote: "1 quảng cáo đầu/cuối",
    minSeconds: 181,
    maxSeconds: 479,
    rpmFactor: 0.78,
  },
  {
    id: "midroll",
    label: "Mid-roll Ads (8 – 20 phút)",
    shortLabel: "8 – 20p (Mid-roll)",
    badgeNote: "Tối ưu x2 RPM",
    minSeconds: 480,
    maxSeconds: 1200,
    rpmFactor: 1.25,
  },
  {
    id: "documentary",
    label: "Documentary / Deep (> 20 phút)",
    shortLabel: "> 20p (Docu)",
    badgeNote: "RPM đỉnh & Watchtime",
    minSeconds: 1201,
    maxSeconds: Number.MAX_SAFE_INTEGER,
    rpmFactor: 1.55,
  },
];

export const NICHE_PRESETS: NichePreset[] = [
  {
    id: "finance_wealth",
    name: "Finance, Economy & Wealth",
    viLabel: "Tài chính, Kinh tế & Làm giàu",
    baseRpmRange: [15, 28],
    defaultDuration: "midroll",
    facelessFormat: "Biểu đồ động + Stock B-roll + AI Voiceover trầm",
    demonetizationRisk: "low",
    riskNoteVi: "Lưu ý thêm disclaimer 'Not financial advice' ở mô tả.",
    seedsByLanguage: {
      en: ["economic collapse explained", "how billionaires avoid taxes", "silent depression economy", "passive income trap"],
      de: ["wirtschaftskrise erklärt", "wie milliardäre steuern sparen", "finanzielle freiheit wahrheit"],
      fr: ["crise économique explication", "comment les riches évitent impôts"],
      es: ["colapso económico explicado", "la trampa de la clase media"],
      ja: ["経済崩壊 解説", "富裕層 節税 カラクリ"],
      ko: ["경제 위기 이유", "부자들이 세금 안내는 이유"],
    },
    keywordsForDetection: [
      "finance", "money", "economy", "billionaire", "tax", "stock", "invest", "wealth", "inflation", "bank", "recession", "debt", "dollar", "crypto",
    ],
  },
  {
    id: "business_docu",
    name: "Business Rise & Fall Documentaries",
    viLabel: "Phim tài liệu Thương trường (Rise & Fall)",
    baseRpmRange: [13, 24],
    defaultDuration: "documentary",
    facelessFormat: "Motion Graphics kiểu MagnatesMedia + Tư liệu báo chí",
    demonetizationRisk: "low",
    riskNoteVi: "Rất an toàn AdSense, nhà quảng cáo B2B/SaaS trả CPM cực cao.",
    seedsByLanguage: {
      en: ["the rise and fall of", "evil company documentary", "biggest corporate fraud", "how this CEO destroyed"],
      de: ["aufstieg und fall unternehmen", "größter finanzskandal doku"],
      fr: ["ascension et chute entreprise", "scandale industriel documentaire"],
      es: ["el ascenso y caída de empresa", "fraude corporativo documental"],
      ja: ["大企業 没落 理由", "倒産 歴史 解説"],
      ko: ["대기업 몰락 이유", "역대급 사기 사건 다큐"],
    },
    keywordsForDetection: [
      "company", "corporate", "ceo", "rise and fall", "bankrupt", "monopoly", "brand", "startup", "scandal", "business", "empire",
    ],
  },
  {
    id: "ai_future_tech",
    name: "AI, SaaS & Future Tech",
    viLabel: "AI, Công nghệ & Tương lai",
    baseRpmRange: [12, 22],
    defaultDuration: "midroll",
    facelessFormat: "Screen recording + Sơ đồ trực quan + Demo thực tế",
    demonetizationRisk: "low",
    riskNoteVi: "An toàn cao, dễ kiếm thêm tiền từ Affiliate phần mềm AI.",
    seedsByLanguage: {
      en: ["ai agents replacing jobs", "dead internet theory explained", "open source ai breakthrough", "dark side of silicon valley"],
      de: ["künstliche intelligenz zukunft", "ki revolution erklärt"],
      fr: ["intelligence artificielle danger", "futur technologie documentaire"],
      es: ["inteligencia artificial futuro", "teoría del internet muerto"],
      ja: ["AI 仕事 奪われる", "最新AI 解説"],
      ko: ["인공지능 미래 일자리", "실리콘밸리 충격 진실"],
    },
    keywordsForDetection: [
      "ai", "artificial intelligence", "software", "tech", "robot", "chatgpt", "algorithm", "silicon valley", "quantum", "cyber", "apple", "nvidia",
    ],
  },
  {
    id: "longevity_health",
    name: "Senior Health, Longevity & Biohacking",
    viLabel: "Sức khỏe tuổi già & Trường thọ (Khán giả 50+)",
    baseRpmRange: [11, 20],
    defaultDuration: "midroll",
    facelessFormat: "Minh họa y khoa 3D/AI sạch + Giọng đọc rõ, chậm rãi",
    demonetizationRisk: "medium",
    riskNoteVi: "Tránh hứa hẹn chữa khỏi bệnh nan y; luôn trích dẫn nguồn nghiên cứu khoa học.",
    seedsByLanguage: {
      en: ["foods that destroy kidneys after 60", "autophagy fasting benefits", "signs of vitamin b12 deficiency", "longevity habits science"],
      de: ["gesundheit ab 60 ernährung", "vitaminmangel symptome erklärt"],
      fr: ["santé après 60 ans", "aliments longévité science"],
      es: ["salud después de los 60", "hábitos de longevidad"],
      ja: ["60代 健康 食事", "長寿 習慣 科学"],
      ko: ["60대 건강 습관", "노화 방지 음식 과학"],
    },
    keywordsForDetection: [
      "health", "longevity", "doctor", "vitamin", "sleep", "brain", "aging", "after 60", "fasting", "kidney", "heart", "nutrition", "gut",
    ],
  },
  {
    id: "ancient_history",
    name: "Forgotten History & Sleep History",
    viLabel: "Lịch sử cổ đại & Kể chuyện lịch sử dài",
    baseRpmRange: [7, 14],
    defaultDuration: "documentary",
    facelessFormat: "Ảnh AI Art phong cách sơn dầu cổ điển + Bản đồ + Ambient sound",
    demonetizationRisk: "low",
    riskNoteVi: "Hạn chế hình ảnh máu me hoặc chủ đề Thế chiến nhạy cảm ở 30s đầu.",
    seedsByLanguage: {
      en: ["daily life in ancient rome", "forgotten civilizations documentary", "boring history for sleep", "surviving medieval winter"],
      de: ["alltag im alten rom doku", "vergessene zivilisationen"],
      fr: ["vie quotidienne rome antique", "civilisations oubliées documentaire"],
      es: ["vida cotidiana en la antigua roma", "civilizaciones olvidadas"],
      ja: ["古代ローマ 生活 解説", "消えた古代文明"],
      ko: ["고대 로마 일상 다큐", "사라진 고대 문명"],
    },
    keywordsForDetection: [
      "ancient", "history", "medieval", "empire", "roman", "civilization", "century", "dynasty", "archaeology", "pharaoh", "viking",
    ],
  },
  {
    id: "stoicism_psychology",
    name: "Dark Psychology, Stoicism & Philosophy",
    viLabel: "Tâm lý học, Khắc kỷ (Stoicism) & Triết học",
    baseRpmRange: [8, 15],
    defaultDuration: "midroll",
    facelessFormat: "Tranh tối giản / Tượng cổ điển / 2D Sketch kiểu Carl Jung",
    demonetizationRisk: "low",
    riskNoteVi: "Tránh từ ngữ tự hại trên tiêu đề; tập trung góc độ phát triển bản thân.",
    seedsByLanguage: {
      en: ["carl jung shadow work explained", "stoic habits to stay calm", "machiavelli psychology lessons", "signs of covert manipulation"],
      de: ["carl jung psychologie erklärt", "stoizismus im alltag"],
      fr: ["psychologie carl jung", "philosophie stoïcienne"],
      es: ["psicología oscura carl jung", "estoicismo hábitos"],
      ja: ["ユング 心理学 解説", "ストア派 哲学"],
      ko: ["칼 융 심리학 해설", "스토아 철학 습관"],
    },
    keywordsForDetection: [
      "psychology", "stoic", "stoicism", "jung", "philosophy", "mindset", "narcissist", "manipulation", "ego", "dopamine", "loneliness",
    ],
  },
  {
    id: "geopolitics_maps",
    name: "Geopolitics, Maps & Mega Projects",
    viLabel: "Địa chính trị, Bản đồ & Siêu công trình",
    baseRpmRange: [9, 16],
    defaultDuration: "midroll",
    facelessFormat: "3D Map Animation (GeoLayers / Mapbox) + Infographic số liệu",
    demonetizationRisk: "medium",
    riskNoteVi: "Tập trung vào địa lý, kinh tế, hạ tầng thay vì cảnh xung đột quân sự trực diện.",
    seedsByLanguage: {
      en: ["why nobody lives in this part of", "trillion dollar mega project failing", "geography problem explained", "chokepoints of global trade"],
      de: ["geopolitik karte erklärt", "megaprojekt gescheitert"],
      fr: ["géopolitique carte explication", "mégaprojet impossible"],
      es: ["geopolítica mapa explicado", "megaproyecto fracasado"],
      ja: ["地政学 地図 解説", "巨大プロジェクト 失敗"],
      ko: ["지정학 지도 해설", "초대형 프로젝트 실패 이유"],
    },
    keywordsForDetection: [
      "geography", "geopolitics", "border", "canal", "mega project", "island", "country", "continent", "population", "trade route", "map",
    ],
  },
  {
    id: "mystery_crime",
    name: "Unsolved Mysteries & Internet Lore",
    viLabel: "Bí ẩn chưa lời giải & Internet Lore",
    baseRpmRange: [7, 13],
    defaultDuration: "documentary",
    facelessFormat: "Tư liệu lưu trữ + Giao diện hồ sơ điều tra + Nhạc nền suspense",
    demonetizationRisk: "high",
    riskNoteVi: "Cẩn thận vàng tiền (Limited Ads): làm mờ chi tiết bạo lực, né từ khóa 'murder/gore' ở 60s đầu và tiêu đề.",
    seedsByLanguage: {
      en: ["unsolved disappearance mystery", "disturbing internet mysteries", "lost media found documentary", "strange national park disappearances"],
      de: ["ungelöste kriminalfälle doku", "mysteriöse vermisstenfälle"],
      fr: ["mystères non résolus documentaire", "disparition inexpliquée"],
      es: ["misterios sin resolver documental", "desapariciones inexplicables"],
      ja: ["未解決事件 解説", "ネットの闇 ミステリー"],
      ko: ["미제사건 다큐", "소름돋는 미스터리 실화"],
    },
    keywordsForDetection: [
      "mystery", "unsolved", "disappearance", "missing", "detective", "crime", "case", "creepy", "iceberg", "forest", "expedition",
    ],
  },
  {
    id: "space_science",
    name: "Space, Astrophysics & Deep Science",
    viLabel: "Vũ trụ, Vật lý thiên văn & Khoa học",
    baseRpmRange: [8, 15],
    defaultDuration: "documentary",
    facelessFormat: "Space Engine 3D footage + Hình NASA + Âm thanh điện ảnh",
    demonetizationRisk: "low",
    riskNoteVi: "100% an toàn thương hiệu (Brand-safe), video 'Space for sleep' cày giờ xem cực khủng.",
    seedsByLanguage: {
      en: ["terrifying space facts for sleep", "james webb telescope discovery", "journey to the edge of universe", "fermi paradox explained"],
      de: ["universum doku zum einschlafen", "james webb teleskop entdeckung"],
      fr: ["mystères de l'univers documentaire", "paradoxe de fermi"],
      es: ["documental del universo para dormir", "paradoja de fermi"],
      ja: ["宇宙 謎 解説", "ジェイムズウェッブ 発見"],
      ko: ["우주 다큐 수면", "제임스 웹 망원경 발견"],
    },
    keywordsForDetection: [
      "space", "universe", "galaxy", "planet", "nasa", "telescope", "black hole", "physics", "astronomy", "orbit", "mars",
    ],
  },
];

export function classifyDurationTier(
  seconds: number
): Exclude<DurationTier, "all"> {
  if (seconds <= 180) return "shorts";
  if (seconds < 480) return "short_form";
  if (seconds <= 1200) return "midroll";
  return "documentary";
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function detectNicheAndRpm(
  text: string,
  country: CountryCode,
  durationSeconds = 600
): {
  nicheId: string;
  nicheVi: string;
  estimatedRpm: number;
  demonetizationRisk: "low" | "medium" | "high";
} {
  const normalized = text.toLowerCase();
  let matchedPreset: NichePreset | null = null;
  let bestHits = 0;

  for (const preset of NICHE_PRESETS) {
    let hits = 0;
    for (const kw of preset.keywordsForDetection) {
      if (normalized.includes(kw)) hits += 1;
    }
    if (hits > bestHits) {
      bestHits = hits;
      matchedPreset = preset;
    }
  }

  const market = MARKETS[country] ?? MARKETS.US;
  const tier = classifyDurationTier(durationSeconds);
  const tierObj =
    DURATION_TIERS.find((d) => d.id === tier) ?? DURATION_TIERS[3];

  const baseMidRpm = matchedPreset
    ? (matchedPreset.baseRpmRange[0] + matchedPreset.baseRpmRange[1]) / 2
    : 8.5;

  // Risk checks for sensitive keywords
  let risk: "low" | "medium" | "high" = matchedPreset
    ? matchedPreset.demonetizationRisk
    : "low";
  if (
    /\b(murder|killed|suicide|blood|terrorist|massacre|cartel|torture|gore|war crime)\b/i.test(
      normalized
    )
  ) {
    risk = "high";
  } else if (
    /\b(crime|war|disease|cancer|cure|crash|scam|fraud|collapse)\b/i.test(
      normalized
    ) &&
    risk === "low"
  ) {
    risk = "medium";
  }

  const rawRpm = baseMidRpm * market.rpmMultiplier * tierObj.rpmFactor;
  const estimatedRpm = Math.max(0.12, Math.round(rawRpm * 100) / 100);

  return {
    nicheId: matchedPreset?.id ?? "general_faceless",
    nicheVi: matchedPreset?.viLabel ?? "Kiến thức / Kể chuyện tổng hợp",
    estimatedRpm,
    demonetizationRisk: risk,
  };
}
