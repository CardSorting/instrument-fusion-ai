
export type InstrumentCategory = 'String' | 'Keyboard' | 'Percussion' | 'Wind' | 'Electronic' | 'Vocal';

export interface Instrument {
  name: string;
  emoji: string;
  category: InstrumentCategory;
  imageUrl?: string; // Stock image URL from CDN
}

export interface GeneratedResult {
  image: string; // base64 data URL
  text?: string; // Optional description text
  userPhoto?: string; // User's uploaded photo (base64)
  videoUrl?: string; // URL of generated video with sound effects
}


export interface SavedCombination {
  id: number;
  instrument1_name: string;
  instrument1_emoji: string;
  instrument1_category: string;
  instrument2_name: string;
  instrument2_emoji: string;
  instrument2_category: string;
  generated_text: string;
  generated_image: string;
  generated_video?: string;
  created_at: string;
}

export interface UsageStats {
  id: number;
  instrument_name: string;
  usage_count: number;
  last_used_at: string;
}

export interface SongAnalysis {
  lyrics: string;
  mood: string;
  genre: string;
  tempo: string;
  instruments: string[];
  description: string;
}

export interface SongGenerationResult {
  audioUrl: string;
  seed: number;
  tags: string[];
  lyrics: string;
  fileSize: number;
  fileName: string;
}

export interface GeneratedSong {
  id: number;
  combinationId: number;
  lyrics: string;
  mood: string;
  genre: string;
  tempo: string;
  instruments: string[];
  description: string;
  audioUrl: string;
  seed: number;
  tags: string[];
  fileName: string;
  fileSize: number;
  createdAt: string;
}
