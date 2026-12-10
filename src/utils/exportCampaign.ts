import { LUNA_BRAND } from '../data/brandConfig';
import type { CampaignGoal, CampaignResult, CatalogItem } from '../types/luna';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function buildVbeeFullScript(campaign: CampaignResult): string {
  return campaign.videoScript.scenes
    .map((s) => s.vbeeVoiceover.trim())
    .filter(Boolean)
    .join('\n\n');
}

export function buildFacebookFullPost(campaign: CampaignResult): string {
  const { headline, body, cta, hashtags } = campaign.facebookZalo;
  return [headline, '', body, '', cta, '', hashtags.join(' ')].join('\n');
}

export function exportCampaignAsJson(
  campaign: CampaignResult,
  selectedItems: CatalogItem[],
  goal: CampaignGoal
) {
  const payload = {
    brand: {
      name: LUNA_BRAND.name,
      website: LUNA_BRAND.website,
      address: LUNA_BRAND.address,
      hotline: LUNA_BRAND.hotline,
      zalo: LUNA_BRAND.zaloUrl,
    },
    exportedAt: new Date().toISOString(),
    goal,
    selectedServices: selectedItems.map(({ id, name, category, price, promo, description }) => ({
      id,
      name,
      category,
      price,
      promo,
      description,
    })),
    campaign,
    vbeeReadyVoiceover: buildVbeeFullScript(campaign),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, `LUNA-Campaign-${getDateStamp()}.json`);
}

export function exportCampaignAsTxt(
  campaign: CampaignResult,
  selectedItems: CatalogItem[],
  goal: CampaignGoal
) {
  const lines: string[] = [
    `================================================================`,
    `${LUNA_BRAND.studioName.toUpperCase()}`,
    `Thương hiệu: ${LUNA_BRAND.name}`,
    `Website: ${LUNA_BRAND.website} | Hotline/Zalo: ${LUNA_BRAND.hotline}`,
    `Địa chỉ: ${LUNA_BRAND.address}`,
    `Mục tiêu chiến dịch: ${goal}`,
    `Dịch vụ/Sản phẩm: ${selectedItems.map((i) => `${i.name} (${i.price})`).join(', ')}`,
    `================================================================`,
    ``,
    `1. BÀI ĐĂNG FACEBOOK & ZALO OA`,
    `----------------------------------------------------------------`,
    buildFacebookFullPost(campaign),
    ``,
    `[TIN NHẮN ZALO OA / ZNS NGẮN]`,
    campaign.facebookZalo.zaloBroadcast,
    ``,
    `2. GOOGLE ADS (RESPONSIVE SEARCH ADS)`,
    `----------------------------------------------------------------`,
    `TIÊU ĐỀ (Tối đa 30 ký tự):`,
    ...campaign.googleAds.headlines.map((h, i) => `  ${i + 1}. ${h} (${h.length}/30 ký tự)`),
    ``,
    `MÔ TẢ NGẮN (Tối đa 60 ký tự):`,
    ...campaign.googleAds.shortDescriptions.map((d, i) => `  ${i + 1}. ${d} (${d.length}/60 ký tự)`),
    ``,
    `MÔ TẢ TIÊU CHUẨN (Tối đa 90 ký tự):`,
    ...campaign.googleAds.longDescriptions.map((d, i) => `  ${i + 1}. ${d} (${d.length}/90 ký tự)`),
    ``,
    `3. KỊCH BẢN VIDEO NGẮN (${campaign.videoScript.totalDuration})`,
    `----------------------------------------------------------------`,
    `Tên concept: ${campaign.videoScript.title}`,
    `Nhạc nền gợi ý: ${campaign.videoScript.musicMood}`,
    ``,
    ...campaign.videoScript.scenes.flatMap((scene) => [
      `Cảnh ${scene.sceneNumber} [${scene.timeRange}] — ${scene.stage}`,
      `- Hình ảnh / Góc quay: ${scene.visualDirection}`,
      `- Lời đọc Vbee: ${scene.vbeeVoiceover}`,
      `- AI Visual Prompt (EN): ${scene.aiVisualPrompt}`,
      ``,
    ]),
    `4. LỜI ĐỌC TOÀN BỘ CHUẨN VBEE STUDIO (COPY DÁN NGAY)`,
    `----------------------------------------------------------------`,
    buildVbeeFullScript(campaign),
    ``,
    `-- ${LUNA_BRAND.copyright}`,
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `LUNA-Campaign-${getDateStamp()}.txt`);
}

function escapeCsvCell(value: string): string {
  const safe = String(value ?? '').replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportCampaignAsCsv(
  campaign: CampaignResult,
  selectedItems: CatalogItem[],
  goal: CampaignGoal
) {
  const rows: string[][] = [
    ['Kênh / Phần', 'Hạng mục', 'Thời lượng / Giới hạn', 'Nội dung tiếng Việt / Lời đọc Vbee', 'Prompt AI (EN) / Ghi chú'],
    ['Thông tin chung', 'Thương hiệu', '', LUNA_BRAND.name, `${LUNA_BRAND.website} | Zalo ${LUNA_BRAND.hotline}`],
    ['Thông tin chung', 'Mục tiêu & Dịch vụ', goal, selectedItems.map((i) => i.name).join(' | '), LUNA_BRAND.address],
    ['Facebook / Zalo OA', 'Bài đăng chính', '', buildFacebookFullPost(campaign), campaign.facebookZalo.hashtags.join(' ')],
    ['Zalo OA', 'Tin nhắn nhanh', '', campaign.facebookZalo.zaloBroadcast, LUNA_BRAND.zaloUrl],
  ];

  campaign.googleAds.headlines.forEach((h, i) => {
    rows.push(['Google Ads', `Tiêu đề ${i + 1}`, `${h.length}/30 ký tự`, h, h.length <= 30 ? 'Đạt chuẩn' : 'Vượt giới hạn']);
  });
  campaign.googleAds.shortDescriptions.forEach((d, i) => {
    rows.push(['Google Ads', `Mô tả ngắn ${i + 1}`, `${d.length}/60 ký tự`, d, d.length <= 60 ? 'Đạt chuẩn' : 'Vượt giới hạn']);
  });
  campaign.googleAds.longDescriptions.forEach((d, i) => {
    rows.push(['Google Ads', `Mô tả chuẩn ${i + 1}`, `${d.length}/90 ký tự`, d, d.length <= 90 ? 'Đạt chuẩn' : 'Vượt giới hạn']);
  });

  campaign.videoScript.scenes.forEach((s) => {
    rows.push([
      `Video (${campaign.videoScript.totalDuration})`,
      `Cảnh ${s.sceneNumber}: ${s.stage}`,
      s.timeRange,
      `${s.vbeeVoiceover} [Hình ảnh: ${s.visualDirection}]`,
      s.aiVisualPrompt,
    ]);
  });

  // Add UTF-8 BOM for clean Vietnamese display in Excel
  const csvContent = '\uFEFF' + rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `LUNA-Campaign-${getDateStamp()}.csv`);
}
