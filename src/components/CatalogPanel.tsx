import React, { useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  ExternalLink,
  FileCode2,
  Globe,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CAMPAIGN_GOALS,
  CATEGORY_DEFAULT_IMAGES,
  CATEGORY_LABELS,
  LUNA_BRAND,
  compressImageFile,
} from '../data/brandConfig';
import type {
  CampaignGoal,
  CatalogCategory,
  CatalogItem,
  GroundingSource,
  VideoDuration,
} from '../types/luna';

interface CatalogPanelProps {
  items: CatalogItem[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onSelectAllVisible: (ids: string[]) => void;
  onClearSelection: () => void;
  onUpdateItem: (item: CatalogItem) => void;
  onAddItem: (item: CatalogItem) => void;
  onDeleteItem: (id: string) => void;
  onSyncWeb: (pastedContent?: string) => Promise<void>;
  isSyncing: boolean;
  syncSummary: string | null;
  syncSources: GroundingSource[];
  campaignGoal: CampaignGoal;
  onGoalChange: (goal: CampaignGoal) => void;
  videoDuration: VideoDuration;
  onDurationChange: (dur: VideoDuration) => void;
  customPromo: string;
  onCustomPromoChange: (val: string) => void;
  globalImages: string[];
  onAddGlobalImages: (imgs: string[]) => void;
  onRemoveGlobalImage: (idx: number) => void;
  onGenerateCampaign: () => void;
  isGenerating: boolean;
}

export const CatalogPanel: React.FC<CatalogPanelProps> = ({
  items,
  selectedIds,
  onToggleSelect,
  onSelectAllVisible,
  onClearSelection,
  onUpdateItem,
  onAddItem,
  onDeleteItem,
  onSyncWeb,
  isSyncing,
  syncSummary,
  syncSources,
  campaignGoal,
  onGoalChange,
  videoDuration,
  onDurationChange,
  customPromo,
  onCustomPromoChange,
  globalImages,
  onAddGlobalImages,
  onRemoveGlobalImage,
  onGenerateCampaign,
  isGenerating,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | CatalogCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<CatalogItem | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItemDraft, setNewItemDraft] = useState<Omit<CatalogItem, 'id' | 'images'>>({
    name: '',
    category: 'nail',
    price: '',
    promo: '',
    description: '',
    source: 'Tự thêm',
  });
  const [isDraggingGlobal, setIsDraggingGlobal] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const globalFileInputRef = useRef<HTMLInputElement>(null);
  const itemFileInputRef = useRef<HTMLInputElement>(null);
  const [activePhotoTargetId, setActivePhotoTargetId] = useState<string | null>(null);

  const filteredItems = items.filter((item) => {
    const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.promo.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handleFilesSelected = async (fileList: FileList | null, targetItemId?: string) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    const files = Array.from(fileList).slice(0, 6);
    try {
      const compressed = await Promise.all(files.map((f) => compressImageFile(f)));
      if (targetItemId) {
        const found = items.find((i) => i.id === targetItemId);
        if (found) {
          onUpdateItem({
            ...found,
            images: [...found.images, ...compressed].slice(0, 6),
          });
        }
      } else {
        onAddGlobalImages(compressed);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Không thể xử lý hình ảnh tải lên.');
    }
  };

  const startEditing = (item: CatalogItem) => {
    setEditingId(item.id);
    setEditDraft({ ...item });
  };

  const saveEdit = () => {
    if (!editDraft || !editDraft.name.trim()) return;
    onUpdateItem({
      ...editDraft,
      name: editDraft.name.trim(),
      price: editDraft.price.trim() || 'Liên hệ',
      promo: editDraft.promo.trim(),
      description: editDraft.description.trim(),
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemDraft.name.trim()) return;
    const created: CatalogItem = {
      id: `custom-${Date.now()}`,
      name: newItemDraft.name.trim(),
      category: newItemDraft.category,
      price: newItemDraft.price.trim() || 'Liên hệ',
      promo: newItemDraft.promo.trim(),
      description: newItemDraft.description.trim(),
      images: [],
      source: 'Tự thêm',
    };
    onAddItem(created);
    setNewItemDraft({
      name: '',
      category: 'nail',
      price: '',
      promo: '',
      description: '',
      source: 'Tự thêm',
    });
    setShowAddForm(false);
  };

  const selectedItemsCount = selectedIds.length;

  return (
    <div id="catalog-section" className="flex flex-col gap-6">
      {/* Module A: Sync & Catalog Panel */}
      <section className="bg-white border border-[#E5E0D5] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E5E0D5]">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-2xl font-semibold text-[#142620] leading-tight">
                01. Danh mục Dịch vụ &amp; Sản phẩm
              </h2>
              <p className="text-xs text-[#52665E] mt-1">
                Đồng bộ từ{' '}
                <a
                  href={LUNA_BRAND.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#064E3B] underline underline-offset-2 hover:text-[#047857]"
                >
                  luna-spa-five.vercel.app
                </a>{' '}
                · Chọn 1 hoặc nhiều mục để tạo chiến dịch
              </p>
            </div>
          </div>

          {/* Primary Web Sync Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSyncWeb()}
              disabled={isSyncing}
              className="flex-1 min-w-[210px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#064E3B] text-[#FAF9F6] text-xs font-medium hover:bg-[#047857] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isSyncing ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Globe className="w-4 h-4 text-[#FDE68A] shrink-0" />
              )}
              <span>
                {isSyncing ? 'Đang trích xuất dữ liệu web...' : 'Lấy dữ liệu từ Web (luna-spa-five.vercel.app)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#E5E0D5] bg-[#FAF9F6] text-[#142620] text-xs font-medium hover:border-[#064E3B]/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[#064E3B]" />
              <span>Dán HTML/Text</span>
              {showPasteBox ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Optional Paste HTML / Text Drawer */}
          {showPasteBox && (
            <div className="mt-4 pt-4 border-t border-[#E5E0D5] space-y-2.5">
              <label className="block text-xs font-medium text-[#142620]">
                Dán nội dung bảng giá hoặc mã HTML từ trang web LUNA
              </label>
              <textarea
                rows={4}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Dán văn bản danh sách dịch vụ làm nail, làm tóc, sản phẩm và bảng giá ưu đãi tại đây để Gemini tự động bóc tách..."
                className="w-full rounded-lg border border-[#E5E0D5] bg-[#FAF9F6] px-3 py-2 text-xs text-[#142620] placeholder:text-[#52665E]/70 focus:outline-none focus:border-[#064E3B]"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPastedText('');
                    setShowPasteBox(false);
                  }}
                  className="px-3 py-1.5 text-xs text-[#52665E] hover:text-[#142620] cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={isSyncing || pastedText.trim().length < 20}
                  onClick={async () => {
                    await onSyncWeb(pastedText);
                    setShowPasteBox(false);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#064E3B] text-white text-xs font-medium hover:bg-[#047857] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Trích xuất bằng Gemini
                </button>
              </div>
            </div>
          )}

          {/* Sync Attribution Feedback */}
          {syncSummary && (
            <div className="mt-3.5 pt-3 border-t border-[#E5E0D5]/80 text-xs text-[#142620] space-y-1.5">
              <p className="text-[#064E3B] font-medium">{syncSummary}</p>
              {syncSources.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#52665E]">
                  <span>Nguồn đối chiếu:</span>
                  {syncSources.map((src, idx) => (
                    <a
                      key={`${src.uri}-${idx}`}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#064E3B] hover:underline truncate max-w-[200px]"
                    >
                      <span className="truncate">{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Filter, Search & Add Row */}
        <div className="px-5 py-3.5 bg-[#FAF9F6]/70 border-b border-[#E5E0D5] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Segmented Category Filter */}
            <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg">
              {(['all', 'nail', 'hair', 'product'] as const).map((cat) => {
                const active = categoryFilter === cat;
                const label = cat === 'all' ? 'Tất cả' : CATEGORY_LABELS[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#064E3B] shadow-xs'
                        : 'text-[#52665E] hover:text-[#142620]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#064E3B]/25 text-[#064E3B] text-xs font-medium hover:bg-[#064E3B]/5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm mới</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#52665E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên dịch vụ, ưu đãi..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E5E0D5] bg-white text-xs text-[#142620] placeholder:text-[#52665E]/70 focus:outline-none focus:border-[#064E3B]"
              />
            </div>
            <div className="flex items-center gap-2 text-xs text-[#52665E] shrink-0">
              <button
                type="button"
                onClick={() => onSelectAllVisible(filteredItems.map((i) => i.id))}
                className="hover:text-[#064E3B] transition-colors cursor-pointer whitespace-nowrap"
              >
                Chọn tất cả
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onClearSelection}
                className="hover:text-[#064E3B] transition-colors cursor-pointer whitespace-nowrap"
              >
                Bỏ chọn
              </button>
            </div>
          </div>

          {/* Inline Add Form */}
          {showAddForm && (
            <form onSubmit={handleAddNew} className="pt-3 border-t border-[#E5E0D5] space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={newItemDraft.name}
                  onChange={(e) => setNewItemDraft({ ...newItemDraft, name: e.target.value })}
                  placeholder="Tên dịch vụ / sản phẩm *"
                  className="rounded-lg border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs focus:outline-none focus:border-[#064E3B]"
                />
                <div className="flex gap-2">
                  <select
                    value={newItemDraft.category}
                    onChange={(e) =>
                      setNewItemDraft({ ...newItemDraft, category: e.target.value as CatalogCategory })
                    }
                    className="rounded-lg border border-[#E5E0D5] bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#064E3B]"
                  >
                    <option value="nail">Làm Nail</option>
                    <option value="hair">Làm Tóc</option>
                    <option value="product">Sản phẩm</option>
                  </select>
                  <input
                    type="text"
                    value={newItemDraft.price}
                    onChange={(e) => setNewItemDraft({ ...newItemDraft, price: e.target.value })}
                    placeholder="Giá (VD: 350.000đ)"
                    className="flex-1 min-w-0 rounded-lg border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
              </div>
              <input
                type="text"
                value={newItemDraft.promo}
                onChange={(e) => setNewItemDraft({ ...newItemDraft, promo: e.target.value })}
                placeholder="Ưu đãi hiện hành (không bắt buộc)"
                className="w-full rounded-lg border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs focus:outline-none focus:border-[#064E3B]"
              />
              <textarea
                rows={2}
                value={newItemDraft.description}
                onChange={(e) => setNewItemDraft({ ...newItemDraft, description: e.target.value })}
                placeholder="Mô tả ngắn điểm nổi bật kỹ thuật / chất liệu..."
                className="w-full rounded-lg border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs focus:outline-none focus:border-[#064E3B]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 text-xs text-[#52665E] hover:text-[#142620] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-[#064E3B] text-white text-xs font-medium hover:bg-[#047857] cursor-pointer"
                >
                  Lưu vào danh mục
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Hidden item photo uploader */}
        <input
          ref={itemFileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (activePhotoTargetId) {
              handleFilesSelected(e.target.files, activePhotoTargetId);
            }
            e.target.value = '';
          }}
        />

        {/* Catalog List */}
        <div className="divide-y divide-[#E5E0D5]/80 max-h-[430px] overflow-y-auto">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[#52665E]">Không tìm thấy dịch vụ hoặc sản phẩm phù hợp.</p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setSearchQuery('');
                }}
                className="mt-2 text-xs font-medium text-[#064E3B] underline underline-offset-2 cursor-pointer"
              >
                Hiển thị toàn bộ danh mục
              </button>
            </div>
          ) : (
            filteredItems.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              const isEditing = editingId === item.id && editDraft;
              const coverThumb = item.images[0] || CATEGORY_DEFAULT_IMAGES[item.category];

              if (isEditing) {
                return (
                  <div key={item.id} className="p-4 bg-[#FAF9F6] space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editDraft.name}
                        onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                        className="rounded-lg border border-[#064E3B]/40 bg-white px-2.5 py-1.5 text-xs font-medium focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <select
                          value={editDraft.category}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, category: e.target.value as CatalogCategory })
                          }
                          className="rounded-lg border border-[#E5E0D5] bg-white px-2 py-1.5 text-xs"
                        >
                          <option value="nail">Làm Nail</option>
                          <option value="hair">Làm Tóc</option>
                          <option value="product">Sản phẩm</option>
                        </select>
                        <input
                          type="text"
                          value={editDraft.price}
                          onChange={(e) => setEditDraft({ ...editDraft, price: e.target.value })}
                          className="flex-1 min-w-0 rounded-lg border border-[#E5E0D5] bg-white px-2.5 py-1.5 text-xs tabular-nums"
                        />
                      </div>
                    </div>
                    <input
                      type="text"
                      value={editDraft.promo}
                      onChange={(e) => setEditDraft({ ...editDraft, promo: e.target.value })}
                      placeholder="Ưu đãi hiện hành"
                      className="w-full rounded-lg border border-[#E5E0D5] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={editDraft.description}
                      onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                      className="w-full rounded-lg border border-[#E5E0D5] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                        className="px-3 py-1 text-xs text-[#52665E] hover:text-[#142620] cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="px-3 py-1 rounded-md bg-[#064E3B] text-white text-xs font-medium hover:bg-[#047857] cursor-pointer"
                      >
                        Cập nhật
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className={`p-4 transition-colors ${
                    isSelected ? 'bg-[#064E3B]/[0.04]' : 'hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Selection Checkbox */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isSelected}
                      aria-label={`Chọn ${item.name}`}
                      onClick={() => onToggleSelect(item.id)}
                      className={`mt-1 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#064E3B] border-[#064E3B] text-[#FDE68A]'
                          : 'bg-white border-[#C9C2B2] hover:border-[#064E3B]'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </button>

                    {/* Thumbnail */}
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#EFECE4] border border-[#E5E0D5] shrink-0">
                      <img
                        src={coverThumb}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Content (Zero-pill clean unboxed metadata) */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleSelect(item.id)}
                          className="text-left text-sm font-semibold text-[#142620] hover:text-[#064E3B] transition-colors leading-snug cursor-pointer"
                        >
                          {item.name}
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            title="Tải ảnh thực tế cho mục này"
                            onClick={() => {
                              setActivePhotoTargetId(item.id);
                              itemFileInputRef.current?.click();
                            }}
                            className="p-1.5 rounded-md text-[#52665E] hover:text-[#064E3B] hover:bg-[#064E3B]/5 transition-colors cursor-pointer"
                          >
                            <ImagePlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Chỉnh sửa nhanh"
                            onClick={() => startEditing(item)}
                            className="p-1.5 rounded-md text-[#52665E] hover:text-[#064E3B] hover:bg-[#064E3B]/5 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Xóa mục này"
                            onClick={() => onDeleteItem(item.id)}
                            className="p-1.5 rounded-md text-[#52665E] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52665E]">
                        <span className="font-medium text-[#064E3B]">{CATEGORY_LABELS[item.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums font-medium text-[#142620]">{item.price}</span>
                        {item.promo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#9A7418] font-medium">{item.promo}</span>
                          </>
                        )}
                      </div>

                      {item.description && (
                        <p className="mt-1 text-xs text-[#52665E] line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}

                      {/* Attached Real Salon Photos for this Item */}
                      {item.images.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {item.images.map((img, idx) => (
                            <div
                              key={`${item.id}-img-${idx}`}
                              className="relative group w-10 h-10 rounded-md overflow-hidden border border-[#E5E0D5]"
                            >
                              <img
                                src={img}
                                alt={`Ảnh thực tế ${item.name} ${idx + 1}`}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                aria-label="Xóa ảnh"
                                onClick={() =>
                                  onUpdateItem({
                                    ...item,
                                    images: item.images.filter((_, i) => i !== idx),
                                  })
                                }
                                className="absolute inset-0 bg-black/55 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Multi-image Drag & Drop Tray for AI Reference */}
        <div className="p-4 bg-[#FAF9F6] border-t border-[#E5E0D5]">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingGlobal(true);
            }}
            onDragLeave={() => setIsDraggingGlobal(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingGlobal(false);
              handleFilesSelected(e.dataTransfer.files);
            }}
            onClick={() => globalFileInputRef.current?.click()}
            className={`rounded-lg border border-dashed px-4 py-3 text-center transition-colors cursor-pointer ${
              isDraggingGlobal
                ? 'border-[#064E3B] bg-[#064E3B]/5'
                : 'border-[#C9C2B2] hover:border-[#064E3B]/60 bg-white'
            }`}
          >
            <input
              ref={globalFileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="flex items-center justify-center gap-2 text-xs text-[#142620]">
              <Upload className="w-4 h-4 text-[#064E3B] shrink-0" />
              <span>Kéo thả hoặc nhấn để tải nhiều ảnh thực tế tại salon (nguyên liệu cho AI)</span>
            </div>
          </div>

          {uploadError && <p className="mt-1.5 text-xs text-red-700">{uploadError}</p>}

          {globalImages.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {globalImages.map((src, idx) => (
                <div
                  key={`global-img-${idx}`}
                  className="relative group w-14 h-14 rounded-lg overflow-hidden border border-[#E5E0D5]"
                >
                  <img
                    src={src}
                    alt={`Ảnh nguyên liệu ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    aria-label="Xóa ảnh nguyên liệu"
                    onClick={() => onRemoveGlobalImage(idx)}
                    className="absolute inset-0 bg-black/60 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Module B Trigger: Campaign Configurator */}
      <section className="bg-white border border-[#E5E0D5] rounded-xl p-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-2xl font-semibold text-[#142620]">02. Cấu hình Chiến dịch AI</h2>
          <span className="text-xs font-mono tabular-nums text-[#064E3B] font-medium">
            Đã chọn {selectedItemsCount} mục
          </span>
        </div>

        {/* Campaign Goal */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-[#52665E]">Mục tiêu truyền thông</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CAMPAIGN_GOALS.map((goal) => {
              const active = campaignGoal === goal;
              return (
                <button
                  key={goal}
                  type="button"
                  onClick={() => onGoalChange(goal)}
                  className={`text-left px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#064E3B] bg-[#064E3B] text-[#FAF9F6]'
                      : 'border-[#E5E0D5] bg-[#FAF9F6] text-[#142620] hover:border-[#064E3B]/40'
                  }`}
                >
                  {goal}
                </button>
              );
            })}
          </div>
        </div>

        {/* Video Duration + Custom Promo Note */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
          <div className="sm:col-span-5 space-y-1.5">
            <label className="block text-xs font-medium text-[#52665E]">Thời lượng Video ngắn</label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFECE4] rounded-lg">
              {(['15s', '30s', '45s'] as VideoDuration[]).map((dur) => (
                <button
                  key={dur}
                  type="button"
                  onClick={() => onDurationChange(dur)}
                  className={`py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors cursor-pointer ${
                    videoDuration === dur
                      ? 'bg-white text-[#064E3B] shadow-xs'
                      : 'text-[#52665E] hover:text-[#142620]'
                  }`}
                >
                  {dur}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-7 space-y-1.5">
            <label htmlFor="custom-promo-input" className="block text-xs font-medium text-[#52665E]">
              Ghi chú ưu đãi / thông điệp riêng (tùy chọn)
            </label>
            <input
              id="custom-promo-input"
              type="text"
              value={customPromo}
              onChange={(e) => onCustomPromoChange(e.target.value)}
              placeholder="VD: Giảm 20% khung giờ vàng 9h–14h thứ 3 đến thứ 5..."
              className="w-full px-3 py-2 rounded-lg border border-[#E5E0D5] bg-[#FAF9F6] text-xs text-[#142620] placeholder:text-[#52665E]/70 focus:outline-none focus:border-[#064E3B]"
            />
          </div>
        </div>

        {/* Primary Generate CTA */}
        <button
          type="button"
          onClick={onGenerateCampaign}
          disabled={isGenerating || selectedItemsCount === 0}
          className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg bg-[#064E3B] text-[#FAF9F6] text-sm font-semibold hover:bg-[#047857] disabled:opacity-50 transition-colors cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#FDE68A]" />
              <span>Gemini 2.5 Flash đang sáng tạo bộ nội dung đa kênh...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-[#FDE68A]" />
              <span>Tạo Bộ Nội Dung Quảng Cáo</span>
            </>
          )}
        </button>
      </section>
    </div>
  );
};
