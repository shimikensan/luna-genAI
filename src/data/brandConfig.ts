import type { CampaignGoal, CatalogCategory, CatalogItem } from '../types/luna';

export const LUNA_BRAND = {
  name: 'LUNA NAIL and HAIR',
  studioName: 'LUNA AI Marketing & Video Studio',
  website: 'https://luna-spa-five.vercel.app/',
  address: 'Căn BE1.01S01, Dự án KĐT Gia Lâm, VinHomes Ocean Park 1, xã Gia Lâm, Hà Nội',
  shortAddress: 'Căn BE1.01S01, VinHomes Ocean Park 1, Gia Lâm, Hà Nội',
  hotline: '091 574 2269',
  hotlineRaw: '0915742269',
  zaloUrl: 'https://zalo.me/0915742269',
  copyright: 'DieuNgoc@Copyright',
} as const;

export const CATEGORY_LABELS: Record<CatalogCategory, string> = {
  nail: 'Làm Nail',
  hair: 'Làm Tóc',
  product: 'Sản phẩm',
};

export const CATEGORY_DEFAULT_IMAGES: Record<CatalogCategory, string> = {
  nail: '/src/assets/images/luna_nail_art_showcase_1796883568631.jpg',
  hair: '/src/assets/images/luna_hair_keratin_showcase_1796883568549.jpg',
  product: '/src/assets/images/luna_beauty_elixir_showcase_1796883571396.jpg',
};

export const CAMPAIGN_GOALS: CampaignGoal[] = [
  'Khuyến mãi khai trương / cuối tuần',
  'Giới thiệu dịch vụ mới',
  'Chăm sóc khách hàng cũ',
  'Chạy quảng cáo Google / Facebook / TikTok',
];

export const INITIAL_CATALOG_ITEMS: CatalogItem[] = [
  {
    id: 'luna-nail-1',
    name: 'Sơn Gel Cao Cấp & Design Nhũ Vàng Kim',
    category: 'nail',
    price: '280.000đ',
    promo: 'Giảm 15% khi đặt lịch trước qua Zalo',
    description:
      'Làm sạch da, tạo form chuẩn thẩm mỹ kết hợp sơn gel Hàn Quốc bền màu và vẽ nghệ thuật ánh vàng champagne.',
    images: [],
    source: 'Mặc định LUNA',
  },
  {
    id: 'luna-nail-2',
    name: 'Đắp Bột / Úp Móng Gel Form Tự Nhiên',
    category: 'nail',
    price: '420.000đ',
    promo: 'Tặng kèm dưỡng viền móng tinh dầu hữu cơ',
    description:
      'Tạo dáng móng thanh mảnh, nhẹ tay, độ bền cao và bảo vệ tối đa bề mặt móng thật.',
    images: [],
    source: 'Mặc định LUNA',
  },
  {
    id: 'luna-nail-3',
    name: 'Chăm Sóc Móng Tay Chân & Tẩy Tế Bào Chết Thảo Mộc',
    category: 'nail',
    price: '250.000đ',
    promo: 'Combo tay + chân giảm thêm 50.000đ',
    description:
      'Ngâm thảo mộc ấm, chăm sóc móng chuyên sâu kết hợp massage thư giãn bàn tay, bàn chân.',
    images: [],
    source: 'Mặc định LUNA',
  },
  {
    id: 'luna-hair-1',
    name: 'Phục Hồi Tóc Keratin Cao Cấp Chuẩn Salon',
    category: 'hair',
    price: '850.000đ',
    promo: 'Ưu đãi cuối tuần giảm 20% + hấp tinh chất miễn phí',
    description:
      'Tái cấu trúc sợi tóc hư tổn nặng do uốn nhuộm, mang lại mái tóc bóng mượt, vào nếp tự nhiên kéo dài.',
    images: [],
    source: 'Mặc định LUNA',
  },
  {
    id: 'luna-hair-2',
    name: 'Cắt Tạo Kiểu & Uốn / Nhuộm Thời Thượng',
    category: 'hair',
    price: '680.000đ',
    promo: 'Tặng gội massage dưỡng sinh trị giá 150.000đ',
    description:
      'Tư vấn kiểu tóc tôn đường nét khuôn mặt, sử dụng thuốc uốn nhuộm nhập khẩu dịu nhẹ, giữ ẩm sâu.',
    images: [],
    source: 'Mặc định LUNA',
  },
  {
    id: 'luna-hair-3',
    name: 'Gội Đầu Dưỡng Sinh Thảo Dược & Bấm Huyệt Cổ Vai Gáy',
    category: 'hair',
    price: '290.000đ',
    promo: 'Mua liệu trình 5 buổi tặng 1 buổi',
    description:
      'Làm sạch da đầu bằng nước thảo dược nấu mới mỗi ngày kết hợp bấm huyệt chuyên sâu giải tỏa căng thẳng.',
    images: [],
    source: 'Mặc định LUNA',
  },
  {
    id: 'luna-prod-1',
    name: 'Tinh Dầu Dưỡng Tóc Thảo Mộc Phục Hồi Chẻ Ngọn',
    category: 'product',
    price: '390.000đ',
    promo: 'Giảm 10% khi mua kèm dịch vụ làm tóc',
    description:
      'Chiết xuất tinh dầu argan và hoa trà thẩm thấu nhanh, không gây bết dính, lưu hương sang trọng cả ngày.',
    images: [],
    source: 'Mặc định LUNA',
  },
  {
    id: 'luna-prod-2',
    name: 'Serum Dưỡng Móng & Kem Dưỡng Da Tay Hương Ngọc Lan',
    category: 'product',
    price: '260.000đ',
    promo: 'Quà tặng tinh tế cho khách hàng thành viên',
    description:
      'Cung cấp vitamin E và biotin giúp móng chắc khỏe, mềm mịn vùng da quanh móng sau khi làm gel.',
    images: [],
    source: 'Mặc định LUNA',
  },
];

export const POSTER_STYLE_PRESETS = [
  {
    id: 'editorial-closeup',
    label: 'Cận cảnh nghệ thuật',
    promptHint: 'Macro editorial close-up beauty photography, crisp glossy texture, delicate gold highlights',
  },
  {
    id: 'luxury-spa',
    label: 'Không gian Spa 5 sao',
    promptHint: 'Wide serene luxury salon interior, emerald velvet chairs, brushed brass mirrors, warm morning light',
  },
  {
    id: 'product-flatlay',
    label: 'Flatlay sản phẩm',
    promptHint: 'Minimalist studio flatlay on honed ivory travertine stone, emerald glass vessels, eucalyptus shadows',
  },
  {
    id: 'promo-campaign',
    label: 'Poster chiến dịch',
    promptHint: 'High-fashion beauty campaign hero composition, balanced clean negative space for promotional layout',
  },
] as const;

/**
 * Compresses an uploaded image file client-side to a clean JPEG data URL (max 1024px)
 * so multimodal Gemini API calls remain fast and localStorage stays lightweight.
 */
export function compressImageFile(file: File, maxDimension = 1024, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Tệp không phải hình ảnh hợp lệ.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp hình ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Hình ảnh bị lỗi định dạng.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
