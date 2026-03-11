export interface GeneratedContent {
  id: string;
  text: string;
  platform?: string;
}

export interface FormData {
  productName: string;
  productLink: string;
  productDescription?: string;
  tone?: string;
  template?: string; // New field for templates (AIDA, PAS, FAB)
  images: File[];
  imagePreviews: string[];
  contentCount: number;
  platform: 'facebook' | 'tiktok' | 'ecommerce' | 'email' | 'hashtag';
  isSpyMode?: boolean;
  competitorContent?: string;
}

export interface HistoryItem {
  id: string;
  userId?: string; // Added for Firebase
  timestamp: number;
  productName: string;
  productLink: string;
  productDescription?: string;
  tone?: string;
  platform?: 'facebook' | 'tiktok' | 'ecommerce' | 'email' | 'hashtag';
  results: GeneratedContent[];
  adTitles?: string[]; // New field for Facebook Ads
  thumbnail?: string;
}

export interface Persona {
  id: string;
  userId: string;
  name: string;
  description: string;
  createdAt: number;
}

export interface CustomTemplate {
  id: string;
  userId: string;
  name: string;
  structure: string; // The prompt structure
  createdAt: number;
}

export interface HashtagSet {
  id: string;
  userId: string;
  name: string;
  tags: string; // Space separated hashtags
  createdAt: number;
}

export enum LoadingState {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}