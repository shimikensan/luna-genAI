import React, { useState } from 'react';
import {
  Download,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { LUNA_BRAND, POSTER_STYLE_PRESETS } from '../data/brandConfig';
import type { CatalogItem, GeneratedPoster } from '../types/luna';

interface PosterStudioProps {
  selectedItems: CatalogItem[];
  availableRefImages: string[];
  posterPrompt: string;
  onPosterPromptChange: (val: string) => void;
  posters: GeneratedPoster[];
  onGeneratePoster: (options: {
    prompt: string;
    aspectRatio: string;
    stylePreset: string;
    referenceImage?: string;
    preferredModel: 'gemini-2.5-flash-image' | 'imagen-3.0-generate-002';
  }) => Promise<void>;
  isGeneratingPoster: boolean;
}

const ASPECT_RATIOS = [
  { id: '3:4', label: '3:4 Poster' },
  { id: '1:1', label: '1:1 Vuông' },
  { id: '4:5', label: '4:5 Facebook' },
  { id: '9:16', label: '9:16 Reels' },
  { id: '16:9', label: '16:9 Banner' },
] as const;

export const PosterStudio: React.FC<PosterStudioProps> = ({
  selectedItems,
  availableRefImages,
  posterPrompt,
  onPosterPromptChange,
  posters,
  onGeneratePoster,
  isGeneratingPoster,
}) => {
  const [aspectRatio, setAspectRatio] = useState<string>('3:4');
  const [stylePresetId, setStylePresetId] = useState<string>(POSTER_STYLE_PRESETS[0].id);
  const [selectedRefImage, setSelectedRefImage] = useState<string>('');
  const [preferredModel, setPreferredModel] = useState<'gemini-2.5-flash-image' | 'imagen-3.0-generate-002'>(
    'gemini-2.5-flash-image'
  );
  const [includeBrandFrame, setIncludeBrandFrame] = useState<boolean>(true);

  const handleAutoBuildPrompt = () => {
    const names = selectedItems.map((i) => i.name).join(', ') || 'luxury emerald & gold gel nail art and keratin hair care';
    const promo = selectedItems.find((i) => i.promo)?.promo || '';
    const preset = POSTER_STYLE_PRESETS.find((p) => p.id === stylePresetId);
    const composed = `Editorial luxury beauty visual showcasing ${names} at LUNA NAIL and HAIR luxury spa.${
      promo ? ` Refined celebratory elegance inspired by "${promo}".` : ''
    } ${preset?.promptHint || ''}, deep emerald jade green and brushed champagne gold accents, soft natural golden spa illumination, travertine marble pedestal.`;
    onPosterPromptChange(composed);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const preset = POSTER_STYLE_PRESETS.find((p) => p.id === stylePresetId);
    await onGeneratePoster({
      prompt: posterPrompt,
      aspectRatio,
      stylePreset: preset?.promptHint || 'Editorial Luxury Campaign',
      referenceImage: selectedRefImage || undefined,
      preferredModel,
    });
  };

  const downloadPosterPng = (poster: GeneratedPoster, withBrandOverlay: boolean) => {
    if (!withBrandOverlay) {
      const link = document.createElement('a');
      link.href = poster.imageDataUrl;
      link.download = `LUNA-Poster-${poster.id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // Render crisp branded luxury frame overlay on canvas
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || 1024;
      const h = img.naturalHeight || 1280;
      const footerH = Math.round(h * 0.14);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h + footerH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Draw generated artwork
      ctx.drawImage(img, 0, 0, w, h);

      // Emerald luxury bottom band
      ctx.fillStyle = '#064E3B';
      ctx.fillRect(0, h, w, footerH);

      // Champagne gold top accent hairline
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(0, h, w, Math.max(3, Math.round(h * 0.004)));

      // Brand wordmark
      const padX = Math.round(w * 0.055);
      const titleSize = Math.max(22, Math.round(w * 0.036));
      const subSize = Math.max(14, Math.round(w * 0.019));

      ctx.fillStyle = '#FDE68A';
      ctx.font = `600 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
      ctx.textBaseline = 'middle';
      ctx.fillText(LUNA_BRAND.name, padX, h + Math.round(footerH * 0.36));

      ctx.fillStyle = '#FAF9F6';
      ctx.font = `500 ${subSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(
        `Hotline / Zalo: ${LUNA_BRAND.hotline}  ·  ${LUNA_BRAND.shortAddress}`,
        padX,
        h + Math.round(footerH * 0.72)
      );

      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `LUNA-Branded-Poster-${poster.id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    img.src = poster.imageDataUrl;
  };

  return (
    <div id="poster-studio-section" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-editorial text-2xl font-semibold text-[#142620]">
            Studio Tạo Ảnh Poster Quảng Cáo AI
          </h3>
          <p className="text-xs text-[#52665E] mt-0.5">
            Tự động đồng nhất bảng màu Xanh ngọc lục bảo (#064E3B) &amp; Vàng kim (#D4AF37) trên nền đá sáng cao cấp
          </p>
        </div>
        <button
          type="button"
          onClick={handleAutoBuildPrompt}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#064E3B]/25 text-[#064E3B] text-xs font-medium hover:bg-[#064E3B]/5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>Gợi ý Prompt từ dịch vụ đã chọn</span>
        </button>
      </div>

      {/* Controls Form */}
      <form onSubmit={handleSubmit} className="border border-[#E5E0D5] rounded-xl p-5 bg-[#FAF9F6]/60 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="poster-prompt-input" className="block text-xs font-medium text-[#142620]">
            Mô tả hình ảnh Poster (Tiếng Việt hoặc Tiếng Anh)
          </label>
          <textarea
            id="poster-prompt-input"
            rows={3}
            value={posterPrompt}
            onChange={(e) => onPosterPromptChange(e.target.value)}
            placeholder="Ví dụ: Cận cảnh bàn tay làm nail sơn gel xanh ngọc lục bảo đính nhũ vàng champagne đặt trên phiến đá cẩm thạch sáng, ánh sáng spa sang trọng..."
            className="w-full rounded-lg border border-[#E5E0D5] bg-white px-3.5 py-2.5 text-xs text-[#142620] leading-relaxed focus:outline-none focus:border-[#064E3B]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Aspect Ratio */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#52665E]">Tỷ lệ khung hình</span>
            <div className="flex flex-wrap gap-1.5">
              {ASPECT_RATIOS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setAspectRatio(r.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    aspectRatio === r.id
                      ? 'bg-[#064E3B] text-[#FAF9F6]'
                      : 'bg-white border border-[#E5E0D5] text-[#142620] hover:border-[#064E3B]/40'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Style Preset */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#52665E]">Phong cách mỹ thuật</span>
            <div className="flex flex-wrap gap-1.5">
              {POSTER_STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setStylePresetId(preset.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    stylePresetId === preset.id
                      ? 'bg-[#064E3B] text-[#FAF9F6]'
                      : 'bg-white border border-[#E5E0D5] text-[#142620] hover:border-[#064E3B]/40'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Model Selector & Optional Reference Salon Photo */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E5E0D5]">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#52665E]">Mô hình tạo ảnh Gemini</span>
            <div className="inline-flex p-1 bg-[#EFECE4] rounded-lg gap-1">
              <button
                type="button"
                onClick={() => setPreferredModel('gemini-2.5-flash-image')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  preferredModel === 'gemini-2.5-flash-image'
                    ? 'bg-white text-[#064E3B] shadow-xs'
                    : 'text-[#52665E]'
                }`}
              >
                Gemini 2.5 Flash Image
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreferredModel('imagen-3.0-generate-002');
                  setSelectedRefImage('');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  preferredModel === 'imagen-3.0-generate-002'
                    ? 'bg-white text-[#064E3B] shadow-xs'
                    : 'text-[#52665E]'
                }`}
              >
                Imagen 3.0
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#52665E]">
              Ảnh thực tế tham chiếu ({availableRefImages.length} ảnh sẵn có)
            </span>
            {availableRefImages.length === 0 ? (
              <p className="text-xs text-[#52665E]">
                Tải ảnh thực tế tại cột trái để AI kết hợp vào Poster.
              </p>
            ) : (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedRefImage('')}
                  className={`px-2.5 py-1.5 rounded-md text-xs border whitespace-nowrap cursor-pointer ${
                    !selectedRefImage
                      ? 'border-[#064E3B] bg-[#064E3B]/10 text-[#064E3B] font-medium'
                      : 'border-[#E5E0D5] bg-white text-[#52665E]'
                  }`}
                >
                  Không dùng
                </button>
                {availableRefImages.map((src, i) => (
                  <button
                    key={`ref-pick-${i}`}
                    type="button"
                    onClick={() => {
                      setSelectedRefImage(src);
                      setPreferredModel('gemini-2.5-flash-image');
                    }}
                    className={`w-9 h-9 rounded-md overflow-hidden border-2 shrink-0 cursor-pointer ${
                      selectedRefImage === src ? 'border-[#064E3B]' : 'border-transparent'
                    }`}
                  >
                    <img
                      src={src}
                      alt={`Ảnh tham chiếu ${i + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <label className="inline-flex items-center gap-2 text-xs text-[#142620] cursor-pointer">
            <input
              type="checkbox"
              checked={includeBrandFrame}
              onChange={(e) => setIncludeBrandFrame(e.target.checked)}
              className="accent-[#064E3B] w-4 h-4 rounded"
            />
            <span>Kèm chân trang thương hiệu LUNA &amp; Hotline khi tải PNG</span>
          </label>

          <button
            type="submit"
            disabled={isGeneratingPoster || !posterPrompt.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#064E3B] text-[#FAF9F6] text-xs font-semibold hover:bg-[#047857] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isGeneratingPoster ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#FDE68A]" />
                <span>Đang kiến tạo Poster...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#FDE68A]" />
                <span>Tạo Ảnh Poster AI</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Generating Skeleton */}
      {isGeneratingPoster && (
        <div className="border border-[#E5E0D5] rounded-xl p-6 bg-white animate-pulse">
          <div className="aspect-[3/4] max-w-sm mx-auto rounded-lg bg-[#EFECE4] flex items-center justify-center">
            <div className="text-center space-y-2">
              <ImageIcon className="w-8 h-8 text-[#064E3B]/30 mx-auto" />
              <p className="text-xs text-[#52665E]">Đang xử lý ánh sáng Emerald &amp; Gold...</p>
            </div>
          </div>
        </div>
      )}

      {/* Generated Gallery */}
      {posters.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {posters.map((poster) => (
            <figure
              key={poster.id}
              className="border border-[#E5E0D5] rounded-xl overflow-hidden bg-white flex flex-col"
            >
              <div className="bg-[#FAF9F6] relative">
                <img
                  src={poster.imageDataUrl}
                  alt={poster.prompt}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover block"
                />
                {includeBrandFrame && (
                  <div className="bg-[#064E3B] border-t-2 border-[#D4AF37] px-4 py-2.5">
                    <p className="font-editorial text-sm font-semibold text-[#FDE68A] tracking-wide">
                      {LUNA_BRAND.name}
                    </p>
                    <p className="text-[11px] text-[#FAF9F6]/90 truncate">
                      Hotline/Zalo: {LUNA_BRAND.hotline} · {LUNA_BRAND.shortAddress}
                    </p>
                  </div>
                )}
              </div>
              <figcaption className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] text-[#52665E]">
                    <span className="font-mono">{poster.aspectRatio}</span>
                    <span aria-hidden="true">·</span>
                    <span>{poster.modelUsed}</span>
                  </div>
                  <p className="text-xs text-[#142620] line-clamp-2 leading-relaxed">{poster.prompt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadPosterPng(poster, includeBrandFrame)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#064E3B]/30 text-[#064E3B] text-xs font-semibold hover:bg-[#064E3B] hover:text-[#FAF9F6] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{includeBrandFrame ? 'Tải Poster PNG (Kèm Thương Hiệu)' : 'Tải Ảnh Gốc PNG'}</span>
                </button>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        !isGeneratingPoster && (
          <div className="border border-dashed border-[#C9C2B2] rounded-xl p-8 text-center text-xs text-[#52665E]">
            Chưa có Poster AI nào được tạo trong phiên này. Nhấn &ldquo;Gợi ý Prompt từ dịch vụ đã chọn&rdquo; hoặc nhập mô tả ở trên để bắt đầu.
          </div>
        )
      )}
    </div>
  );
};
