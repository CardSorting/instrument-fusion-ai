import { fal } from "@fal-ai/client";
import type { SongAnalysis } from "./geminiService";
import type { Instrument } from "../types";

// Safely access environment variables to avoid "process is not defined" errors in the browser.
const FAL_KEY = typeof process !== 'undefined' ? process.env.FAL_KEY : undefined;

if (FAL_KEY) {
  fal.config({
    credentials: FAL_KEY,
  });
}

export interface SongGenerationResult {
  audioUrl: string;
  seed: number;
  tags: string[];
  lyrics: string;
  fileSize: number;
  fileName: string;
}

export const generateSongWithSonauto = async (
  analysis: SongAnalysis,
  instrument: { name: string; category: string },
  onProgress?: (message: string) => void
): Promise<SongGenerationResult> => {
  if (!FAL_KEY) {
    throw new Error("FAL_KEY environment variable is not set.");
  }

  try {
    onProgress?.("Preparing song generation...");

    // Convert genre and mood to Sonauto tags, including the selected instrument
    const tags = convertToSonautoTags(analysis.genre, analysis.mood, analysis.tempo, instrument);
    
    // Create the prompt for Sonauto that emphasizes the selected instrument
    const prompt = `A ${analysis.genre} song featuring ${instrument.name} as the main instrument, with a ${analysis.mood} mood and ${analysis.tempo} tempo. The ${instrument.name} leads the melody while supported by ${analysis.instruments.join(', ')}. Story: ${analysis.description}`;

    onProgress?.("Submitting request to Sonauto...");

    const result = await fal.subscribe("sonauto/v2/text-to-music", {
      input: {
        prompt: prompt,
        tags: tags,
        lyrics_prompt: analysis.lyrics,
        prompt_strength: 2.0,
        balance_strength: 0.7,
        num_songs: 1,
        output_format: "mp3",
        output_bit_rate: "320",
        bpm: convertTempoToBPM(analysis.tempo)
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === "IN_PROGRESS") {
          update.logs.forEach((log) => {
            console.log(log.message);
            onProgress?.(log.message);
          });
        } else if (update.status === "COMPLETED") {
          onProgress?.("Song generation complete!");
        }
      },
    });

    const audioData = result?.data?.audio;
    if (!audioData || !audioData.url) {
      console.error("Sonauto response:", result);
      throw new Error("Failed to generate song. The API did not return an audio URL.");
    }

    return {
      audioUrl: audioData.url,
      seed: result.data.seed,
      tags: result.data.tags,
      lyrics: result.data.lyrics,
      fileSize: audioData.file_size,
      fileName: audioData.file_name
    };
  } catch (error) {
    console.error('Error in generateSongWithSonauto:', error);
    throw new Error(`Failed to generate song: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

// Helper function to convert genre, mood, tempo, and instrument to Sonauto tags
const convertToSonautoTags = (genre: string, mood: string, tempo: string, instrument: { name: string; category: string }): string[] => {
  const tags: string[] = [];
  
  // Always include the selected instrument as the primary tag
  tags.push(instrument.name.toLowerCase());
  
  // Add category-based characteristics to ensure instrument prominence
  const categoryTags: Record<string, string[]> = {
    'String': ['strings', 'melodic', 'acoustic'],
    'Wind': ['wind instruments', 'brass', 'woodwind'],
    'Percussion': ['rhythmic', 'drums', 'beats'],
    'Keyboard': ['piano', 'keys', 'harmonic'],
    'Electronic': ['electronic', 'synthesized', 'digital'],
    'Vocal': ['vocals', 'singing', 'voice']
  };
  
  if (categoryTags[instrument.category]) {
    tags.push(...categoryTags[instrument.category]);
  }

  // Genre-based tags
  const genreTags: Record<string, string[]> = {
    'rock': ['rock', 'electric guitar', 'drums'],
    'pop': ['pop', 'catchy', 'melodic'],
    'jazz': ['jazz', 'saxophone', 'piano'],
    'folk': ['folk', 'acoustic guitar', 'harmonica'],
    'electronic': ['electronic', 'synthesizer', 'drum machine'],
    'classical': ['classical', 'orchestral', 'piano'],
    'blues': ['blues', 'guitar', 'harmonica'],
    'country': ['country', 'acoustic guitar', 'fiddle'],
    'hip-hop': ['hip hop', 'rap', 'beat'],
    'reggae': ['reggae', 'guitar', 'drums'],
    'funk': ['funk', 'bass', 'drums'],
    'soul': ['soul', 'piano', 'vocals'],
    'r&b': ['r&b', 'smooth', 'vocals'],
    'metal': ['metal', 'heavy', 'electric guitar'],
    'punk': ['punk', 'fast', 'electric guitar'],
    'indie': ['indie', 'alternative', 'guitar'],
    'ambient': ['ambient', 'atmospheric', 'synthesizer'],
    'world': ['world music', 'ethnic', 'percussion']
  };

  // Mood-based tags
  const moodTags: Record<string, string[]> = {
    'energetic': ['energetic', 'upbeat', 'dynamic'],
    'melancholic': ['melancholic', 'sad', 'emotional'],
    'joyful': ['joyful', 'happy', 'uplifting'],
    'mysterious': ['mysterious', 'dark', 'atmospheric'],
    'romantic': ['romantic', 'love', 'soft'],
    'aggressive': ['aggressive', 'intense', 'powerful'],
    'peaceful': ['peaceful', 'calm', 'serene'],
    'nostalgic': ['nostalgic', 'retro', 'vintage'],
    'dramatic': ['dramatic', 'epic', 'cinematic'],
    'playful': ['playful', 'fun', 'light']
  };

  // Tempo-based tags
  const tempoTags: Record<string, string[]> = {
    'very fast': ['very fast', 'rapid', 'intense'],
    'fast': ['fast', 'upbeat', 'energetic'],
    'moderate': ['moderate', 'steady', 'balanced'],
    'slow': ['slow', 'relaxed', 'gentle'],
    'very slow': ['very slow', 'lento', 'peaceful']
  };

  // Add genre tags, but avoid conflicts with selected instrument
  if (genreTags[genre.toLowerCase()]) {
    const genreTagsForStyle = genreTags[genre.toLowerCase()].filter(tag => {
      // Keep the tag if it matches the selected instrument, or if it's not an instrument-specific tag
      return tag === instrument.name.toLowerCase() || 
             (!tag.includes('guitar') && !tag.includes('piano') && !tag.includes('saxophone') && !tag.includes('drums'));
    });
    tags.push(...genreTagsForStyle);
  }

  // Add mood tags
  if (moodTags[mood.toLowerCase()]) {
    tags.push(...moodTags[mood.toLowerCase()]);
  }

  // Add tempo tags
  if (tempoTags[tempo.toLowerCase()]) {
    tags.push(...tempoTags[tempo.toLowerCase()]);
  }

  // Remove duplicates and limit to reasonable number
  return [...new Set(tags)].slice(0, 10);
};

// Helper function to convert tempo description to BPM
const convertTempoToBPM = (tempo: string): number => {
  const tempoMap: Record<string, number> = {
    'very slow': 60,
    'slow': 80,
    'moderate': 120,
    'fast': 140,
    'very fast': 180
  };

  return tempoMap[tempo.toLowerCase()] || 120; // Default to moderate tempo
};
