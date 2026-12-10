import { GoogleGenAI, Type } from '@google/genai';

export const LUNA_BRAND = {
  name: 'LUNA NAIL and HAIR',
  website: 'https://luna-spa-five.vercel.app/',
  allowedHost: 'luna-spa-five.vercel.app',
  address: 'Căn BE1.01S01, Dự án KĐT Gia Lâm, VinHomes Ocean Park 1, xã Gia Lâm, Hà Nội',
  hotline: '091 574 2269',
  zaloUrl: 'https://zalo.me/0915742269',
};

export interface HandlerResult {
  status: number;
  body: Record<string, unknown>;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Chưa cấu hình biến môi trường GEMINI_API_KEY trên máy chủ (hoặc Vercel Environment Variables). Vui lòng thiết lập GEMINI_API_KEY và triển khai lại.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const TEXT_MODEL_FALLBACK_CHAIN = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'] as const;

export function formatGeminiError(err: unknown, context: 'text' | 'image' = 'text'): HandlerResult {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('gemini_api_key')) {
    return { status: 500, body: { error: raw } };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      body: {
        error:
          'API Key Gemini không hợp lệ hoặc thiếu quyền truy cập. Vui lòng kiểm tra lại GEMINI_API_KEY trong phần Settings > Secrets (hoặc Vercel Environment Variables).',
      },
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    const retryMatch = /retry in\s+(\d+(?:\.\d+)?)s/i.exec(raw);
    const retrySeconds = retryMatch ? Math.ceil(Number(retryMatch[1])) : null;
    const isZeroLimit = lower.includes('limit: 0') || lower.includes('limit:0');

    if (context === 'image' && isZeroLimit) {
      return {
        status: 429,
        body: {
          error:
            'API Key miễn phí hiện có hạn mức tạo ảnh = 0 (limit: 0). Để sử dụng Studio Tạo Ảnh Poster AI, vui lòng gắn API Key đã bật thanh toán (Pay-as-you-go) trong Google AI Studio / Vercel Environment Variables.',
        },
      };
    }

    if (isZeroLimit) {
      return {
        status: 429,
        body: {
          error:
            'API Key hiện tại đang bị giới hạn hạn mức (limit: 0) cho mô hình này trên gói miễn phí. Vui lòng bật Billing (Pay-as-you-go) cho dự án Google Cloud của API Key hoặc tạo API Key mới từ dự án khác.',
        },
      };
    }

    if (retrySeconds) {
      return {
        status: 429,
        body: {
          error: `Đã tạm chạm giới hạn tốc độ gọi API Gemini (429). Vui lòng đợi khoảng ${retrySeconds} giây rồi nhấn thử lại.`,
          retryAfterSeconds: retrySeconds,
        },
      };
    }

    return {
      status: 429,
      body: {
        error:
          'Đã chạm giới hạn lượt gọi trong phút/ngày của API Key Gemini (429 Quota). Vui lòng đợi 30–60 giây rồi thử lại, hoặc nâng cấp gói API Key (Pay-as-you-go) trong Settings > Secrets / Vercel.',
      },
    };
  }
  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      status: 404,
      body: {
        error: `Mô hình AI tạm thời không khả dụng với API Key hiện tại (${raw}).`,
      },
    };
  }
  return {
    status: 500,
    body: {
      error: `Lỗi kết nối Gemini API: ${raw}`,
    },
  };
}

function extractJsonObject<T>(rawText: string | undefined): T {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    throw new Error('Gemini không trả về dữ liệu JSON.');
  }
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('Dữ liệu phản hồi từ Gemini không đúng cấu trúc JSON.');
  }
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function validateAllowedSyncUrl(rawUrl?: string): URL {
  const target = (rawUrl || LUNA_BRAND.website).trim();
  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    throw new Error('URL đồng bộ không hợp lệ.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Chỉ hỗ trợ đồng bộ qua giao thức HTTPS an toàn.');
  }
  if (parsed.hostname !== LUNA_BRAND.allowedHost) {
    throw new Error(`Chỉ cho phép đồng bộ trực tiếp từ tên miền chính thức ${LUNA_BRAND.allowedHost}.`);
  }
  return parsed;
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const data = match[2];
  if (data.length > 5_500_000) return null;
  return { mimeType, data };
}

function isQuotaError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return msg.includes('429') || msg.includes('resource_exhausted') || msg.includes('quota');
}

function isTransientError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return msg.includes('503') || msg.includes('500') || msg.includes('overloaded') || msg.includes('timeout');
}

async function runWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (!isTransientError(err) || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function runWithTextModelFallback<T>(
  runner: (model: string) => Promise<T>
): Promise<{ result: T; modelUsed: string }> {
  let lastError: unknown;
  for (let i = 0; i < TEXT_MODEL_FALLBACK_CHAIN.length; i++) {
    const model = TEXT_MODEL_FALLBACK_CHAIN[i];
    try {
      const result = await runWithRetry(() => runner(model), 1);
      return { result, modelUsed: model };
    } catch (err) {
      lastError = err;
      const shouldFallback = isQuotaError(err) || isTransientError(err);
      if (!shouldFallback || i === TEXT_MODEL_FALLBACK_CHAIN.length - 1) {
        throw err;
      }
      // Brief pause before falling back to alternate quota pool (gemini-2.5-flash-lite)
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  throw lastError;
}

export async function syncCatalogHandler(payload: unknown): Promise<HandlerResult> {
  try {
    const ai = getGeminiClient();
    const { sourceUrl, pastedContent } = (payload ?? {}) as {
      sourceUrl?: string;
      pastedContent?: string;
    };

    const cleanPasted = typeof pastedContent === 'string' ? pastedContent.trim().slice(0, 60_000) : '';
    let collectedText = '';
    let syncMethod = 'url_fetch';
    const groundingSources: Array<{ title: string; uri: string }> = [];

    if (cleanPasted.length >= 20) {
      // Single-call fast path: user pasted HTML/Text directly
      collectedText = stripHtmlToText(cleanPasted).slice(0, 35_000);
      syncMethod = 'pasted_content';
    } else {
      const safeUrl = validateAllowedSyncUrl(sourceUrl);

      // Step 1: Direct SSRF-safe fetch of the official LUNA website (uses 0 Gemini quota!)
      let fetchedSnippet = '';
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        const pageRes = await fetch(safeUrl.toString(), {
          signal: controller.signal,
          headers: {
            'User-Agent': 'LunaMarketingStudio/1.0',
            Accept: 'text/html,application/xhtml+xml,text/plain',
          },
          redirect: 'error',
        });
        clearTimeout(timer);
        if (pageRes.ok) {
          const html = await pageRes.text();
          fetchedSnippet = stripHtmlToText(html).slice(0, 18_000);
        }
      } catch {
        // SPA or network timeout — fall back to Search Grounding below
      }

      // If direct HTML fetch already yielded rich page text (>= 220 chars), skip extra grounding call to save 50%+ API quota!
      if (fetchedSnippet.length >= 220) {
        collectedText = fetchedSnippet;
        groundingSources.push({ title: 'LUNA NAIL and HAIR Official Website', uri: safeUrl.toString() });
        syncMethod = 'url_fetch';
      } else {
        // Single Search Grounding call (with model fallback to avoid 429)
        const { result: groundedResp } = await runWithTextModelFallback((model) =>
          ai.models.generateContent({
            model,
            contents: `Tìm kiếm và liệt kê toàn bộ dịch vụ Làm Nail, Làm Tóc, Sản phẩm làm đẹp, mức giá và ưu đãi từ website ${safeUrl.toString()} của ${LUNA_BRAND.name} (${LUNA_BRAND.address}, hotline ${LUNA_BRAND.hotline}). ${
              fetchedSnippet ? `Nội dung trang:\n${fetchedSnippet}` : ''
            }`,
            config: {
              tools: [{ googleSearch: {} }],
            },
          })
        );

        collectedText = groundedResp.text?.trim() || fetchedSnippet;
        const chunks = groundedResp.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        for (const chunk of chunks) {
          const uri = chunk.web?.uri;
          if (uri && /^https?:\/\//i.test(uri)) {
            groundingSources.push({
              title: chunk.web?.title || uri,
              uri,
            });
          }
        }
        if (groundingSources.length === 0) {
          groundingSources.push({ title: 'LUNA NAIL and HAIR Official Website', uri: safeUrl.toString() });
        }
        syncMethod = 'google_search_grounding';
      }
    }

    const structPrompt = `Bạn là chuyên gia dữ liệu cho thẩm mỹ viện cao cấp ${LUNA_BRAND.name} (${LUNA_BRAND.website}).
Dựa trên nguồn dữ liệu sau, hãy chuẩn hóa thành danh mục dịch vụ và sản phẩm gồm đủ 3 nhóm:
- "nail": Dịch vụ Làm Nail (sơn gel, đắp bột, nail art, chăm sóc móng tay/chân...)
- "hair": Dịch vụ Làm Tóc (cắt tạo kiểu, uốn/nhuộm, phục hồi keratin, gội đầu dưỡng sinh...)
- "product": Sản phẩm làm đẹp (dưỡng tóc, tinh dầu, kem dưỡng, sản phẩm chăm sóc móng...)

Nguồn dữ liệu thu thập được:
"""
${collectedText || `Website chính thức ${LUNA_BRAND.website} của ${LUNA_BRAND.name} chuyên dịch vụ Nail cao cấp, làm tóc & phục hồi keratin, gội đầu dưỡng sinh và sản phẩm chăm sóc tóc/móng tại Vinhomes Ocean Park 1.`}
"""

Yêu cầu:
- Trả về 9 đến 12 mục chất lượng cao, cân đối đủ 3 danh mục (nail, hair, product).
- Nếu nguồn dữ liệu có giá cụ thể, giữ nguyên giá chính xác; nếu không ghi giá cụ thể, ghi định dạng tham khảo hợp lý như "Từ 250.000đ" hoặc "Liên hệ tư vấn".
- Mỗi mục gồm: name (tên dịch vụ/sản phẩm tiếng Việt tinh tế), category ("nail" | "hair" | "product"), price (mức giá ngắn gọn), promo (ưu đãi hiện hành nếu có, hoặc chuỗi rỗng), description (mô tả ngắn 1-2 câu làm nổi bật giá trị thẩm mỹ/kỹ thuật).`;

    const { result: structuredResp, modelUsed } = await runWithTextModelFallback((model) =>
      ai.models.generateContent({
        model,
        contents: structPrompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Tóm tắt ngắn 1 câu về dữ liệu đã trích xuất từ website.',
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING, enum: ['nail', 'hair', 'product'] },
                    price: { type: Type.STRING },
                    promo: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ['name', 'category', 'price', 'promo', 'description'],
                },
              },
            },
            required: ['summary', 'items'],
          },
        },
      })
    );

    const parsed = extractJsonObject<{
      summary?: string;
      items?: Array<{
        name: string;
        category: 'nail' | 'hair' | 'product';
        price: string;
        promo: string;
        description: string;
      }>;
    }>(structuredResp.text);

    const items = (parsed.items ?? []).map((item, idx) => ({
      id: `sync-${Date.now()}-${idx}`,
      name: String(item.name || '').trim(),
      category: ['nail', 'hair', 'product'].includes(item.category) ? item.category : 'nail',
      price: String(item.price || 'Liên hệ').trim(),
      promo: String(item.promo || '').trim(),
      description: String(item.description || '').trim(),
      source: syncMethod === 'pasted_content' ? 'Dán từ Web' : 'Đồng bộ Web',
    }));

    return {
      status: 200,
      body: {
        summary:
          parsed.summary ||
          `Đã đồng bộ thành công ${items.length} dịch vụ & sản phẩm từ ${LUNA_BRAND.website}.`,
        items,
        sources: groundingSources.slice(0, 6),
        syncMethod,
        modelUsed,
      },
    };
  } catch (err) {
    return formatGeminiError(err, 'text');
  }
}

export async function generateCampaignHandler(payload: unknown): Promise<HandlerResult> {
  try {
    const ai = getGeminiClient();
    const { items, goal, videoDuration, customPromo, referenceImages } = (payload ?? {}) as {
      items?: Array<{
        name: string;
        category: string;
        price: string;
        promo?: string;
        description?: string;
      }>;
      goal?: string;
      videoDuration?: string;
      customPromo?: string;
      referenceImages?: string[];
    };

    if (!Array.isArray(items) || items.length === 0) {
      return {
        status: 400,
        body: { error: 'Vui lòng chọn ít nhất 1 dịch vụ hoặc sản phẩm để tạo chiến dịch.' },
      };
    }

    const safeItems = items.slice(0, 10).map((it) => ({
      name: String(it.name || '').slice(0, 120),
      category: String(it.category || 'nail').slice(0, 30),
      price: String(it.price || '').slice(0, 60),
      promo: String(it.promo || '').slice(0, 140),
      description: String(it.description || '').slice(0, 300),
    }));

    const safeGoal = String(goal || 'Khuyến mãi khai trương / cuối tuần').slice(0, 120);
    const safeDuration = ['15s', '30s', '45s'].includes(String(videoDuration)) ? String(videoDuration) : '30s';
    const safeCustomPromo = String(customPromo || '').slice(0, 300);

    const itemsSummary = safeItems
      .map(
        (it, i) =>
          `${i + 1}. [${it.category.toUpperCase()}] ${it.name} | Giá: ${it.price}${
            it.promo ? ` | Ưu đãi: ${it.promo}` : ''
          }${it.description ? ` | Mô tả: ${it.description}` : ''}`
      )
      .join('\n');

    const promptText = `Bạn là Giám đốc Sáng tạo & Chuyên gia Performance Marketing cao cấp cho thương hiệu thẩm mỹ viện & salon sang trọng **${LUNA_BRAND.name}**.

THÔNG TIN THƯƠNG HIỆU CỐ ĐỊNH (BẮT BUỘC CHÍNH XÁC 100%):
- Thương hiệu: ${LUNA_BRAND.name}
- Website đặt lịch: ${LUNA_BRAND.website}
- Địa chỉ: ${LUNA_BRAND.address}
- Hotline / Zalo: ${LUNA_BRAND.hotline}
- Định vị thẩm mỹ: Sang trọng, tinh tế, đẳng cấp Luxury Spa & Salon với bảng màu Xanh ngọc lục bảo (Emerald/Jade Green) & Vàng kim (Champagne Gold).

DANH SÁCH DỊCH VỤ / SẢN PHẨM ĐƯỢC CHỌN CHO CHIẾN DỊCH:
${itemsSummary}

MỤC TIÊU CHIẾN DỊCH: ${safeGoal}
THỜI LƯỢNG VIDEO NGẮN MỤC TIÊU: ${safeDuration}
${safeCustomPromo ? `GHI CHÚ ƯU ĐÃI / GÓC ĐỘ NHẤN MẠNH: ${safeCustomPromo}` : ''}
${Array.isArray(referenceImages) && referenceImages.length > 0 ? 'Đính kèm ảnh thực tế của dịch vụ/sản phẩm tại salon. Hãy quan sát chi tiết màu sắc, chất liệu, kỹ thuật trong ảnh để viết nội dung sát thực tế và giàu cảm xúc hơn.' : ''}

HÃY XUẤT ĐỒNG THỜI BỘ NỘI DUNG QUẢNG CÁO ĐA KÊNH THEO ĐÚNG JSON SCHEMA:

1. **facebookZalo**:
   - \`headline\`: Tiêu đề mở đầu bài đăng thu hút, sang trọng (tiếng Việt).
   - \`body\`: Nội dung bài đăng Facebook & Zalo OA tinh tế, giàu cảm xúc, phân đoạn rõ ràng bằng xuống dòng, làm nổi bật dịch vụ/ưu đãi, trải nghiệm thư giãn chuẩn 5 sao tại Vinhomes Ocean Park 1.
   - \`cta\`: Kêu gọi hành động đặt lịch ngay qua Hotline/Zalo **${LUNA_BRAND.hotline}**, website **${LUNA_BRAND.website}** và địa chỉ **${LUNA_BRAND.address}**.
   - \`zaloBroadcast\`: Phiên bản tin nhắn ngắn gọn (3-5 dòng) tối ưu gửi tin Zalo OA / ZNS cho khách hàng.
   - \`hashtags\`: Mảng 8-10 hashtag chuẩn SEO địa phương tại Vinhomes Ocean Park, Gia Lâm, Hà Nội và thương hiệu LUNA.

2. **googleAds** (Responsive Search Ads - KIỂM SOÁT ĐỘ DÀI KÝ TỰ TUYỆT ĐỐI NGHIÊM NGẶT):
   - \`headlines\`: Đúng 5 tiêu đề tiếng Việt thuyết phục, chứa từ khóa dịch vụ/Vinhomes Ocean Park/LUNA. **BẮT BUỘC MỖI TIÊU ĐỀ <= 30 KÝ TỰ** (tính cả dấu cách, ưu tiên 20-28 ký tự).
   - \`shortDescriptions\`: Đúng 2 mô tả ngắn tiếng Việt. **BẮT BUỘC MỖI MÔ TẢ <= 60 KÝ TỰ** (ưu tiên 48-58 ký tự).
   - \`longDescriptions\`: Đúng 2 mô tả tiêu chuẩn tiếng Việt có CTA đặt lịch/ưu đãi. **BẮT BUỘC MỖI MÔ TẢ <= 90 KÝ TỰ** (ưu tiên 72-88 ký tự).

3. **videoScript** (TikTok / Instagram Reels / YouTube Shorts - tổng thời lượng ${safeDuration}):
   - \`title\`: Tên concept video.
   - \`totalDuration\`: "${safeDuration}"
   - \`musicMood\`: Gợi ý phong cách nhạc nền sang trọng.
   - \`scenes\`: Đúng 4 cảnh theo cấu trúc chuẩn chuyển đổi cao:
     - Cảnh 1: Hook 3s đầu
     - Cảnh 2: Trải nghiệm & Cận cảnh kỹ thuật tay nghề tinh xảo
     - Cảnh 3: Kết quả tỏa sáng & cảm xúc tự tin
     - Cảnh 4: Ưu đãi độc quyền & CTA đặt lịch tại LUNA NAIL and HAIR (Vinhomes Ocean Park 1, Zalo 091 574 2269)
   - Mỗi cảnh gồm: sceneNumber, stage, timeRange, visualDirection (tiếng Việt), vbeeVoiceover (tiếng Việt tối ưu dấu phẩy/dấu chấm ngắt nhịp tự nhiên để copy sang Vbee Studio ngay, không chứa ngoặc vuông hay emoji), aiVisualPrompt (Prompt Tiếng Anh chi tiết cho Google Flow / Veo / Imagen với bảng màu deep emerald jade green #064E3B and brushed champagne gold #D4AF37 on warm ivory travertine stone, luxury spa cinematic lighting).`;

    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

    if (Array.isArray(referenceImages)) {
      for (const rawImg of referenceImages.slice(0, 3)) {
        if (typeof rawImg === 'string') {
          const parsedImg = parseDataUrl(rawImg);
          if (parsedImg) {
            parts.push({ inlineData: parsedImg });
          }
        }
      }
    }
    parts.push({ text: promptText });

    const { result: response, modelUsed } = await runWithTextModelFallback((model) =>
      ai.models.generateContent({
        model,
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              facebookZalo: {
                type: Type.OBJECT,
                properties: {
                  headline: { type: Type.STRING },
                  body: { type: Type.STRING },
                  cta: { type: Type.STRING },
                  zaloBroadcast: { type: Type.STRING },
                  hashtags: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['headline', 'body', 'cta', 'zaloBroadcast', 'hashtags'],
              },
              googleAds: {
                type: Type.OBJECT,
                properties: {
                  headlines: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  shortDescriptions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  longDescriptions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['headlines', 'shortDescriptions', 'longDescriptions'],
              },
              videoScript: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  totalDuration: { type: Type.STRING },
                  musicMood: { type: Type.STRING },
                  scenes: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        sceneNumber: { type: Type.INTEGER },
                        stage: { type: Type.STRING },
                        timeRange: { type: Type.STRING },
                        visualDirection: { type: Type.STRING },
                        vbeeVoiceover: { type: Type.STRING },
                        aiVisualPrompt: { type: Type.STRING },
                      },
                      required: [
                        'sceneNumber',
                        'stage',
                        'timeRange',
                        'visualDirection',
                        'vbeeVoiceover',
                        'aiVisualPrompt',
                      ],
                    },
                  },
                },
                required: ['title', 'totalDuration', 'musicMood', 'scenes'],
              },
            },
            required: ['facebookZalo', 'googleAds', 'videoScript'],
          },
        },
      })
    );

    const campaign = extractJsonObject<Record<string, unknown>>(response.text);
    return {
      status: 200,
      body: {
        campaign,
        generatedAt: new Date().toISOString(),
        modelUsed,
      },
    };
  } catch (err) {
    return formatGeminiError(err, 'text');
  }
}

export async function generatePosterHandler(payload: unknown): Promise<HandlerResult> {
  try {
    const ai = getGeminiClient();
    const { prompt, aspectRatio, stylePreset, referenceImage, preferredModel } = (payload ?? {}) as {
      prompt?: string;
      aspectRatio?: string;
      stylePreset?: string;
      referenceImage?: string;
      preferredModel?: 'gemini-2.5-flash-image' | 'imagen-3.0-generate-002';
    };

    const cleanPrompt = String(prompt || '').trim().slice(0, 1500);
    if (!cleanPrompt) {
      return {
        status: 400,
        body: { error: 'Vui lòng nhập mô tả hình ảnh cần tạo.' },
      };
    }

    const allowedRatios = ['1:1', '3:4', '4:5', '9:16', '16:9'];
    const safeRatio = allowedRatios.includes(String(aspectRatio)) ? String(aspectRatio) : '3:4';

    const luxuryArtDirection = `Luxury high-end nail and hair spa editorial photography for LUNA NAIL and HAIR. Consistent brand palette: deep emerald jade green (#064E3B), brushed champagne gold (#D4AF37) accents, warm silk ivory (#FAF9F6) travertine marble stone surfaces, soft diffused golden spa lighting, ultra-refined botanical luxury atmosphere, crisp 8k commercial beauty photography. Style direction: ${String(stylePreset || 'Editorial Luxury Campaign').slice(0, 100)}. Avoid messy distorted text or watermark artifacts. Subject: ${cleanPrompt}`;

    const parsedRef = typeof referenceImage === 'string' && referenceImage ? parseDataUrl(referenceImage) : null;

    if (preferredModel === 'imagen-3.0-generate-002' && !parsedRef) {
      try {
        const imagenRatio = safeRatio === '4:5' ? '3:4' : safeRatio;
        const imgRes = await runWithRetry(() =>
          ai.models.generateImages({
            model: 'imagen-3.0-generate-002',
            prompt: luxuryArtDirection,
            config: {
              numberOfImages: 1,
              aspectRatio: imagenRatio,
              outputMimeType: 'image/png',
            },
          })
        );
        const generated = imgRes.generatedImages?.[0]?.image?.imageBytes;
        if (generated) {
          return {
            status: 200,
            body: {
              imageDataUrl: `data:image/png;base64,${generated}`,
              modelUsed: 'imagen-3.0-generate-002',
              finalPrompt: luxuryArtDirection,
            },
          };
        }
      } catch (imagenErr) {
        console.warn('Imagen fallback triggered:', imagenErr instanceof Error ? imagenErr.message : imagenErr);
      }
    }

    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
    if (parsedRef) {
      parts.push({ inlineData: parsedRef });
      parts.push({
        text: `Using the uploaded real salon photo as visual subject reference, elevate and compose a luxury promotional poster visual. ${luxuryArtDirection}`,
      });
    } else {
      parts.push({ text: luxuryArtDirection });
    }

    let imageDataUrl = '';
    let modelUsed = 'gemini-2.5-flash-image';

    try {
      const response = await runWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: { parts },
          config: {
            imageConfig: {
              aspectRatio: safeRatio,
            },
          },
        })
      );

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if ((part as { thought?: boolean }).thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType || 'image/png';
          imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
          break;
        }
      }
    } catch (flashImgErr) {
      if (!parsedRef && preferredModel !== 'imagen-3.0-generate-002') {
        const imagenRatio = safeRatio === '4:5' ? '3:4' : safeRatio;
        const imgRes = await runWithRetry(() =>
          ai.models.generateImages({
            model: 'imagen-3.0-generate-002',
            prompt: luxuryArtDirection,
            config: {
              numberOfImages: 1,
              aspectRatio: imagenRatio,
              outputMimeType: 'image/png',
            },
          })
        );
        const generated = imgRes.generatedImages?.[0]?.image?.imageBytes;
        if (generated) {
          imageDataUrl = `data:image/png;base64,${generated}`;
          modelUsed = 'imagen-3.0-generate-002';
        } else {
          throw flashImgErr;
        }
      } else {
        throw flashImgErr;
      }
    }

    if (!imageDataUrl) {
      return {
        status: 502,
        body: {
          error: 'Mô hình AI không trả về dữ liệu hình ảnh. Vui lòng tinh chỉnh mô tả và thử lại.',
        },
      };
    }

    return {
      status: 200,
      body: {
        imageDataUrl,
        modelUsed,
        finalPrompt: luxuryArtDirection,
      },
    };
  } catch (err) {
    return formatGeminiError(err, 'image');
  }
}
