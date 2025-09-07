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
  
  console.log("FAL_KEY is configured:", !!FAL_KEY);
  console.log("FAL client configured:", !!fal);

  try {
    onProgress?.("Preparing song generation...");

    // Convert genre and mood to Sonauto tags, including the selected instrument
    const tags = convertToSonautoTags(analysis.genre, analysis.mood, analysis.tempo, instrument);
    
    onProgress?.("Submitting request to Sonauto...");

    const inputParams = {
      tags: tags,
      lyrics_prompt: analysis.lyrics,
      prompt_strength: 2.0,
      balance_strength: 0.7,
      num_songs: 1,
      output_format: "mp3",
      output_bit_rate: 320,
      bpm: convertTempoToBPM(analysis.tempo)
    };
    
    console.log("Sonauto input parameters:", JSON.stringify(inputParams, null, 2));

    const result = await fal.subscribe("sonauto/v2/text-to-music", {
      input: inputParams,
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

    console.log("Full Sonauto response:", JSON.stringify(result, null, 2));
    
    // Check if result exists and has the expected structure
    if (!result) {
      throw new Error("No response received from Sonauto API");
    }
    
    // Handle both nested (result.data) and direct response structures
    const responseData = result.data || result;
    
    // Type-safe access to audio array
    const audioArray = (responseData as any).audio;
    if (!audioArray || !Array.isArray(audioArray) || audioArray.length === 0) {
      console.error("Sonauto response missing or invalid audio array:", {
        hasData: !!result.data,
        hasDirectAudio: !!(result as any).audio,
        responseDataKeys: Object.keys(responseData),
        audioType: typeof (responseData as any).audio,
        audioIsArray: Array.isArray((responseData as any).audio),
        audioLength: Array.isArray((responseData as any).audio) ? (responseData as any).audio.length : 'N/A',
        fullResult: result
      });
      throw new Error("Sonauto API response missing or invalid audio array");
    }
    
    const audioData = audioArray[0]; // Get the first audio file
    if (!audioData || !audioData.url) {
      console.error("Sonauto response missing audio URL:", {
        audioData: audioData,
        fullResult: result
      });
      throw new Error("Sonauto API response missing audio URL");
    }

    return {
      audioUrl: audioData.url,
      seed: (responseData as any).seed,
      tags: (responseData as any).tags,
      lyrics: (responseData as any).lyrics,
      fileSize: audioData.file_size,
      fileName: audioData.file_name
    };
  } catch (error) {
    console.error('Error in generateSongWithSonauto:', error);
    
    // Log additional error details for debugging
    if (error && typeof error === 'object') {
      if ('message' in error) {
        console.error('Error message:', error.message);
      }
      if ('status' in error) {
        console.error('Error status:', error.status);
      }
      if ('response' in error) {
        console.error('Error response:', error.response);
      }
    }
    
    throw new Error(`Failed to generate song: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

// Helper function to convert genre, mood, tempo, and instrument to Sonauto tags
const convertToSonautoTags = (genre: string, mood: string, tempo: string, instrument: { name: string; category: string }): string[] => {
  const tags: string[] = [];
  
  // Map specific instruments to their actual Sonauto tags
  const instrumentTagMap: Record<string, string[]> = {
    // String instruments from Sonauto tags
    'Guitar': ['guitar', 'acoustic guitar', 'electric guitar', 'strings'],
    'Acoustic Guitar': ['acoustic guitar', 'guitar', 'fingerstyle guitar', 'acoustic'],
    'Electric Guitar': ['electric guitar', 'guitar', 'rock'],
    'Violin': ['violin', 'strings', 'classical', 'violin concertos'],
    'Cello': ['cello', 'strings', 'classical', 'chamber'],
    'Double Bass': ['double bass', 'bass', 'jazz', 'strings'],
    'Banjo': ['banjo', 'folk', 'bluegrass', 'country'],
    'Ukulele': ['ukulele', 'folk', 'acoustic', 'hawaiian'],
    'Harp': ['harp', 'classical', 'celtic', 'ethereal'],
    'Sitar': ['sitar', 'indian classical', 'world', 'modal'],
    'Mandolin': ['mandolin', 'folk', 'bluegrass', 'strings'],
    'Viola': ['viola', 'strings', 'classical', 'chamber'],
    'Lute': ['lute', 'renaissance', 'baroque', 'classical'],
    'Koto': ['world', 'japanese', 'traditional', 'ambient'],

    // Keyboard instruments
    'Piano': ['piano', 'piano solo', 'classical', 'jazz'],
    'Electric Piano': ['electric piano', 'jazz', 'soul', 'funk'],
    'Accordion': ['accordion', 'folk', 'polka', 'world'],
    'Pipe Organ': ['pipe organ', 'classical', 'sacred', 'baroque'],
    'Harpsichord': ['harpsichord', 'baroque', 'classical', 'renaissance'],
    'Melodica': ['melodica', 'dub', 'reggae', 'experimental'],
    'Celesta': ['celesta', 'classical', 'orchestral', 'ethereal'],

    // Wind instruments
    'Saxophone': ['saxophone', 'jazz', 'tenor saxophone', 'alto saxophone'],
    'Trumpet': ['trumpet', 'jazz', 'brass', 'fanfare'],
    'French Horn': ['french horn', 'classical', 'brass', 'orchestral'],
    'Clarinet': ['clarinet', 'classical', 'jazz', 'woodwind'],
    'Flute': ['flute', 'classical', 'transverse flute', 'woodwind'],
    'Trombone': ['trombone', 'jazz', 'brass', 'swing'],
    'Tuba': ['tuba', 'brass', 'classical', 'marching band'],
    'Oboe': ['oboe', 'classical', 'baroque', 'woodwind'],
    'Pan Flute': ['world', 'new age', 'andean', 'folk'],
    'Harmonica': ['harmonica', 'blues', 'folk', 'country'],
    'Bagpipes': ['bagpipe', 'celtic', 'folk', 'traditional'],
    'Didgeridoo': ['didgeridoo', 'aboriginal', 'world', 'ambient'],

    // Percussion instruments  
    'Drum Kit': ['drums', 'drums (drum set)', 'rock', 'rhythmic'],
    'Bongos': ['bongos', 'latin', 'percussion', 'world'],
    'Conga Drum': ['congas', 'latin', 'percussion', 'afro-cuban'],
    'Maracas': ['maracas', 'latin', 'percussion', 'tropical'],
    'Tambourine': ['tambourine', 'folk', 'percussion', 'rhythmic'],
    'Xylophone': ['xylophone', 'percussion', 'orchestral', 'melodic'],
    'Gong': ['gong', 'ambient', 'world', 'meditation'],
    'Triangle': ['triangle', 'orchestral', 'percussion', 'classical'],
    'Steel Drums': ['steel band', 'caribbean', 'tropical', 'percussion'],
    'Cowbell': ['cowbell', 'latin', 'percussion', 'salsa'],
    'Castanets': ['percussion', 'spanish', 'flamenco', 'dance'],
    'Cymbals': ['cymbal', 'orchestral', 'percussion', 'dramatic'],

    // Electronic instruments
    'Synthesizer': ['synthesizer', 'electronic', 'synthwave', 'ambient'],
    'DJ Mixer': ['electronic', 'dance', 'techno', 'house'],
    'Drum Machine': ['drum machine', 'electronic', 'beats', 'hip hop'],
    'Theremin': ['theremin', 'electronic', 'experimental', 'sci-fi'],
    'Sampler': ['sampler', 'electronic', 'hip hop', 'experimental'],
    'Vocoder': ['vocoder', 'electronic', 'robot', 'funk'],
    'Keytar': ['electronic', 'synthpop', '1980s', 'rock'],

    // Vocal
    'Microphone': ['vocal', 'singing', 'pop', 'performance'],
    'Megaphone': ['vocal', 'punk', 'protest', 'aggressive'],
    'Beatboxing': ['beatboxing', 'vocal', 'hip hop', 'rhythm'],
    'Yodeling': ['yodeling', 'folk', 'country', 'traditional'],
    'Opera Singing': ['opera', 'classical', 'vocal', 'dramatic'],
    'Whistling': ['whistling', 'folk', 'playful', 'acoustic']
  };

  // Add instrument-specific tags first (highest priority)
  const instrumentTags = instrumentTagMap[instrument.name] || [instrument.name.toLowerCase()];
  console.log('Adding instrument tags:', instrumentTags);
  tags.push(...instrumentTags);
  
  // Add category-based characteristics using actual Sonauto tags
  const categoryTags: Record<string, string[]> = {
    'String': ['strings', 'melodic', 'acoustic', 'chamber'],
    'Wind': ['woodwind', 'brass', 'wind instruments', 'orchestral'], 
    'Percussion': ['percussion', 'drums', 'rhythmic'],
    'Keyboard': ['piano', 'keyboard', 'classical'],
    'Electronic': ['electronic', 'ambient'],
    'Vocal': ['vocal', 'melodic']
  };
  
  if (categoryTags[instrument.category]) {
    tags.push(...categoryTags[instrument.category]);
  }

  // Genre-based tags using actual Sonauto tags
  const genreTags: Record<string, string[]> = {
    'rock': ['rock', 'classic rock', 'melodic', 'energetic'],
    'pop': ['pop', 'melodic', 'catchy', 'contemporary'],
    'jazz': ['jazz', 'swing', 'smooth jazz', 'instrumental'],
    'folk': ['folk', 'acoustic', 'traditional', 'storytelling'],
    'electronic': ['electronic', 'ambient', 'experimental electronic', 'atmospheric'],
    'classical': ['classical', 'orchestral', 'chamber', 'baroque'],
    'blues': ['blues', 'soulful', 'emotional', 'traditional'],
    'country': ['country', 'americana', 'traditional', 'acoustic'],
    'hip-hop': ['hip hop', 'rhythmic', 'urban', 'beats'],
    'reggae': ['reggae', 'roots reggae', 'rhythmic', 'caribbean'],
    'funk': ['funk', 'groove', 'rhythmic', 'bass'],
    'soul': ['soul', 'soulful', 'emotional', 'vocal'],
    'r&b': ['r&b', 'smooth', 'contemporary r&b', 'melodic'],
    'metal': ['metal', 'heavy metal', 'aggressive', 'powerful'],
    'punk': ['punk', 'energetic', 'fast', 'rebellious'],
    'indie': ['indie', 'alternative', 'independent', 'eclectic'],
    'ambient': ['ambient', 'atmospheric', 'meditative', 'ethereal'],
    'world': ['world', 'ethnic', 'traditional', 'global']
  };

  // Mood-based tags using actual Sonauto tags
  const moodTags: Record<string, string[]> = {
    'energetic': ['energetic', 'uplifting', 'powerful', 'anthemic'],
    'melancholic': ['melancholic', 'sad', 'emotional', 'longing'],
    'joyful': ['happy', 'joyful', 'uplifting', 'optimistic'],
    'mysterious': ['mysterious', 'dark', 'atmospheric', 'ominous'],
    'romantic': ['romantic', 'love', 'sentimental', 'passionate'],
    'aggressive': ['aggressive', 'angry', 'heavy'],
    'peaceful': ['peaceful', 'calm', 'serene', 'relaxing'],
    'nostalgic': ['nostalgic', 'bittersweet', 'vintage', 'melancholy'],
    'dramatic': ['dramatic', 'epic', 'cinematic', 'powerful'],
    'playful': ['playful', 'fun', 'quirky', 'humorous'],
    'passionate': ['passionate', 'emotional', 'powerful']
  };

  // Tempo-based tags using actual Sonauto tags
  const tempoTags: Record<string, string[]> = {
    'very fast': ['fast', 'energetic', 'upbeat'],
    'fast': ['fast', 'upbeat', 'energetic'],
    'moderate': ['groove', 'upbeat'],
    'slow': ['slow', 'mellow', 'relaxed', 'gentle'],
    'very slow': ['slow', 'peaceful', 'meditative', 'ambient']
  };

  // Add genre tags (all are compatible since they're now style-based, not instrument-specific)
  if (genreTags[genre.toLowerCase()]) {
    tags.push(...genreTags[genre.toLowerCase()]);
  }

  // Add mood tags
  if (moodTags[mood.toLowerCase()]) {
    tags.push(...moodTags[mood.toLowerCase()]);
  }

  // Add tempo tags
  if (tempoTags[tempo.toLowerCase()]) {
    console.log(`Adding tempo tags for ${tempo}:`, tempoTags[tempo.toLowerCase()]);
    tags.push(...tempoTags[tempo.toLowerCase()]);
  }

  console.log('All tags before filtering:', tags);

  // Remove duplicates, prioritize instrument tags, and limit to optimal number for Sonauto
  const uniqueTags = [...new Set(tags)];
  
  // List of known invalid tags to filter out (tags that Sonauto doesn't recognize)
  const invalidTags = [
    'moderate', 'balanced', 'steady', 'harmonic', 'synthesized', 
    'digital', 'voice', 'rapid'
  ];
  
  // Filter out invalid tags
  const validTags = uniqueTags.filter(tag => !invalidTags.includes(tag));
  
  // Prioritize tags: instrument-specific first, then category, then style (genre/mood/tempo)
  const instrumentSpecificTags = validTags.slice(0, 4); // First 4 are instrument-specific
  const otherTags = validTags.slice(4);
  
  // Combine with priority order and limit to 8 tags (optimal for Sonauto)
  const finalTags = [...instrumentSpecificTags, ...otherTags].slice(0, 8);
  
  console.log('Tags before filtering:', uniqueTags);
  console.log('Tags after filtering:', validTags);
  console.log('Final generated tags for Sonauto:', finalTags);
  
  return finalTags;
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
