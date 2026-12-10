import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  QrCode,
} from 'lucide-react';
import { LUNA_BRAND } from '../data/brandConfig';
import type { CampaignGoal, CampaignResult, CatalogItem } from '../types/luna';
import {
  exportCampaignAsCsv,
  exportCampaignAsJson,
  exportCampaignAsTxt,
} from '../utils/exportCampaign';

interface QrAndExportStudioProps {
  campaign: CampaignResult | null;
  selectedItems: CatalogItem[];
  campaignGoal: CampaignGoal;
}

type QrTargetPreset = 'website' | 'zalo' | 'custom';
type QrCardLayout = 'branded-card' | 'minimal-square';
type QrPalette = 'emerald' | 'obsidian' | 'gold-dark';

const PALETTES: Record<QrPalette, { label: string; dark: string; light: string; cardBg: string; headerBg: string; accent: string; text: string }> = {
  emerald: {
    label: 'Ngọc Lục Bảo & Kem',
    dark: '#064E3B',
    light: '#FAF9F6',
    cardBg: '#FAF9F6',
    headerBg: '#064E3B',
    accent: '#D4AF37',
    text: '#142620',
  },
  obsidian: {
    label: 'Đen Tuyền Tối Giản',
    dark: '#142620',
    light: '#FFFFFF',
    cardBg: '#FFFFFF',
    headerBg: '#142620',
    accent: '#D4AF37',
    text: '#142620',
  },
  'gold-dark': {
    label: 'Nền Ngọc Đậm & Vàng Kim',
    dark: '#FDE68A',
    light: '#064E3B',
    cardBg: '#064E3B',
    headerBg: '#04382A',
    accent: '#D4AF37',
    text: '#FAF9F6',
  },
};

export const QrAndExportStudio: React.FC<QrAndExportStudioProps> = ({
  campaign,
  selectedItems,
  campaignGoal,
}) => {
  const [targetPreset, setTargetPreset] = useState<QrTargetPreset>('website');
  const [customUrl, setCustomUrl] = useState<string>(LUNA_BRAND.website);
  const [ctaLabel, setCtaLabel] = useState<string>('Quét mã để đặt lịch làm đẹp ngay');
  const [layout, setLayout] = useState<QrCardLayout>('branded-card');
  const [paletteKey, setPaletteKey] = useState<QrPalette>('emerald');
  const [qrError, setQrError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const activeUrl =
    targetPreset === 'website'
      ? LUNA_BRAND.website
      : targetPreset === 'zalo'
      ? LUNA_BRAND.zaloUrl
      : customUrl.trim() || LUNA_BRAND.website;

  useEffect(() => {
    let cancelled = false;

    async function renderHighResQr() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const palette = PALETTES[paletteKey];

      try {
        setQrError(null);
        // Generate crisp offscreen QR canvas at 720x720
        const qrCanvas = document.createElement('canvas');
        await QRCode.toCanvas(qrCanvas, activeUrl, {
          width: 720,
          margin: 2,
          errorCorrectionLevel: 'H',
          color: {
            dark: palette.dark,
            light: palette.light,
          },
        });

        if (cancelled) return;

        if (layout === 'minimal-square') {
          canvas.width = 1024;
          canvas.height = 1024;
          ctx.fillStyle = palette.light;
          ctx.fillRect(0, 0, 1024, 1024);

          // Gold frame border
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 8;
          ctx.strokeRect(36, 36, 952, 952);

          // Draw QR centered
          ctx.drawImage(qrCanvas, 132, 132, 760, 760);

          // Center LUNA Monogram Medallion (safe under errorCorrectionLevel H)
          ctx.fillStyle = palette.light;
          ctx.beginPath();
          ctx.arc(512, 512, 68, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 4;
          ctx.stroke();

          ctx.fillStyle = palette.dark;
          ctx.font = '700 34px "Cormorant Garamond", Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('LUNA', 512, 514);
        } else {
          // Branded vertical luxury QR standee card (1024 x 1280)
          canvas.width = 1024;
          canvas.height = 1280;

          // Card background
          ctx.fillStyle = palette.cardBg;
          ctx.fillRect(0, 0, 1024, 1280);

          // Top Brand Banner
          ctx.fillStyle = palette.headerBg;
          ctx.fillRect(0, 0, 1024, 210);

          // Gold accent rule
          ctx.fillStyle = palette.accent;
          ctx.fillRect(0, 210, 1024, 6);

          // Header brand title
          ctx.fillStyle = '#FDE68A';
          ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(LUNA_BRAND.name, 512, 96);

          ctx.fillStyle = '#FAF9F6';
          ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('LUXURY NAIL & HAIR SALON · VINHOMES OCEAN PARK 1', 512, 156);

          // QR Container frame
          const qrSize = 680;
          const qrX = (1024 - qrSize) / 2;
          const qrY = 276;

          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 4;
          ctx.strokeRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36);

          ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

          // Center LUNA Monogram Medallion
          const cx = 512;
          const cy = qrY + qrSize / 2;
          ctx.fillStyle = palette.light;
          ctx.beginPath();
          ctx.arc(cx, cy, 58, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 4;
          ctx.stroke();

          ctx.fillStyle = palette.dark;
          ctx.font = '700 30px "Cormorant Garamond", Georgia, serif';
          ctx.fillText('LUNA', cx, cy + 2);

          // CTA Caption
          ctx.fillStyle = palette.text;
          ctx.font = '600 32px "Cormorant Garamond", Georgia, serif';
          ctx.fillText(ctaLabel.slice(0, 52), 512, 1044);

          // Hotline & target URL
          ctx.fillStyle = paletteKey === 'gold-dark' ? '#FDE68A' : '#064E3B';
          ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(
            targetPreset === 'zalo'
              ? `Zalo Tư Vấn & Đặt Lịch: ${LUNA_BRAND.hotline}`
              : `Hotline / Zalo: ${LUNA_BRAND.hotline}  ·  luna-spa-five.vercel.app`,
            512,
            1106
          );

          // Address
          ctx.fillStyle = paletteKey === 'gold-dark' ? 'rgba(250,249,246,0.82)' : '#52665E';
          ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(LUNA_BRAND.address, 512, 1164);

          // Quiet copyright
          ctx.fillStyle = paletteKey === 'gold-dark' ? 'rgba(253,230,138,0.65)' : '#8A9891';
          ctx.font = '400 17px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(LUNA_BRAND.copyright, 512, 1226);
        }
      } catch (err) {
        if (!cancelled) {
          setQrError(err instanceof Error ? err.message : 'Không thể tạo mã QR.');
        }
      }
    }

    renderHighResQr();
    return () => {
      cancelled = true;
    };
  }, [activeUrl, ctaLabel, layout, paletteKey, targetPreset]);

  const handleDownloadQrPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `LUNA-QR-${targetPreset}-${layout}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div id="qr-export-section" className="space-y-8">
      {/* Section 1: Client-side High-Res QR Generator */}
      <div className="space-y-4">
        <div>
          <h3 className="font-editorial text-2xl font-semibold text-[#142620]">
            Trình Tạo Mã QR Quảng Cáo Chất Lượng Cao
          </h3>
          <p className="text-xs text-[#52665E] mt-0.5">
            Tạo trực tiếp trên trình duyệt độ phân giải cao (1024px) · Sẵn sàng in tại quầy lễ tân hoặc gắn lên Poster &amp; Video
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Controls */}
          <div className="xl:col-span-7 border border-[#E5E0D5] rounded-xl p-5 bg-[#FAF9F6]/60 space-y-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#52665E]">Đích đến của Mã QR</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTargetPreset('website');
                    setCtaLabel('Quét mã xem bảng giá & đặt lịch online');
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    targetPreset === 'website'
                      ? 'bg-[#064E3B] text-[#FAF9F6] border-[#064E3B]'
                      : 'bg-white text-[#142620] border-[#E5E0D5] hover:border-[#064E3B]/40'
                  }`}
                >
                  Website Đặt Lịch
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetPreset('zalo');
                    setCtaLabel('Quét mã nhắn Zalo tư vấn ngay');
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    targetPreset === 'zalo'
                      ? 'bg-[#064E3B] text-[#FAF9F6] border-[#064E3B]'
                      : 'bg-white text-[#142620] border-[#E5E0D5] hover:border-[#064E3B]/40'
                  }`}
                >
                  Zalo {LUNA_BRAND.hotline}
                </button>
                <button
                  type="button"
                  onClick={() => setTargetPreset('custom')}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    targetPreset === 'custom'
                      ? 'bg-[#064E3B] text-[#FAF9F6] border-[#064E3B]'
                      : 'bg-white text-[#142620] border-[#E5E0D5] hover:border-[#064E3B]/40'
                  }`}
                >
                  Link tùy chỉnh
                </button>
              </div>
            </div>

            {targetPreset === 'custom' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52665E]">Đường dẫn (URL)</label>
                <input
                  type="url"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://luna-spa-five.vercel.app/..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E0D5] bg-white text-xs text-[#142620] focus:outline-none focus:border-[#064E3B]"
                />
              </div>
            )}

            <div className="text-xs text-[#52665E] font-mono bg-white border border-[#E5E0D5] rounded-lg px-3 py-2 truncate">
              Đang trỏ về: <span className="text-[#064E3B] font-medium">{activeUrl}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#52665E]">Kiểu trình bày</span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFECE4] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setLayout('branded-card')}
                    className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      layout === 'branded-card' ? 'bg-white text-[#064E3B] shadow-xs' : 'text-[#52665E]'
                    }`}
                  >
                    Thẻ Thương Hiệu
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayout('minimal-square')}
                    className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      layout === 'minimal-square' ? 'bg-white text-[#064E3B] shadow-xs' : 'text-[#52665E]'
                    }`}
                  >
                    QR Vuông Gọn
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#52665E]">Bảng màu nhận diện</span>
                <select
                  value={paletteKey}
                  onChange={(e) => setPaletteKey(e.target.value as QrPalette)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E0D5] bg-white text-xs text-[#142620] focus:outline-none focus:border-[#064E3B]"
                >
                  {Object.entries(PALETTES).map(([key, p]) => (
                    <option key={key} value={key}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {layout === 'branded-card' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52665E]">Dòng kêu gọi hành động trên thẻ</label>
                <input
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  maxLength={52}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E0D5] bg-white text-xs text-[#142620] focus:outline-none focus:border-[#064E3B]"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadQrPng}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#064E3B] text-[#FAF9F6] text-xs font-semibold hover:bg-[#047857] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#FDE68A]" />
              <span>Tải xuống Mã QR PNG chất lượng cao</span>
            </button>
          </div>

          {/* Live Canvas Preview */}
          <div className="xl:col-span-5 flex flex-col items-center justify-center border border-[#E5E0D5] rounded-xl p-4 bg-white">
            {qrError ? (
              <div className="p-6 text-center text-xs text-red-700">{qrError}</div>
            ) : (
              <canvas
                ref={canvasRef}
                className="w-full max-w-[270px] h-auto rounded-lg border border-[#E5E0D5]"
              />
            )}
            <p className="mt-2.5 text-[11px] text-[#52665E] flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-[#064E3B]" />
              <span>Quét thử trực tiếp bằng camera điện thoại hoặc Zalo</span>
            </p>
          </div>
        </div>
      </div>

      {/* Section 2: 1-Click Full Campaign Export */}
      <div className="pt-6 border-t border-[#E5E0D5] space-y-4">
        <div>
          <h3 className="font-editorial text-2xl font-semibold text-[#142620]">
            Xuất Toàn Bộ Chiến Dịch &amp; Lời Đọc Vbee (1-Click)
          </h3>
          <p className="text-xs text-[#52665E] mt-0.5">
            Đóng gói đầy đủ bài đăng Facebook/Zalo, mẫu Google Ads, kịch bản Video, lời đọc Vbee và Prompt AI
          </p>
        </div>

        {!campaign ? (
          <div className="border border-dashed border-[#C9C2B2] rounded-xl p-6 text-center text-xs text-[#52665E]">
            Hãy tạo ít nhất một bộ nội dung chiến dịch ở cột trái trước khi xuất tệp .JSON, .TXT hoặc .CSV.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <button
              type="button"
              onClick={() => exportCampaignAsTxt(campaign, selectedItems, campaignGoal)}
              className="text-left p-4 rounded-xl border border-[#E5E0D5] bg-white hover:border-[#064E3B] transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <FileText className="w-5 h-5 text-[#064E3B]" />
                <span className="font-mono text-xs text-[#064E3B] font-semibold">.TXT</span>
              </div>
              <p className="text-sm font-semibold text-[#142620]">Văn bản &amp; Lời đọc Vbee</p>
              <p className="text-xs text-[#52665E] leading-relaxed">
                Định dạng trình bày rõ ràng, tách sẵn đoạn lời đọc mượt mà để dán vào Vbee Studio.
              </p>
            </button>

            <button
              type="button"
              onClick={() => exportCampaignAsCsv(campaign, selectedItems, campaignGoal)}
              className="text-left p-4 rounded-xl border border-[#E5E0D5] bg-white hover:border-[#064E3B] transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <FileSpreadsheet className="w-5 h-5 text-[#064E3B]" />
                <span className="font-mono text-xs text-[#064E3B] font-semibold">.CSV</span>
              </div>
              <p className="text-sm font-semibold text-[#142620]">Bảng tính Excel / Sheets</p>
              <p className="text-xs text-[#52665E] leading-relaxed">
                Chuẩn UTF-8 tiếng Việt không lỗi font, gồm bảng Google Ads &amp; Timeline từng cảnh quay.
              </p>
            </button>

            <button
              type="button"
              onClick={() => exportCampaignAsJson(campaign, selectedItems, campaignGoal)}
              className="text-left p-4 rounded-xl border border-[#E5E0D5] bg-white hover:border-[#064E3B] transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <FileJson className="w-5 h-5 text-[#064E3B]" />
                <span className="font-mono text-xs text-[#064E3B] font-semibold">.JSON</span>
              </div>
              <p className="text-sm font-semibold text-[#142620]">Dữ liệu cấu trúc JSON</p>
              <p className="text-xs text-[#52665E] leading-relaxed">
                Lưu trữ toàn bộ cấu trúc dữ liệu chiến dịch và thông tin thương hiệu cho tích hợp tự động.
              </p>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
