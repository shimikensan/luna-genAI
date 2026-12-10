import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Phone,
  X,
} from 'lucide-react';
import { CatalogPanel } from './components/CatalogPanel';
import { CampaignResults } from './components/CampaignResults';
import { PosterStudio } from './components/PosterStudio';
import { QrAndExportStudio } from './components/QrAndExportStudio';
import { INITIAL_CATALOG_ITEMS, LUNA_BRAND } from './data/brandConfig';
import type {
  CampaignGoal,
  CampaignResult,
  CatalogItem,
  GeneratedPoster,
  GoogleAdsContent,
  GroundingSource,
  StudioTab,
  VideoDuration,
} from './types/luna';

const STORAGE_CATALOG_KEY = 'luna_studio_catalog_v1';
const STORAGE_CAMPAIGN_KEY = 'luna_studio_campaign_v1';

function loadSavedCatalog(): CatalogItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_CATALOG_KEY);
    if (!raw) return INITIAL_CATALOG_ITEMS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return INITIAL_CATALOG_ITEMS;
  } catch {
    return INITIAL_CATALOG_ITEMS;
  }
}

function loadSavedCampaign(): CampaignResult | null {
  try {
    const raw = localStorage.getItem(STORAGE_CAMPAIGN_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CampaignResult;
  } catch {
    return null;
  }
}

export default function App() {
  const [catalog, setCatalog] = useState<CatalogItem[]>(loadSavedCatalog);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const initial = loadSavedCatalog();
    return initial.length >= 2 ? [initial[0].id, initial[3]?.id || initial[1].id] : initial.map((i) => i.id);
  });

  const [campaignGoal, setCampaignGoal] = useState<CampaignGoal>('Khuyến mãi khai trương / cuối tuần');
  const [videoDuration, setVideoDuration] = useState<VideoDuration>('30s');
  const [customPromo, setCustomPromo] = useState<string>('');
  const [globalImages, setGlobalImages] = useState<string[]>([]);

  const [activeTab, setActiveTab] = useState<StudioTab>('facebook');
  const [campaign, setCampaign] = useState<CampaignResult | null>(loadSavedCampaign);
  const [posters, setPosters] = useState<GeneratedPoster[]>([]);
  const [posterPrompt, setPosterPrompt] = useState<string>(
    'Cận cảnh bàn tay làm nail sơn gel xanh ngọc lục bảo kết hợp nhũ vàng kim champagne đặt trên phiến đá cẩm thạch sáng, ánh sáng tự nhiên của spa cao cấp LUNA.'
  );

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSummary, setSyncSummary] = useState<string | null>(null);
  const [syncSources, setSyncSources] = useState<GroundingSource[]>([]);

  const [isGeneratingCampaign, setIsGeneratingCampaign] = useState(false);
  const [isGeneratingPoster, setIsGeneratingPoster] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Persist catalog edits safely (omit bulky uploaded images if storage quota is tight)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CATALOG_KEY, JSON.stringify(catalog));
    } catch {
      try {
        const lean = catalog.map((item) => ({ ...item, images: [] }));
        localStorage.setItem(STORAGE_CATALOG_KEY, JSON.stringify(lean));
      } catch {
        // Ignore storage quota errors cleanly
      }
    }
  }, [catalog]);

  useEffect(() => {
    if (!campaign) return;
    try {
      localStorage.setItem(STORAGE_CAMPAIGN_KEY, JSON.stringify(campaign));
    } catch {
      // Ignore storage quota errors
    }
  }, [campaign]);

  const selectedItems = useMemo(
    () => catalog.filter((item) => selectedIds.includes(item.id)),
    [catalog, selectedIds]
  );

  const allAvailableRefImages = useMemo(() => {
    const itemImgs = selectedItems.flatMap((i) => i.images);
    return [...itemImgs, ...globalImages].slice(0, 8);
  }, [selectedItems, globalImages]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      setErrorMessage('Trình duyệt không cho phép sao chép tự động. Vui lòng bôi đen và nhấn Ctrl+C.');
    }
  };

  const safeParseApiResponse = async <T,>(res: Response): Promise<T & { error?: string }> => {
    const rawText = await res.text();
    try {
      return JSON.parse(rawText) as T & { error?: string };
    } catch {
      if (res.status === 404) {
        throw new Error(
          'Không tìm thấy đường dẫn API máy chủ (404). Nếu bạn vừa triển khai lên Vercel, hãy đảm bảo thư mục /api và biến GEMINI_API_KEY đã được deploy cùng dự án.'
        );
      }
      if (res.status === 504) {
        throw new Error(
          'Máy chủ xử lý quá thời gian cho phép (504 Timeout). Vui lòng thử lại với ít dịch vụ hơn hoặc ảnh kích thước nhỏ hơn.'
        );
      }
      throw new Error(
        `Máy chủ trả về phản hồi không đúng định dạng JSON (HTTP ${res.status}). Vui lòng kiểm tra cấu hình máy chủ và biến GEMINI_API_KEY.`
      );
    }
  };

  // Module A: Sync from luna-spa-five.vercel.app or pasted HTML/Text
  const handleSyncWeb = async (pastedContent?: string) => {
    setErrorMessage(null);
    setIsSyncing(true);
    try {
      const res = await fetch('/api/sync-catalog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceUrl: LUNA_BRAND.website,
          pastedContent,
        }),
      });

      const data = await safeParseApiResponse<{
        summary?: string;
        items?: Array<Omit<CatalogItem, 'images'>>;
        sources?: GroundingSource[];
      }>(res);

      if (!res.ok) {
        throw new Error(data.error || 'Không thể đồng bộ dữ liệu từ website.');
      }

      if (Array.isArray(data.items) && data.items.length > 0) {
        const synced: CatalogItem[] = data.items.map((item) => ({
          ...item,
          images: [],
        }));
        setCatalog(synced);
        setSelectedIds(synced.slice(0, 2).map((i) => i.id));
        setSyncSummary(data.summary || `Đã cập nhật ${synced.length} mục dịch vụ & sản phẩm.`);
        setSyncSources(data.sources ?? []);
      } else {
        throw new Error('Không trích xuất được dịch vụ nào từ nguồn dữ liệu này.');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi đồng bộ dữ liệu web.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Module B: Generate Multi-channel Campaign
  const handleGenerateCampaign = async () => {
    if (selectedItems.length === 0) {
      setErrorMessage('Vui lòng chọn ít nhất 1 dịch vụ hoặc sản phẩm ở danh mục bên trái.');
      return;
    }

    setErrorMessage(null);
    setIsGeneratingCampaign(true);
    if (activeTab === 'poster' || activeTab === 'qr') {
      setActiveTab('facebook');
    }

    try {
      const res = await fetch('/api/generate-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: selectedItems.map(({ name, category, price, promo, description }) => ({
            name,
            category,
            price,
            promo,
            description,
          })),
          goal: campaignGoal,
          videoDuration,
          customPromo,
          referenceImages: allAvailableRefImages.slice(0, 3),
        }),
      });

      const data = await safeParseApiResponse<{
        campaign?: CampaignResult;
        generatedAt?: string;
        modelUsed?: string;
      }>(res);

      if (!res.ok || !data.campaign) {
        throw new Error(data.error || 'Không thể tạo nội dung chiến dịch.');
      }

      setCampaign({
        ...data.campaign,
        generatedAt: data.generatedAt,
        modelUsed: data.modelUsed,
      });

      // Pre-fill poster prompt with Scene 3 (glowing result) if available
      const resultScene = data.campaign.videoScript?.scenes?.[2] || data.campaign.videoScript?.scenes?.[0];
      if (resultScene?.aiVisualPrompt) {
        setPosterPrompt(resultScene.aiVisualPrompt);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi khi gọi Gemini API.');
    } finally {
      setIsGeneratingCampaign(false);
    }
  };

  // Module C: Generate AI Poster
  const handleGeneratePoster = async (options: {
    prompt: string;
    aspectRatio: string;
    stylePreset: string;
    referenceImage?: string;
    preferredModel: 'gemini-2.5-flash-image' | 'imagen-3.0-generate-002';
  }) => {
    setErrorMessage(null);
    setIsGeneratingPoster(true);
    try {
      const res = await fetch('/api/generate-poster', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options),
      });

      const data = await safeParseApiResponse<{
        imageDataUrl?: string;
        modelUsed?: string;
      }>(res);

      if (!res.ok || !data.imageDataUrl) {
        throw new Error(data.error || 'Không thể tạo ảnh Poster AI.');
      }

      const nextPoster: GeneratedPoster = {
        id: `${Date.now()}`,
        imageDataUrl: data.imageDataUrl,
        prompt: options.prompt,
        aspectRatio: options.aspectRatio,
        modelUsed: data.modelUsed || options.preferredModel,
        createdAt: new Date().toISOString(),
      };

      setPosters((prev) => [nextPoster, ...prev].slice(0, 8));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi tạo ảnh Poster AI.');
    } finally {
      setIsGeneratingPoster(false);
    }
  };

  const handleUpdateGoogleAds = (nextGoogleAds: GoogleAdsContent) => {
    setCampaign((prev) => (prev ? { ...prev, googleAds: nextGoogleAds } : prev));
  };

  const handleUpdateSceneVoiceover = (sceneNumber: number, voiceover: string) => {
    setCampaign((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        videoScript: {
          ...prev.videoScript,
          scenes: prev.videoScript.scenes.map((s) =>
            s.sceneNumber === sceneNumber ? { ...s, vbeeVoiceover: voiceover } : s
          ),
        },
      };
    });
  };

  const handleSendPromptToPoster = (englishPrompt: string) => {
    setPosterPrompt(englishPrompt);
    setActiveTab('poster');
  };

  const tabs: Array<{ id: StudioTab; label: string }> = [
    { id: 'facebook', label: 'Facebook & Zalo' },
    { id: 'google', label: 'Google Ads' },
    { id: 'video', label: 'Kịch bản & Vbee' },
    { id: 'poster', label: 'Studio Poster AI' },
    { id: 'qr', label: 'Mã QR & Xuất' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#142620]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5E0D5]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-editorial text-xl sm:text-2xl font-bold tracking-wide text-[#064E3B] whitespace-nowrap shrink-0"
          >
            {LUNA_BRAND.name}
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52665E]">
            <button
              type="button"
              onClick={() => {
                document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Danh mục
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('facebook')}
              className={`hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'facebook' || activeTab === 'google' || activeTab === 'video'
                  ? 'text-[#064E3B] underline underline-offset-4 decoration-[#D4AF37]'
                  : ''
              }`}
            >
              Chiến dịch AI
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('poster')}
              className={`hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'poster'
                  ? 'text-[#064E3B] underline underline-offset-4 decoration-[#D4AF37]'
                  : ''
              }`}
            >
              Studio Poster
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('qr')}
              className={`hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'qr'
                  ? 'text-[#064E3B] underline underline-offset-4 decoration-[#D4AF37]'
                  : ''
              }`}
            >
              Mã QR &amp; Xuất
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleSyncWeb()}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#064E3B] text-[#FAF9F6] text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FDE68A]" />
              ) : (
                <Globe className="w-3.5 h-3.5 text-[#FDE68A]" />
              )}
              <span>Đồng bộ Web</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 py-6 space-y-6">
        {/* Compact Luxury Studio Identity Bar */}
        <section className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E5E0D5]">
          <div className="space-y-1 max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-semibold text-[#142620] leading-tight">
              {LUNA_BRAND.studioName}
            </h1>
            <p className="text-sm text-[#52665E]">
              Không gian tự động hóa chiến dịch đa kênh, kịch bản video chuẩn Vbee, tạo ảnh Poster và mã QR nhận diện thương hiệu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#52665E]">
            <span className="inline-flex items-center gap-1.5 text-[#142620]">
              <MapPin className="w-3.5 h-3.5 text-[#064E3B] shrink-0" />
              <span>{LUNA_BRAND.shortAddress}</span>
            </span>
            <span aria-hidden="true">·</span>
            <a
              href={LUNA_BRAND.zaloUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#064E3B] font-medium hover:underline"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono tabular-nums">{LUNA_BRAND.hotline}</span>
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={LUNA_BRAND.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#064E3B] font-medium hover:underline"
            >
              <span>Trang đặt lịch</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          </div>
        </section>

        {/* Global Error Banner (Smooth API Error Handling) */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-xs text-red-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
            <button
              type="button"
              aria-label="Đóng thông báo lỗi"
              onClick={() => setErrorMessage(null)}
              className="p-1 text-red-700 hover:text-red-950 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 2-Column Studio Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Module A + Campaign Configurator */}
          <div className="lg:col-span-5">
            <CatalogPanel
              items={catalog}
              selectedIds={selectedIds}
              onToggleSelect={(id) =>
                setSelectedIds((prev) =>
                  prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                )
              }
              onSelectAllVisible={(ids) =>
                setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])))
              }
              onClearSelection={() => setSelectedIds([])}
              onUpdateItem={(updated) =>
                setCatalog((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))
              }
              onAddItem={(created) => {
                setCatalog((prev) => [created, ...prev]);
                setSelectedIds((prev) => [...prev, created.id]);
              }}
              onDeleteItem={(id) => {
                setCatalog((prev) => prev.filter((it) => it.id !== id));
                setSelectedIds((prev) => prev.filter((sid) => sid !== id));
              }}
              onSyncWeb={handleSyncWeb}
              isSyncing={isSyncing}
              syncSummary={syncSummary}
              syncSources={syncSources}
              campaignGoal={campaignGoal}
              onGoalChange={setCampaignGoal}
              videoDuration={videoDuration}
              onDurationChange={setVideoDuration}
              customPromo={customPromo}
              onCustomPromoChange={setCustomPromo}
              globalImages={globalImages}
              onAddGlobalImages={(imgs) => setGlobalImages((prev) => [...prev, ...imgs].slice(0, 6))}
              onRemoveGlobalImage={(idx) => setGlobalImages((prev) => prev.filter((_, i) => i !== idx))}
              onGenerateCampaign={handleGenerateCampaign}
              isGenerating={isGeneratingCampaign}
            />
          </div>

          {/* RIGHT COLUMN: Tabbed AI Workspace (Module B & Module C) */}
          <div className="lg:col-span-7 bg-white border border-[#E5E0D5] rounded-xl overflow-hidden">
            {/* Single-line Segmented Output Tabs */}
            <div className="px-4 sm:px-6 pt-4 border-b border-[#E5E0D5] bg-[#FAF9F6]/70 overflow-x-auto">
              <div className="flex items-center gap-1 min-w-max">
                {tabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-[#064E3B] text-[#064E3B] bg-white rounded-t-lg'
                          : 'border-transparent text-[#52665E] hover:text-[#142620]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Tab Content */}
            <div className="p-5 sm:p-6">
              {(activeTab === 'facebook' || activeTab === 'google' || activeTab === 'video') && (
                <CampaignResults
                  activeTab={activeTab}
                  campaign={campaign}
                  isGenerating={isGeneratingCampaign}
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                  onUpdateGoogleAds={handleUpdateGoogleAds}
                  onUpdateSceneVoiceover={handleUpdateSceneVoiceover}
                  onSendPromptToPoster={handleSendPromptToPoster}
                  onTriggerGenerate={handleGenerateCampaign}
                  canGenerate={selectedItems.length > 0 && !isGeneratingCampaign}
                />
              )}

              {activeTab === 'poster' && (
                <PosterStudio
                  selectedItems={selectedItems}
                  availableRefImages={allAvailableRefImages}
                  posterPrompt={posterPrompt}
                  onPosterPromptChange={setPosterPrompt}
                  posters={posters}
                  onGeneratePoster={handleGeneratePoster}
                  isGeneratingPoster={isGeneratingPoster}
                />
              )}

              {activeTab === 'qr' && (
                <QrAndExportStudio
                  campaign={campaign}
                  selectedItems={selectedItems}
                  campaignGoal={campaignGoal}
                />
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Quiet Luxury Footer */}
      <footer className="mt-10 border-t border-[#E5E0D5] bg-white">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#52665E]">
          <div className="space-y-1">
            <p className="font-editorial text-base font-semibold text-[#064E3B]">{LUNA_BRAND.name}</p>
            <p>{LUNA_BRAND.address}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a
              href={LUNA_BRAND.website}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#064E3B] transition-colors"
            >
              luna-spa-five.vercel.app
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={LUNA_BRAND.zaloUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#064E3B] transition-colors font-mono tabular-nums"
            >
              Zalo {LUNA_BRAND.hotline}
            </a>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#142620]">{LUNA_BRAND.copyright}</span>
          </div>
        </div>
      </footer>

      {/* Subtle Copy Confirmation Toast */}
      {copiedKey && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#064E3B] text-[#FAF9F6] text-xs font-medium shadow-md"
        >
          <Check className="w-3.5 h-3.5 text-[#FDE68A]" />
          <span>Đã sao chép vào bộ nhớ tạm</span>
        </div>
      )}
    </div>
  );
}
