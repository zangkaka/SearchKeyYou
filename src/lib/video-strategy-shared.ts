import { detectNicheAndRpm, MARKETS, NICHE_PRESETS } from "./constants";
import type {
  CountryCode,
  KeywordSuggestionItem,
  OutlierVideoResult,
} from "./types";

export interface VideoDirectionPlan {
  id: string;
  angleBadgeVi: string;
  strategyNameVi: string;
  whyThisWorksVi: string;
  suggestedTitleTargetLang: string;
  suggestedTitleVi: string;
  thumbnailTextTargetLang: string;
  thumbnailVisualGuideVi: string;
  targetDurationVi: string;
  estimatedRpm: number;
  hook30sScriptVi: string;
  chaptersVi: string[];
  productionWorkflowVi: {
    visualStyle: string;
    voiceAndPacing: string;
    editingRetentionTip: string;
  };
}

export interface VideoStrategyResponse {
  query: string;
  country: CountryCode;
  marketInsightVi: string;
  winningPatternSummaryVi: string;
  recommendedUploadCadenceVi: string;
  directions: VideoDirectionPlan[];
  generatedBy: "ai" | "smart_instant";
  modelUsed?: string;
}

export interface StrategyRequestInput {
  query: string;
  country: CountryCode;
  outliers?: Array<
    Pick<
      OutlierVideoResult,
      | "title"
      | "outlierMultiplier"
      | "views"
      | "subscribers"
      | "durationSeconds"
      | "channelAgeMonths"
      | "estimatedRpm"
      | "viewsPerDay"
    >
  >;
  keywords?: Array<
    Pick<
      KeywordSuggestionItem,
      | "keyword"
      | "curiosityScore"
      | "seoOpportunityScore"
      | "avgViewsPerDay"
      | "smallChannelRatio"
      | "estimatedRpm"
    >
  >;
  useAi?: boolean;
  forceRefresh?: boolean;
}

export function buildInstantSmartStrategy(
  input: StrategyRequestInput
): VideoStrategyResponse {
  const market = MARKETS[input.country] ?? MARKETS.US;
  const cleanTopic = input.query.trim() || "untold documentary";
  const topOutliers = (input.outliers ?? []).slice(0, 6);
  const topKeywords = (input.keywords ?? []).slice(0, 8);

  const avgDurationSec =
    topOutliers.length > 0
      ? Math.round(
          topOutliers.reduce((acc, v) => acc + (v.durationSeconds || 720), 0) /
            topOutliers.length
        )
      : 840;
  const avgMinutes = Math.max(8, Math.round(avgDurationSec / 60));

  const sampleText = [
    cleanTopic,
    ...topOutliers.map((o) => o.title),
    ...topKeywords.map((k) => k.keyword),
  ].join(" ");

  const nicheInfo = detectNicheAndRpm(
    sampleText,
    input.country,
    avgMinutes * 60
  );
  const preset = NICHE_PRESETS.find((p) => p.id === nicheInfo.nicheId);

  const bestOutlier = topOutliers[0];
  const topKw1 = topKeywords[0]?.keyword ?? cleanTopic;
  const topKw2 = topKeywords[1]?.keyword ?? cleanTopic;

  const lang = market.languageCode;

  const localizedAngles =
    lang === "de"
      ? {
          t1: `Warum niemand über die dunkle Wahrheit von ${cleanTopic} spricht`,
          tb1: "DIE GANZE WAHRHEIT",
          t2: `Wie ein einziger Fehler bei ${topKw1} alles zerstörte (Doku)`,
          tb2: "1 FATALER FEHLER",
          t3: `Die geheime Geschichte von ${topKw2} — ${Math.max(18, avgMinutes + 8)} Minuten Tiefenanalyse`,
          tb3: "99% WISSEN ES NICHT",
        }
      : lang === "fr"
        ? {
            t1: `Pourquoi personne ne parle de la vérité cachée sur ${cleanTopic}`,
            tb1: "VÉRITÉ CACHÉE",
            t2: `Comment une erreur silencieuse a tout changé pour ${topKw1}`,
            tb2: "ERREUR FATALE",
            t3: `L'histoire secrète de ${topKw2} (Documentaire Complet)`,
            tb3: "PERSONNE NE SAVAIT",
          }
        : lang === "es"
          ? {
              t1: `Por qué nadie habla de la oscura verdad detrás de ${cleanTopic}`,
              tb1: "LA VERDAD OCULTA",
              t2: `Cómo un error silencioso en ${topKw1} lo cambió todo`,
              tb2: "1 ERROR FATAL",
              t3: `La historia completa no contada de ${topKw2} (Documental)`,
              tb3: "NADIE LO VIO VENIR",
            }
          : lang === "ja"
            ? {
                t1: `【ゆっくり解説】誰も語らない「${cleanTopic}」の裏に隠された衝撃の真実`,
                tb1: "衝撃の真実",
                t2: `なぜ「${topKw1}」は起きたのか？たった1つの致命的なミス`,
                tb2: "致命的なミス",
                t3: `歴史から消された「${topKw2}」の全貌【長編ドキュメント】`,
                tb3: "99%が知らない",
              }
            : lang === "ko"
              ? {
                  t1: `아무도 말해주지 않는 ${cleanTopic} 뒤에 숨겨진 충격적인 진실`,
                  tb1: "충격적인 진실",
                  t2: `단 하나의 실수가 ${topKw1}의 모든 것을 바꾼 이유 (다큐)`,
                  tb2: "결정적 실수",
                  t3: `역사 속에 가려진 ${topKw2} 심층 분석 다큐멘터리`,
                  tb3: "99%가 모르는 사실",
                }
              : {
                  t1: `Why Nobody Talks About The Dark Reality of ${cleanTopic}`,
                  tb1: "NOBODY KNEW THIS",
                  t2: `How One Quiet Mistake in ${topKw1} Changed Everything`,
                  tb2: "1 FATAL FLAW",
                  t3: `The Complete Untold Story of ${topKw2} (Full Documentary)`,
                  tb3: "THE HIDDEN TRUTH",
                };

  const patternNote = bestOutlier
    ? `Từ ${topOutliers.length} video nổ view vừa tìm được (đỉnh nhất đạt ${bestOutlier.outlierMultiplier}x lượng sub trên kênh ${bestOutlier.channelAgeMonths} tháng tuổi), thời lượng cắn đề xuất mạnh nhất đang rơi vào khoảng ${avgMinutes}–${avgMinutes + 4} phút (bật quảng cáo Mid-roll tối ưu ~$${nicheInfo.estimatedRpm} RPM).`
    : `Từ bộ ${topKeywords.length || 10} từ khóa ngách vừa đào tại ${market.name}, nhóm chủ đề [${nicheInfo.nicheVi}] đang có dư địa lớn cho kênh mới nếu đi theo lối kể chuyện giải mã nguyên nhân gốc rễ (${avgMinutes}–15 phút).`;

  const baseVisual =
    preset?.facelessFormat ??
    "Ảnh AI điện ảnh / Tư liệu B-roll zoom chậm (Ken Burns) + Đồ họa chữ nổi bật + AI Voiceover trầm ấm";

  const directions: VideoDirectionPlan[] = [
    {
      id: "dir-proven-clone",
      angleBadgeVi: "Hướng 1 • Tỷ lệ nổ view cao nhất",
      strategyNameVi: "Bắt sóng công thức Curiosity Gap (Khoảng trống tò mò)",
      whyThisWorksVi: bestOutlier
        ? `Mô phỏng cấu trúc tâm lý từ video đang đạt ${bestOutlier.outlierMultiplier}x Outlier ("${bestOutlier.title.slice(0, 65)}..."), nhưng xoáy sâu vào góc "sự thật ít ai dám nhắc tới" để kéo CTR > 7.5% trên trang chủ.`
        : `Tận dụng tâm lý tò mò về "điều số đông bị che mắt" — công thức giúp kênh nhỏ dưới 5,000 sub dễ vượt mặt kênh lớn tại ${market.code}.`,
      suggestedTitleTargetLang: localizedAngles.t1,
      suggestedTitleVi: `Tại sao không ai nhắc tới thực tế tăm tối đằng sau ${cleanTopic}`,
      thumbnailTextTargetLang: localizedAngles.tb1,
      thumbnailVisualGuideVi:
        "1 chủ thể/nhân vật trung tâm ánh sáng tương phản mạnh trên nền tối than chì, đặt 2–3 chữ lớn màu Trắng/Vàng góc trái, làm mờ nhẹ 1 chi tiết mấu chốt kèm mũi tên đỏ nhỏ.",
      targetDurationVi: `${avgMinutes} – ${avgMinutes + 3} phút (Tối ưu 2–3 điểm Mid-roll Ads)`,
      estimatedRpm: nicheInfo.estimatedRpm,
      hook30sScriptVi: `(0-8s) Mở đầu thẳng bằng một nghịch lý gây sốc về "${cleanTopic}" trái ngược hoàn toàn với những gì 99% người xem vẫn tin. (8-20s) Đưa ra 1 con số hoặc hậu quả thực tế để chứng minh quy mô câu chuyện. (20-35s) Đặt câu hỏi bỏ lửng: "Vậy điều gì thực sự đã diễn ra phía sau cánh cửa đóng kín?" — tuyệt đối không chào hỏi hay giới thiệu logo kênh.`,
      chaptersVi: [
        "Chương 1 (0:00 - 0:40): Cú lừa nhận thức — Đập vỡ suy nghĩ thông thường của khán giả.",
        "Chương 2 (0:40 - 3:20): Bối cảnh & Sự trỗi dậy âm thầm ít người để ý.",
        "Chương 3 (3:20 - 6:50): Bằng chứng/Sự kiện bước ngoặt làm lộ diện bản chất (Điểm chèn Mid-roll #1).",
        "Chương 4 (6:50 - 9:40): Hệ lụy dây chuyền & Ai là người thực sự hưởng lợi (Điểm chèn Mid-roll #2).",
        "Chương 5 (9:40 - Kết): Kết luận đắt giá & Câu hỏi tranh luận kéo bình luận.",
      ],
      productionWorkflowVi: {
        visualStyle: baseVisual,
        voiceAndPacing: `Giọng đọc AI nam trầm tự nhiên (${market.languageName}, tốc độ 145–155 từ/phút), ngắt nhịp 0.4s trước các con số quan trọng.`,
        editingRetentionTip:
          "Đổi khung hình/hiệu ứng âm thanh sfx nhẹ mỗi 4–5 giây trong 90 giây đầu tiên; chèn mini-cliffhanger ngay trước phút 3:15.",
      },
    },
    {
      id: "dir-micro-domino",
      angleBadgeVi: "Hướng 2 • Ngách hẹp ít đụng hàng",
      strategyNameVi: "Hiệu ứng Domino — 'Một sai lầm nhỏ dẫn tới sụp đổ lớn'",
      whyThisWorksVi:
        "Khán giả Âu-Mỹ/Nhật cực kỳ bị cuốn vào mô-típ kể chuyện nhân quả (Micro-trigger -> Macro-consequence). Kênh mới lập rất dễ giữ chân người xem (AVD > 45%) nhờ mạch truyện tuyến tính hồi hộp như phim.",
      suggestedTitleTargetLang: localizedAngles.t2,
      suggestedTitleVi: `Một sai lầm âm thầm trong ${topKw1} đã thay đổi mọi thứ như thế nào`,
      thumbnailTextTargetLang: localizedAngles.tb2,
      thumbnailVisualGuideVi:
        "Chia bố cục Trước / Sau hoặc phóng cận cảnh 1 chi tiết nhỏ nằm giữa vòng tròn sáng đỏ, tạo cảm giác 'chỉ 1 vết nứt nhỏ làm sập cả đế chế'.",
      targetDurationVi: "10 – 14 phút (Storytelling giữ chân phẳng)",
      estimatedRpm: Math.round(nicheInfo.estimatedRpm * 1.08 * 100) / 100,
      hook30sScriptVi: `(0-10s) Bắt đầu tại một thời điểm/địa điểm cực kỳ cụ thể: "Vào một buổi sáng bình thường, một quyết định tưởng như vô hại kéo dài đúng 3 phút đã được thông qua..." (10-25s) Tua nhanh tới hậu quả khổng lồ sau đó. (25-35s) Dẫn ngược người xem quay lại điểm khởi đầu của hiệu ứng domino.`,
      chaptersVi: [
        "Chương 1 (0:00 - 0:45): Khoảnh khắc định mệnh — Chi tiết nhỏ không ai ngờ tới.",
        "Chương 2 (0:45 - 3:45): Thời kỳ hoàng kim & Sự chủ quan chết người.",
        "Chương 3 (3:45 - 7:30): Vết nứt đầu tiên xuất hiện và lan rộng không thể kiểm soát.",
        "Chương 4 (7:30 - 11:00): Cú sụp đổ dây chuyền & Những con số biết nói.",
        "Chương 5 (11:00 - Kết): Bài học cảnh tỉnh còn nguyên giá trị đến hôm nay.",
      ],
      productionWorkflowVi: {
        visualStyle:
          "Kết hợp Timeline năm tháng trên màn hình + Bản đồ / Biểu đồ chuyển động + Tư liệu báo chí được highlight dòng chữ chính.",
        voiceAndPacing:
          "Tông giọng kể chuyện điều tra (Investigative Documentary), nhạc nền dark-ambient tăng dần nhịp trống ở Chương 3.",
        editingRetentionTip:
          "Hiển thị thanh tiến trình câu chuyện (Timeline 1 -> 2 -> 3) trên màn hình để người xem muốn ở lại xem tới mốc cuối cùng.",
      },
    },
    {
      id: "dir-deep-evergreen",
      angleBadgeVi: "Hướng 3 • Tối ưu RPM đỉnh & Phễu Shorts",
      strategyNameVi: "Documentary Dài (> 20 phút) + Cắt 3 Shorts Kéo Phễu",
      whyThisWorksVi:
        "Video dài trên 20 phút được thuật toán YouTube ưu tiên đề xuất buổi tối (khán giả xem trên Smart TV / nghe trước khi ngủ), mang lại RPM cao gấp 1.4–1.7 lần video ngắn, đồng thời cắt được 3 clip Shorts 50s dẫn link trực tiếp về video chính.",
      suggestedTitleTargetLang: localizedAngles.t3,
      suggestedTitleVi: `Toàn bộ câu chuyện chưa từng kể về ${topKw2} (Phim tài liệu trọn bộ)`,
      thumbnailTextTargetLang: localizedAngles.tb3,
      thumbnailVisualGuideVi:
        "Phong cách Poster phim tài liệu Netflix: Khung hình điện ảnh rộng, màu sắc cổ điển sang trọng, chữ tiêu đề ngắn gọn thanh lịch tạo uy tín chuyên sâu.",
      targetDurationVi: "20 – 28 phút + 3 YouTube Shorts (45–58 giây/clip)",
      estimatedRpm: Math.round(nicheInfo.estimatedRpm * 1.32 * 100) / 100,
      hook30sScriptVi: `(0-12s) Mở ra bức tranh toàn cảnh đầy mê hoặc về "${topKw2}", hứa hẹn đây là bản giải mã đầy đủ, sâu sắc và dễ hiểu nhất mà người xem từng tìm thấy. (12-35s) Giới thiệu nhanh 3 bí ẩn lớn nhất sẽ lần lượt được bóc tách trong 20 phút tiếp theo.`,
      chaptersVi: [
        "Phần I (0:00 - 1:00): Lời mở đầu điện ảnh & 3 câu hỏi cốt lõi.",
        "Phần II (1:00 - 6:30): Nguồn gốc sâu xa ít tài liệu phổ thông đề cập.",
        "Phần III (6:30 - 13:00): Những nhân vật & Sự kiện bí ẩn nhất (Cắt làm Shorts #1 & #2).",
        "Phần IV (13:00 - 19:30): Góc nhìn khoa học / kinh tế / tâm lý giải mã toàn bộ bức tranh (Cắt làm Shorts #3).",
        "Phần V (19:30 - 23:00): Di sản để lại & Gợi ý xem tiếp video liên quan trong Playlist kênh.",
      ],
      productionWorkflowVi: {
        visualStyle:
          "Ảnh AI 16:9 độ phân giải cao chuyển cảnh mượt + Nhạc nền trầm dịu không lấn át giọng đọc (tối ưu khán giả đeo tai nghe/Smart TV).",
        voiceAndPacing:
          "Giọng đọc điềm tĩnh, sâu lắng (135–145 từ/phút); đối với 3 clip Shorts cắt ra thì đẩy tốc độ lên 1.12x và thêm phụ đề từng cụm 2–3 từ giữa màn hình.",
        editingRetentionTip:
          "Gắn tính năng 'Related Video' của YouTube Shorts trỏ thẳng vào video 20 phút này để biến lượng view Shorts miễn phí thành doanh thu AdSense video dài.",
      },
    },
  ];

  return {
    query: cleanTopic,
    country: input.country,
    marketInsightVi: `Thị trường ${market.flag} ${market.name} (${market.tierLabel}) trả RPM trung bình khoảng $${nicheInfo.estimatedRpm}/1,000 views cho ngách [${nicheInfo.nicheVi}].`,
    winningPatternSummaryVi: patternNote,
    recommendedUploadCadenceVi:
      "Lộ trình đề xuất cho kênh mới: Đăng đều 2 video dài (10–16 phút) + 3 Shorts cắt phễu mỗi tuần trong 4 tuần đầu để thuật toán YouTube khóa đúng tệp khán giả Tier-1.",
    directions,
    generatedBy: "smart_instant",
  };
}
