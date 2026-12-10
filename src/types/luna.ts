export type CatalogCategory = 'nail' | 'hair' | 'product';

export interface CatalogItem {
  id: string;
  name: string;
  category: CatalogCategory;
  price: string;
  promo: string;
  description: string;
  images: string[];
  source?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export type CampaignGoal =
  | 'Khuyến mãi khai trương / cuối tuần'
  | 'Giới thiệu dịch vụ mới'
  | 'Chăm sóc khách hàng cũ'
  | 'Chạy quảng cáo Google / Facebook / TikTok';

export type VideoDuration = '15s' | '30s' | '45s';

export interface FacebookZaloContent {
  headline: string;
  body: string;
  cta: string;
  zaloBroadcast: string;
  hashtags: string[];
}

export interface GoogleAdsContent {
  headlines: string[];
  shortDescriptions: string[];
  longDescriptions: string[];
}

export interface VideoScene {
  sceneNumber: number;
  stage: string;
  timeRange: string;
  visualDirection: string;
  vbeeVoiceover: string;
  aiVisualPrompt: string;
}

export interface VideoScriptContent {
  title: string;
  totalDuration: string;
  musicMood: string;
  scenes: VideoScene[];
}

export interface CampaignResult {
  facebookZalo: FacebookZaloContent;
  googleAds: GoogleAdsContent;
  videoScript: VideoScriptContent;
  generatedAt?: string;
  modelUsed?: string;
}

export interface GeneratedPoster {
  id: string;
  imageDataUrl: string;
  prompt: string;
  aspectRatio: string;
  modelUsed: string;
  createdAt: string;
}

export type StudioTab = 'facebook' | 'google' | 'video' | 'poster' | 'qr';
