import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Brand constants fixed on server
const LUNA_BRAND = {
  name: 'LUNA NAIL and HAIR',
  website: 'https://luna-spa-five.vercel.app/',
  allowedHost: 'luna-spa-five.vercel.app',
  address: 'Căn BE1.01S01, Dự án KĐT Gia Lâm, VinHomes Ocean Park 1, xã Gia Lâm, Hà Nội',
  hotline: '091 574 2269',
  zaloUrl: 'https://zalo.me/0915742269',
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Chưa cấu hình biến môi trường GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.'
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

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('gemini_api_key')) {
    return { status: 500, message: raw };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message:
        'API Key Gemini không hợp lệ hoặc thiếu quyền truy cập. Vui lòng kiểm tra lại GEMINI_API_KEY trong Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Đã chạm giới hạn lượt gọi API Gemini (429 Quota). Vui lòng thử lại sau ít phút hoặc nâng cấp gói API Key.',
    };
  }
  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      status: 404,
      message: `Mô hình AI tạm thời không khả dụng với API Key hiện tại (${raw}).`,
    };
  }
  return {
    status: 500,
    message: `Lỗi kết nối Gemini API: ${raw}`,
  };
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
  // Cap single base64 image around 4MB raw (~5.5M chars)
  if (data.length > 5_500_000) return null;
  return { mimeType, data };
}

async function runWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const retryable = msg.includes('503') || msg.includes('500') || msg.includes('overloaded') || msg.includes('timeout');
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: '16mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, brand: LUNA_BRAND.name });
});

// Module A: Sync services & products from luna-spa-five.vercel.app or pasted HTML/text
app.post('/api/sync-catalog', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { sourceUrl, pastedContent } = (req.body ?? {}) as {
      sourceUrl?: string;
      pastedContent?: string;
    };

    const cleanPasted = typeof pastedContent === 'string' ? pastedContent.trim().slice(0, 60_000) : '';
    let collectedText = '';
    let syncMethod = 'google_search_grounding';
    const groundingSources: Array<{ title: string; uri: string }> = [];

    if (cleanPasted.length >= 20) {
      collectedText = stripHtmlToText(cleanPasted).slice(0, 35_000);
      syncMethod = 'pasted_content';
    } else {
      const safeUrl = validateAllowedSyncUrl(sourceUrl);

      // Step 1: Attempt direct SSRF-safe fetch of the official LUNA website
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
        // SPA or fetch timeout — rely on Gemini Search Grounding + URL Context
      }

      // Step 2: Query Gemini with Google Search Grounding & URL Context
      try {
        const researchPrompt = `Hãy tìm kiếm và đọc thông tin thực tế từ website ${safeUrl.toString()} của thương hiệu ${LUNA_BRAND.name} (địa chỉ: ${LUNA_BRAND.address}, hotline: ${LUNA_BRAND.hotline}).
${fetchedSnippet ? `Nội dung HTML thô đọc được từ trang:\n"""\n${fetchedSnippet}\n"""\n` : ''}
Hãy liệt kê đầy đủ và chi tiết tất cả các dịch vụ Làm Nail (sơn gel, đắp bột, nail art, chăm sóc móng tay/chân...), dịch vụ Làm Tóc (cắt tạo kiểu, uốn/nhuộm, phục hồi keratin, gội đầu dưỡng sinh...), và Sản phẩm làm đẹp (dưỡng tóc, tinh dầu, kem dưỡng, chăm sóc móng...) cùng mức giá và chương trình ưu đãi nếu có trên trang web. Trả lời chi tiết bằng tiếng Việt.`;

        const groundedResp = await runWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: researchPrompt,
            config: {
              tools: [{ googleSearch: {} }, { urlContext: {} }],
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
        if (fetchedSnippet && groundingSources.length === 0) {
          groundingSources.push({ title: 'LUNA NAIL and HAIR Official Website', uri: safeUrl.toString() });
        }
        syncMethod = groundingSources.length > 0 ? 'google_search_grounding' : 'url_fetch';
      } catch {
        // Fallback to single googleSearch tool if combined urlContext is unsupported on a specific key
        const searchResp = await runWithRetry(() =>
          ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Tìm và trích xuất toàn bộ danh mục dịch vụ Làm Nail, Làm Tóc và Sản phẩm làm đẹp cùng bảng giá, ưu đãi từ website ${safeUrl.toString()} (${LUNA_BRAND.name} tại Vinhomes Ocean Park 1). ${
              fetchedSnippet ? `Dữ liệu trang:\n${fetchedSnippet}` : ''
            }`,
            config: {
              tools: [{ googleSearch: {} }],
            },
          })
        );
        collectedText = searchResp.text?.trim() || fetchedSnippet;
        const chunks = searchResp.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        for (const chunk of chunks) {
          const uri = chunk.web?.uri;
          if (uri && /^https?:\/\//i.test(uri)) {
            groundingSources.push({
              title: chunk.web?.title || uri,
              uri,
            });
          }
        }
        syncMethod = 'google_search_grounding';
      }
    }

    // Step 3: Structure extracted data into strict JSON catalog across the 3 required categories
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

    const structuredResp = await runWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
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

    const parsed = JSON.parse((structuredResp.text ?? '{}').trim()) as {
      summary?: string;
      items?: Array<{
        name: string;
        category: 'nail' | 'hair' | 'product';
        price: string;
        promo: string;
        description: string;
      }>;
    };

    const items = (parsed.items ?? []).map((item, idx) => ({
      id: `sync-${Date.now()}-${idx}`,
      name: String(item.name || '').trim(),
      category: ['nail', 'hair', 'product'].includes(item.category) ? item.category : 'nail',
      price: String(item.price || 'Liên hệ').trim(),
      promo: String(item.promo || '').trim(),
      description: String(item.description || '').trim(),
      source: syncMethod === 'pasted_content' ? 'Dán từ Web' : 'Đồng bộ Web',
    }));

    res.json({
      summary:
        parsed.summary ||
        `Đã đồng bộ thành công ${items.length} dịch vụ & sản phẩm từ ${LUNA_BRAND.website}.`,
      items,
      sources: groundingSources.slice(0, 6),
      syncMethod,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Module B: Generate Multi-channel Campaign using gemini-2.5-flash Structured JSON Output
app.post('/api/generate-campaign', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { items, goal, videoDuration, customPromo, referenceImages } = (req.body ?? {}) as {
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
      res.status(400).json({ error: 'Vui lòng chọn ít nhất 1 dịch vụ hoặc sản phẩm để tạo chiến dịch.' });
      return;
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
   - \`hashtags\`: Mảng 8-10 hashtag chuẩn SEO địa phương tại Vinhomes Ocean Park, Gia Lâm, Hà Nội và thương hiệu LUNA (ví dụ #LunaNailAndHair #VinhomesOceanPark #NailOceanPark...).

2. **googleAds** (Responsive Search Ads - KIỂM SOÁT ĐỘ DÀI KÝ TỰ TUYỆT ĐỐI NGHIÊM NGẶT):
   - \`headlines\`: Đúng 5 tiêu đề tiếng Việt thuyết phục, chứa từ khóa dịch vụ/Vinhomes Ocean Park/LUNA. **BẮT BUỘC MỖI TIÊU ĐỀ <= 30 KÝ TỰ** (tính cả dấu cách! Hãy đếm thật kỹ trước khi xuất, ưu tiên 20-28 ký tự để không bao giờ vượt 30).
   - \`shortDescriptions\`: Đúng 2 mô tả ngắn tiếng Việt. **BẮT BUỘC MỖI MÔ TẢ <= 60 KÝ TỰ** (ưu tiên 48-58 ký tự).
   - \`longDescriptions\`: Đúng 2 mô tả tiêu chuẩn tiếng Việt có CTA đặt lịch/ưu đãi. **BẮT BUỘC MỖI MÔ TẢ <= 90 KÝ TỰ** (ưu tiên 72-88 ký tự).

3. **videoScript** (TikTok / Instagram Reels / YouTube Shorts - tổng thời lượng ${safeDuration}):
   - \`title\`: Tên concept video.
   - \`totalDuration\`: "${safeDuration}"
   - \`musicMood\`: Gợi ý phong cách nhạc nền sang trọng (VD: Luxury lo-fi piano & acoustic harp, 95 BPM).
   - \`scenes\`: Đúng 4 cảnh theo cấu trúc chuẩn chuyển đổi cao:
     - Cảnh 1: Hook 3s đầu (giữ chân người xem ngay lập tức)
     - Cảnh 2: Trải nghiệm & Cận cảnh kỹ thuật tay nghề tinh xảo
     - Cảnh 3: Kết quả tỏa sáng & cảm xúc tự tin của khách hàng
     - Cảnh 4: Ưu đãi độc quyền & CTA đặt lịch tại LUNA NAIL and HAIR (Vinhomes Ocean Park 1, Zalo 091 574 2269)
   - Mỗi cảnh gồm:
     - \`sceneNumber\`: 1..4
     - \`stage\`: Tên giai đoạn (VD: "Hook 3s đầu", "Trải nghiệm & Cận cảnh kỹ thuật", "Kết quả tỏa sáng", "Ưu đãi & CTA")
     - \`timeRange\`: Khung giây phù hợp tổng thời lượng ${safeDuration} (VD: "00:00 - 00:03", "00:03 - 00:12"...)
     - \`visualDirection\`: Mô tả góc quay, chuyển động máy quay, bối cảnh bằng tiếng Việt.
     - \`vbeeVoiceover\`: **Lời thoại / Voiceover tiếng Việt tối ưu trực tiếp cho Vbee Studio** — sử dụng dấu phẩy (,), dấu chấm (.), ngắt nhịp tự nhiên, câu văn mượt mà truyền cảm, không chứa ký hiệu thừa như ngoặc vuông hay emoji, sẵn sàng copy dán vào Vbee xuất giọng đọc ngay.
     - \`aiVisualPrompt\`: **Prompt Tiếng Anh chi tiết** tối ưu cho Google Flow / Veo / Imagen. BẮT BUỘC mô tả đồng nhất bối cảnh luxury spa & salon, ánh sáng ấm sang trọng, bảng màu chủ đạo **deep emerald jade green (#064E3B) and brushed champagne gold (#D4AF37) on warm ivory travertine stone**, kèm thông số camera (macro/dolly/slow-motion, 8k cinematic editorial lighting).`;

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

    const response = await runWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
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
                    description: 'Đúng 5 tiêu đề, mỗi tiêu đề tối đa 30 ký tự.',
                  },
                  shortDescriptions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Đúng 2 mô tả ngắn, mỗi mô tả tối đa 60 ký tự.',
                  },
                  longDescriptions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Đúng 2 mô tả mở rộng, mỗi mô tả tối đa 90 ký tự.',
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

    const jsonText = (response.text ?? '').trim();
    if (!jsonText) {
      res.status(502).json({ error: 'Gemini không trả về nội dung chiến dịch. Vui lòng thử lại.' });
      return;
    }

    const campaign = JSON.parse(jsonText);
    res.json({
      campaign,
      generatedAt: new Date().toISOString(),
      modelUsed: 'gemini-2.5-flash',
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Module C: Generate Luxury Branded Poster / Visual using gemini-2.5-flash-image or imagen-3.0-generate-002
app.post('/api/generate-poster', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { prompt, aspectRatio, stylePreset, referenceImage, preferredModel } = (req.body ?? {}) as {
      prompt?: string;
      aspectRatio?: string;
      stylePreset?: string;
      referenceImage?: string;
      preferredModel?: 'gemini-2.5-flash-image' | 'imagen-3.0-generate-002';
    };

    const cleanPrompt = String(prompt || '').trim().slice(0, 1500);
    if (!cleanPrompt) {
      res.status(400).json({ error: 'Vui lòng nhập mô tả hình ảnh cần tạo.' });
      return;
    }

    const allowedRatios = ['1:1', '3:4', '4:5', '9:16', '16:9'];
    const safeRatio = allowedRatios.includes(String(aspectRatio)) ? String(aspectRatio) : '3:4';

    const luxuryArtDirection = `Luxury high-end nail and hair spa editorial photography for LUNA NAIL and HAIR. Consistent brand palette: deep emerald jade green (#064E3B), brushed champagne gold (#D4AF37) accents, warm silk ivory (#FAF9F6) travertine marble stone surfaces, soft diffused golden spa lighting, ultra-refined botanical luxury atmosphere, crisp 8k commercial beauty photography. Style direction: ${String(stylePreset || 'Editorial Luxury Campaign').slice(0, 100)}. Avoid messy distorted text or watermark artifacts. Subject: ${cleanPrompt}`;

    const parsedRef = typeof referenceImage === 'string' && referenceImage ? parseDataUrl(referenceImage) : null;

    // Strategy 1: If user explicitly picks imagen-3.0-generate-002 and no reference image is attached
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
          res.json({
            imageDataUrl: `data:image/png;base64,${generated}`,
            modelUsed: 'imagen-3.0-generate-002',
            finalPrompt: luxuryArtDirection,
          });
          return;
        }
      } catch (imagenErr) {
        // Fall through to gemini-2.5-flash-image if imagen-3.0-generate-002 is unavailable on this key
        console.warn('Imagen fallback triggered:', imagenErr instanceof Error ? imagenErr.message : imagenErr);
      }
    }

    // Strategy 2: Default gemini-2.5-flash-image (supports text-to-image AND reference image editing!)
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
      // Secondary fallback to imagen-3.0-generate-002 if gemini-2.5-flash-image fails and no ref image required
      if (!parsedRef) {
        const imagenRatio = safeRatio === '4:5' ? '3:4' : safeRatio;
        const imgRes = await ai.models.generateImages({
          model: 'imagen-3.0-generate-002',
          prompt: luxuryArtDirection,
          config: {
            numberOfImages: 1,
            aspectRatio: imagenRatio,
            outputMimeType: 'image/png',
          },
        });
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
      res.status(502).json({
        error: 'Mô hình AI không trả về dữ liệu hình ảnh. Vui lòng tinh chỉnh mô tả và thử lại.',
      });
      return;
    }

    res.json({
      imageDataUrl,
      modelUsed,
      finalPrompt: luxuryArtDirection,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.resolve(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LUNA AI Marketing & Video Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
