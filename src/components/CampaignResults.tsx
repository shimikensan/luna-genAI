import React from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clapperboard,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Mic,
  Sparkles,
} from 'lucide-react';
import { LUNA_BRAND } from '../data/brandConfig';
import type { CampaignResult, GoogleAdsContent } from '../types/luna';
import { buildFacebookFullPost, buildVbeeFullScript } from '../utils/exportCampaign';

interface CampaignResultsProps {
  activeTab: 'facebook' | 'google' | 'video';
  campaign: CampaignResult | null;
  isGenerating: boolean;
  copiedKey: string | null;
  onCopy: (text: string, key: string) => void;
  onUpdateGoogleAds: (next: GoogleAdsContent) => void;
  onUpdateSceneVoiceover: (sceneNumber: number, voiceover: string) => void;
  onSendPromptToPoster: (englishPrompt: string) => void;
  onTriggerGenerate: () => void;
  canGenerate: boolean;
}

const CampaignSkeleton: React.FC = () => (
  <div className="space-y-5 animate-pulse">
    <div className="flex items-center justify-between">
      <div className="space-y-2">
        <div className="h-5 w-52 bg-[#E5E0D5] rounded" />
        <div className="h-3.5 w-80 bg-[#EFECE4] rounded" />
      </div>
      <div className="h-9 w-28 bg-[#E5E0D5] rounded-lg" />
    </div>
    <div className="border border-[#E5E0D5] rounded-xl p-5 space-y-3 bg-[#FAF9F6]/60">
      <div className="h-4 w-3/4 bg-[#E5E0D5] rounded" />
      <div className="h-3.5 w-full bg-[#EFECE4] rounded" />
      <div className="h-3.5 w-11/12 bg-[#EFECE4] rounded" />
      <div className="h-3.5 w-4/5 bg-[#EFECE4] rounded" />
      <div className="h-3.5 w-5/6 bg-[#EFECE4] rounded" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="h-28 border border-[#E5E0D5] rounded-xl bg-[#FAF9F6]/60 p-4 space-y-2.5">
        <div className="h-3.5 w-32 bg-[#E5E0D5] rounded" />
        <div className="h-3 w-full bg-[#EFECE4] rounded" />
        <div className="h-3 w-4/5 bg-[#EFECE4] rounded" />
      </div>
      <div className="h-28 border border-[#E5E0D5] rounded-xl bg-[#FAF9F6]/60 p-4 space-y-2.5">
        <div className="h-3.5 w-32 bg-[#E5E0D5] rounded" />
        <div className="h-3 w-full bg-[#EFECE4] rounded" />
        <div className="h-3 w-3/4 bg-[#EFECE4] rounded" />
      </div>
    </div>
  </div>
);

interface CharCounterProps {
  length: number;
  limit: number;
}

const CharCounter: React.FC<CharCounterProps> = ({ length, limit }) => {
  const valid = length <= limit;
  return (
    <span
      className={`inline-flex items-center gap-1 font-mono tabular-nums text-xs font-medium whitespace-nowrap shrink-0 ${
        valid ? 'text-[#047857]' : 'text-red-700'
      }`}
    >
      {valid ? (
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>
        {length}/{limit}
      </span>
      <span className="font-sans text-[11px]">{valid ? 'Đạt chuẩn' : 'Vượt giới hạn'}</span>
    </span>
  );
};

export const CampaignResults: React.FC<CampaignResultsProps> = ({
  activeTab,
  campaign,
  isGenerating,
  copiedKey,
  onCopy,
  onUpdateGoogleAds,
  onUpdateSceneVoiceover,
  onSendPromptToPoster,
  onTriggerGenerate,
  canGenerate,
}) => {
  if (isGenerating) {
    return <CampaignSkeleton />;
  }

  if (!campaign) {
    return (
      <div className="py-16 px-6 text-center max-w-lg mx-auto space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-[#064E3B]/8 flex items-center justify-center text-[#064E3B]">
          <Sparkles className="w-5 h-5" />
        </div>
        <h3 className="font-editorial text-2xl font-semibold text-[#142620]">
          Sẵn sàng khởi tạo chiến dịch đa kênh cho LUNA
        </h3>
        <p className="text-sm text-[#52665E] leading-relaxed">
          Chọn dịch vụ Làm Nail, Làm Tóc hoặc Sản phẩm ở cột bên trái, xác định mục tiêu chiến dịch và nhấn tạo nội dung. Gemini 2.5 Flash sẽ xuất đồng thời bài đăng Facebook/Zalo OA, bộ mẫu Google Ads chuẩn ký tự và kịch bản Video ngắn chuẩn Vbee Studio.
        </p>
        <div className="pt-2">
          <button
            type="button"
            disabled={!canGenerate}
            onClick={onTriggerGenerate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#064E3B] text-[#FAF9F6] text-xs font-semibold hover:bg-[#047857] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#FDE68A]" />
            <span>Tạo Bộ Nội Dung Quảng Cáo Ngay</span>
          </button>
        </div>
      </div>
    );
  }

  // TAB 1: FACEBOOK & ZALO OA
  if (activeTab === 'facebook') {
    const fullPost = buildFacebookFullPost(campaign);
    const hashtagsStr = campaign.facebookZalo.hashtags.join(' ');

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-2xl font-semibold text-[#142620]">
              Bài đăng Facebook &amp; Zalo OA
            </h3>
            <p className="text-xs text-[#52665E] mt-0.5">
              Tối ưu giọng văn Luxury Salon · Tích hợp sẵn CTA Zalo {LUNA_BRAND.hotline} &amp; SEO Vinhomes Ocean Park
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCopy(fullPost, 'fb-full')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#064E3B] text-[#FAF9F6] text-xs font-medium hover:bg-[#047857] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === 'fb-full' ? (
              <Check className="w-3.5 h-3.5 text-[#FDE68A]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#FDE68A]" />
            )}
            <span>{copiedKey === 'fb-full' ? 'Đã sao chép toàn bài' : 'Copy toàn bộ bài đăng'}</span>
          </button>
        </div>

        {/* Main Post Body */}
        <article className="border border-[#E5E0D5] rounded-xl bg-[#FAF9F6]/60 p-5 space-y-4">
          <div className="pb-3 border-b border-[#E5E0D5]">
            <p className="text-base font-semibold text-[#064E3B] leading-snug">
              {campaign.facebookZalo.headline}
            </p>
          </div>

          <div className="text-sm text-[#142620] whitespace-pre-line leading-relaxed">
            {campaign.facebookZalo.body}
          </div>

          <div className="pt-3 border-t border-[#E5E0D5] text-sm text-[#142620] whitespace-pre-line leading-relaxed font-medium">
            {campaign.facebookZalo.cta}
          </div>

          <div className="pt-3 border-t border-[#E5E0D5] flex flex-wrap items-start justify-between gap-3">
            <p className="text-xs text-[#047857] leading-relaxed flex-1 min-w-[200px]">{hashtagsStr}</p>
            <button
              type="button"
              onClick={() => onCopy(hashtagsStr, 'fb-hashtags')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E5E0D5] bg-white text-xs font-medium text-[#142620] hover:border-[#064E3B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'fb-hashtags' ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'fb-hashtags' ? 'Đã copy' : 'Copy Hashtags'}</span>
            </button>
          </div>
        </article>

        {/* Zalo OA Short Broadcast */}
        <div className="border border-[#E5E0D5] rounded-xl p-5 bg-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[#142620]">Tin nhắn nhanh Zalo OA / ZNS</h4>
              <p className="text-xs text-[#52665E]">Ngắn gọn, tối ưu gửi trực tiếp chăm sóc khách hàng qua Zalo</p>
            </div>
            <button
              type="button"
              onClick={() => onCopy(campaign.facebookZalo.zaloBroadcast, 'zalo-msg')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E5E0D5] text-xs font-medium text-[#142620] hover:border-[#064E3B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'zalo-msg' ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'zalo-msg' ? 'Đã copy' : 'Copy tin Zalo'}</span>
            </button>
          </div>
          <p className="text-sm text-[#142620] whitespace-pre-line leading-relaxed bg-[#FAF9F6] p-3.5 rounded-lg border border-[#E5E0D5]/80">
            {campaign.facebookZalo.zaloBroadcast}
          </p>
        </div>
      </div>
    );
  }

  // TAB 2: GOOGLE ADS (RSA)
  if (activeTab === 'google') {
    const { headlines, shortDescriptions, longDescriptions } = campaign.googleAds;

    const handleHeadlineChange = (index: number, value: string) => {
      const next = [...headlines];
      next[index] = value;
      onUpdateGoogleAds({ ...campaign.googleAds, headlines: next });
    };

    const handleShortDescChange = (index: number, value: string) => {
      const next = [...shortDescriptions];
      next[index] = value;
      onUpdateGoogleAds({ ...campaign.googleAds, shortDescriptions: next });
    };

    const handleLongDescChange = (index: number, value: string) => {
      const next = [...longDescriptions];
      next[index] = value;
      onUpdateGoogleAds({ ...campaign.googleAds, longDescriptions: next });
    };

    const allGoogleAdsText = [
      'TIÊU ĐỀ GOOGLE ADS (<= 30 ký tự):',
      ...headlines.map((h, i) => `${i + 1}. ${h}`),
      '',
      'MÔ TẢ NGẮN (<= 60 ký tự):',
      ...shortDescriptions.map((d, i) => `${i + 1}. ${d}`),
      '',
      'MÔ TẢ TIÊU CHUẨN (<= 90 ký tự):',
      ...longDescriptions.map((d, i) => `${i + 1}. ${d}`),
    ].join('\n');

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-2xl font-semibold text-[#142620]">
              Google Ads (Responsive Search Ads)
            </h3>
            <p className="text-xs text-[#52665E] mt-0.5">
              Chỉnh sửa trực tiếp trên từng dòng để tinh gọn ký tự đạt chuẩn xanh trước khi đưa lên Google Ads
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCopy(allGoogleAdsText, 'gads-all')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#064E3B] text-[#FAF9F6] text-xs font-medium hover:bg-[#047857] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === 'gads-all' ? (
              <Check className="w-3.5 h-3.5 text-[#FDE68A]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#FDE68A]" />
            )}
            <span>{copiedKey === 'gads-all' ? 'Đã copy toàn bộ' : 'Copy toàn bộ Google Ads'}</span>
          </button>
        </div>

        {/* Live Google Search Preview */}
        <div className="border border-[#E5E0D5] rounded-xl p-4 bg-[#FAF9F6]">
          <p className="text-[11px] font-medium text-[#52665E] mb-2">
            Xem trước hiển thị tìm kiếm Google · Được tài trợ
          </p>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#142620]">
              <span className="font-semibold">{LUNA_BRAND.name}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#52665E] truncate">{LUNA_BRAND.website}</span>
            </div>
            <p className="text-base font-medium text-[#1A0DAB] leading-snug">
              {[headlines[0], headlines[1], headlines[2]].filter(Boolean).join(' | ')}
            </p>
            <p className="text-xs text-[#4D5156] leading-relaxed">
              {[longDescriptions[0], shortDescriptions[0]].filter(Boolean).join(' ')}
            </p>
            <p className="text-xs text-[#52665E] pt-0.5">
              {LUNA_BRAND.shortAddress} · Hotline: {LUNA_BRAND.hotline}
            </p>
          </div>
        </div>

        {/* 5 Headlines (<= 30 chars) */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h4 className="text-sm font-semibold text-[#142620]">5 Tiêu đề chính (Tối đa 30 ký tự)</h4>
            <span className="text-xs text-[#52665E] font-mono tabular-nums">
              {headlines.filter((h) => h.length <= 30).length}/{headlines.length} đạt chuẩn
            </span>
          </div>
          <div className="divide-y divide-[#E5E0D5] border border-[#E5E0D5] rounded-xl bg-white overflow-hidden">
            {headlines.map((h, idx) => (
              <div key={`headline-${idx}`} className="p-3 flex flex-wrap sm:flex-nowrap items-center gap-3">
                <span className="text-xs font-mono tabular-nums text-[#52665E] w-6 shrink-0">H{idx + 1}</span>
                <input
                  type="text"
                  value={h}
                  onChange={(e) => handleHeadlineChange(idx, e.target.value)}
                  className={`flex-1 min-w-[180px] text-sm text-[#142620] bg-transparent border-b border-transparent focus:border-[#064E3B] focus:outline-none py-0.5 ${
                    h.length > 30 ? 'text-red-700 font-medium' : ''
                  }`}
                />
                <div className="flex items-center gap-2.5 ml-auto shrink-0">
                  <CharCounter length={h.length} limit={30} />
                  <button
                    type="button"
                    title="Copy tiêu đề"
                    onClick={() => onCopy(h, `gads-h-${idx}`)}
                    className="p-1.5 rounded-md text-[#52665E] hover:text-[#064E3B] hover:bg-[#064E3B]/5 cursor-pointer"
                  >
                    {copiedKey === `gads-h-${idx}` ? (
                      <Check className="w-3.5 h-3.5 text-[#047857]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2 Short Descriptions (<= 60 chars) */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h4 className="text-sm font-semibold text-[#142620]">2 Mô tả ngắn (Tối đa 60 ký tự)</h4>
            <span className="text-xs text-[#52665E] font-mono tabular-nums">
              {shortDescriptions.filter((d) => d.length <= 60).length}/{shortDescriptions.length} đạt chuẩn
            </span>
          </div>
          <div className="divide-y divide-[#E5E0D5] border border-[#E5E0D5] rounded-xl bg-white overflow-hidden">
            {shortDescriptions.map((d, idx) => (
              <div key={`short-desc-${idx}`} className="p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#52665E]">Mô tả ngắn {idx + 1}</span>
                  <div className="flex items-center gap-2.5">
                    <CharCounter length={d.length} limit={60} />
                    <button
                      type="button"
                      onClick={() => onCopy(d, `gads-sd-${idx}`)}
                      className="p-1 rounded text-[#52665E] hover:text-[#064E3B] cursor-pointer"
                    >
                      {copiedKey === `gads-sd-${idx}` ? (
                        <Check className="w-3.5 h-3.5 text-[#047857]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={d}
                  onChange={(e) => handleShortDescChange(idx, e.target.value)}
                  className={`w-full text-sm bg-[#FAF9F6] rounded-md px-3 py-1.5 border focus:outline-none ${
                    d.length > 60
                      ? 'border-red-400 text-red-800'
                      : 'border-[#E5E0D5] text-[#142620] focus:border-[#064E3B]'
                  }`}
                />
              </div>
            ))}
          </div>
        </div>

        {/* 2 Standard Descriptions (<= 90 chars) */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h4 className="text-sm font-semibold text-[#142620]">2 Mô tả mở rộng (Tối đa 90 ký tự)</h4>
            <span className="text-xs text-[#52665E] font-mono tabular-nums">
              {longDescriptions.filter((d) => d.length <= 90).length}/{longDescriptions.length} đạt chuẩn
            </span>
          </div>
          <div className="divide-y divide-[#E5E0D5] border border-[#E5E0D5] rounded-xl bg-white overflow-hidden">
            {longDescriptions.map((d, idx) => (
              <div key={`long-desc-${idx}`} className="p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#52665E]">Mô tả tiêu chuẩn {idx + 1}</span>
                  <div className="flex items-center gap-2.5">
                    <CharCounter length={d.length} limit={90} />
                    <button
                      type="button"
                      onClick={() => onCopy(d, `gads-ld-${idx}`)}
                      className="p-1 rounded text-[#52665E] hover:text-[#064E3B] cursor-pointer"
                    >
                      {copiedKey === `gads-ld-${idx}` ? (
                        <Check className="w-3.5 h-3.5 text-[#047857]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={d}
                  onChange={(e) => handleLongDescChange(idx, e.target.value)}
                  className={`w-full text-sm bg-[#FAF9F6] rounded-md px-3 py-1.5 border focus:outline-none ${
                    d.length > 90
                      ? 'border-red-400 text-red-800'
                      : 'border-[#E5E0D5] text-[#142620] focus:border-[#064E3B]'
                  }`}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // TAB 3: VIDEO SCRIPT & VBEE VOICEOVER
  const fullVbeeScript = buildVbeeFullScript(campaign);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-editorial text-2xl font-semibold text-[#142620]">
            {campaign.videoScript.title}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#52665E]">
            <span className="font-mono tabular-nums font-medium text-[#064E3B]">
              Thời lượng {campaign.videoScript.totalDuration}
            </span>
            <span aria-hidden="true">·</span>
            <span>TikTok / Reels / YouTube Shorts</span>
            <span aria-hidden="true">·</span>
            <span>Nhạc nền: {campaign.videoScript.musicMood}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onCopy(fullVbeeScript, 'vbee-full')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#064E3B] text-[#FAF9F6] text-xs font-medium hover:bg-[#047857] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {copiedKey === 'vbee-full' ? (
            <Check className="w-3.5 h-3.5 text-[#FDE68A]" />
          ) : (
            <Mic className="w-3.5 h-3.5 text-[#FDE68A]" />
          )}
          <span>{copiedKey === 'vbee-full' ? 'Đã copy lời đọc Vbee' : 'Copy toàn bộ lời đọc Vbee'}</span>
        </button>
      </div>

      {/* Scene Timeline Table */}
      <div className="border border-[#E5E0D5] rounded-xl overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF9F6] border-b border-[#E5E0D5] text-xs font-semibold text-[#52665E]">
                <th className="py-3 px-4 w-[18%]">Cảnh &amp; Khung giây</th>
                <th className="py-3 px-4 w-[41%]">Lời thoại / Voiceover (Chuẩn Vbee)</th>
                <th className="py-3 px-4 w-[41%]">Prompt AI Tiếng Anh (Flow / Veo / Imagen)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5] align-top">
              {campaign.videoScript.scenes.map((scene) => (
                <tr key={scene.sceneNumber} className="hover:bg-[#FAF9F6]/50 transition-colors">
                  {/* Column 1: Time & Visual Direction */}
                  <td className="p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#064E3B]">
                      <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                      <span>Cảnh {scene.sceneNumber}</span>
                    </div>
                    <p className="text-xs font-semibold text-[#142620] leading-snug">{scene.stage}</p>
                    <p className="font-mono tabular-nums text-[11px] text-[#9A7418] font-medium">
                      {scene.timeRange}
                    </p>
                    <p className="text-xs text-[#52665E] leading-relaxed pt-1">
                      {scene.visualDirection}
                    </p>
                  </td>

                  {/* Column 2: Vbee-Ready Voiceover */}
                  <td className="p-4 space-y-2">
                    <textarea
                      rows={5}
                      value={scene.vbeeVoiceover}
                      onChange={(e) => onUpdateSceneVoiceover(scene.sceneNumber, e.target.value)}
                      className="w-full rounded-lg border border-[#E5E0D5] bg-[#FAF9F6] px-3 py-2 text-xs text-[#142620] leading-relaxed focus:outline-none focus:border-[#064E3B]"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#52665E]">Đã tối ưu dấu ngắt nghỉ Vbee</span>
                      <button
                        type="button"
                        onClick={() => onCopy(scene.vbeeVoiceover, `vbee-${scene.sceneNumber}`)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] hover:text-[#047857] cursor-pointer whitespace-nowrap"
                      >
                        {copiedKey === `vbee-${scene.sceneNumber}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === `vbee-${scene.sceneNumber}` ? 'Đã copy' : 'Copy lời đọc'}</span>
                      </button>
                    </div>
                  </td>

                  {/* Column 3: English AI Visual Prompt */}
                  <td className="p-4 space-y-2">
                    <div className="rounded-lg border border-[#E5E0D5] bg-[#142620]/[0.03] px-3 py-2.5 text-xs text-[#142620] font-mono leading-relaxed">
                      {scene.aiVisualPrompt}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSendPromptToPoster(scene.aiVisualPrompt)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#9A7418] hover:text-[#064E3B] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Tạo ảnh Poster</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCopy(scene.aiVisualPrompt, `prompt-${scene.sceneNumber}`)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] hover:text-[#047857] cursor-pointer whitespace-nowrap"
                      >
                        {copiedKey === `prompt-${scene.sceneNumber}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === `prompt-${scene.sceneNumber}` ? 'Đã copy' : 'Copy Prompt'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Vbee Full Text Block */}
      <div className="border border-[#E5E0D5] rounded-xl p-4 bg-[#FAF9F6] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#142620]">
            Tổng hợp kịch bản đọc liền mạch cho Vbee Studio
          </span>
          <a
            href="https://vbee.vn/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[#064E3B] hover:underline whitespace-nowrap"
          >
            <span>Mở Vbee Studio</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <p className="text-xs text-[#142620] whitespace-pre-line leading-relaxed">{fullVbeeScript}</p>
      </div>
    </div>
  );
};
