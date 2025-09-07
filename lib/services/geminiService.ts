import { GoogleGenerativeAI } from "@google/generative-ai";
import type { Instrument } from "../types";

// Safely access environment variables to avoid "process is not defined" errors in the browser.
const API_KEY = typeof process !== 'undefined' ? process.env.API_KEY : undefined;

if (!API_KEY) {
  console.warn("API_KEY environment variable is not set. Gemini service will not work.");
}

const genAI = API_KEY ? new GoogleGenerativeAI(API_KEY) : null;

export interface SongAnalysis {
  lyrics: string;
  mood: string;
  genre: string;
  tempo: string;
  instruments: string[];
  description: string;
}

const downloadImageAsBase64 = async (imageUrl: string): Promise<{ data: string; mimeType: string }> => {
  const maxRetries = 3;
  const timeoutMs = 30000; // 30 seconds timeout
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Downloading image (attempt ${attempt}/${maxRetries}): ${imageUrl}`);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      
      const response = await fetch(imageUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'InstrumentFusionAI/1.0'
        }
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`Failed to download image: ${response.status} ${response.statusText}`);
      }
      
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.startsWith('image/')) {
        throw new Error(`Invalid content type: ${contentType}. Expected image/*`);
      }
      
      const arrayBuffer = await response.arrayBuffer();
      
      // Check file size (Gemini has limits)
      const maxSizeBytes = 20 * 1024 * 1024; // 20MB limit for Gemini
      if (arrayBuffer.byteLength > maxSizeBytes) {
        throw new Error(`Image too large: ${arrayBuffer.byteLength} bytes. Maximum allowed: ${maxSizeBytes} bytes`);
      }
      
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      
      console.log(`Successfully downloaded image: ${arrayBuffer.byteLength} bytes (${base64.length} base64 chars), type: ${contentType}`);
      
      return {
        data: base64,
        mimeType: contentType
      };
    } catch (error) {
      console.error(`Image download attempt ${attempt} failed:`, error);
      
      if (attempt === maxRetries) {
        throw new Error(`Failed to download image after ${maxRetries} attempts: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
      
      // Wait before retrying (exponential backoff)
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  // This should never be reached, but TypeScript requires it
  throw new Error('Unexpected error in downloadImageAsBase64');
};

export const analyzeImageForSong = async (
  imageUrl: string,
  instrument: Instrument
): Promise<SongAnalysis> => {
  if (!genAI) {
    throw new Error("API_KEY environment variable is not set.");
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `You are a creative songwriter and music producer. Analyze this image of a musician playing a ${instrument.name} (${instrument.category} instrument) and write a complete song that authentically captures the sound and character of this instrument.

The image shows a musician with a ${instrument.name}. Look at:
- The setting and atmosphere
- The musician's expression and pose
- The instrument and how it's being played
- The overall mood and energy
- Any visual elements that tell a story

IMPORTANT: The song must authentically represent the ${instrument.name}. Consider:
- ${instrument.category} instruments have specific tonal qualities and playing techniques
- The musical genre should complement the ${instrument.name}'s natural sound
- The tempo should match what works well for ${instrument.name}
- Additional instruments should harmonize with ${instrument.name}, not overshadow it

Write a complete song with:
1. **Lyrics**: 2-3 verses and a chorus that capture the story, mood, and energy of the scene, referencing the ${instrument.name} specifically
2. **Mood**: The emotional tone that suits ${instrument.name} (e.g., "energetic", "melancholic", "joyful", "mysterious")
3. **Genre**: The musical style that best showcases ${instrument.name} (e.g., "rock", "folk", "jazz", "electronic", "classical")
4. **Tempo**: The speed that complements ${instrument.name}'s natural playing style (e.g., "fast", "moderate", "slow", "very fast")
5. **Instruments**: Additional instruments that would complement and support the ${instrument.name}, ensuring it remains the focal point
6. **Description**: A brief description focusing on how the ${instrument.name} drives the musical story

Format your response as JSON:
{
  "lyrics": "Verse 1...\nChorus...\nVerse 2...\nChorus...\nVerse 3...\nChorus...",
  "mood": "energetic",
  "genre": "rock",
  "tempo": "fast",
  "instruments": ["drums", "bass", "electric guitar"],
  "description": "A song about a passionate musician lost in the moment of performance"
}

Make the lyrics engaging, emotional, and tell a story that connects to what you see in the image.`;

    // Handle both data URLs and HTTP URLs
    let imageData: { data: string; mimeType: string };
    
    if (imageUrl.startsWith('data:image/')) {
      // Handle base64 data URL
      const [header, data] = imageUrl.split(',');
      const mimeType = header.match(/data:([^;]+)/)?.[1] || 'image/png';
      imageData = { data, mimeType };
    } else if (imageUrl.startsWith('http')) {
      // Handle HTTP URL - download and convert to base64
      console.log(`Downloading image for Gemini analysis: ${imageUrl}`);
      imageData = await downloadImageAsBase64(imageUrl);
    } else {
      throw new Error(`Unsupported image URL format: ${imageUrl}`);
    }

    const maxRetries = 3;
    let result;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Calling Gemini API (attempt ${attempt}/${maxRetries})`);
        
        result = await model.generateContent([prompt, {
          inlineData: {
            data: imageData.data,
            mimeType: imageData.mimeType
          }
        }]);

        break; // Success, exit retry loop
      } catch (error) {
        console.error(`Gemini API attempt ${attempt} failed:`, error);
        
        if (attempt === maxRetries) {
          throw error; // Re-throw the last error
        }
        
        // Check if it's a retryable error
        const errorMessage = error instanceof Error ? error.message : String(error);
        const isRetryableError = 
          errorMessage.includes('400 Bad Request') ||
          errorMessage.includes('500') ||
          errorMessage.includes('503') ||
          errorMessage.includes('timeout') ||
          errorMessage.includes('network');
        
        if (!isRetryableError) {
          throw error; // Don't retry non-retryable errors
        }
        
        // Wait before retrying (exponential backoff)
        const delay = Math.min(2000 * Math.pow(2, attempt - 1), 10000);
        console.log(`Waiting ${delay}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    if (!result) {
      throw new Error('Failed to get result from Gemini API');
    }

    const response = await result.response;
    const text = response.text();

    // Try to parse JSON from the response
    let songAnalysis: SongAnalysis;
    try {
      // Extract JSON from the response (in case there's extra text)
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        songAnalysis = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse JSON from Gemini response:", text);
      // Fallback: create instrument-specific song analysis using best-fit genres
      const instrumentGenreMap: Record<string, string> = {
        // String instruments
        'Acoustic Guitar': 'folk',
        'Electric Guitar': 'rock', 
        'Violin': 'classical',
        'Cello': 'classical',
        'Double Bass': 'jazz',
        'Banjo': 'country',
        'Ukulele': 'folk',
        'Harp': 'classical',
        'Sitar': 'world',
        'Mandolin': 'folk',
        'Viola': 'classical',
        'Lute': 'classical',
        'Koto': 'world',
        
        // Keyboard instruments
        'Piano': 'classical',
        'Electric Piano': 'jazz',
        'Accordion': 'folk',
        'Pipe Organ': 'classical',
        'Harpsichord': 'classical',
        'Melodica': 'reggae',
        'Celesta': 'classical',
        
        // Wind instruments
        'Saxophone': 'jazz',
        'Trumpet': 'jazz',
        'French Horn': 'classical',
        'Clarinet': 'classical',
        'Flute': 'classical',
        'Trombone': 'jazz',
        'Tuba': 'classical',
        'Oboe': 'classical',
        'Pan Flute': 'world',
        'Harmonica': 'blues',
        'Bagpipes': 'folk',
        'Didgeridoo': 'world',
        
        // Percussion instruments
        'Drum Kit': 'rock',
        'Bongos': 'world',
        'Conga Drum': 'world',
        'Maracas': 'world',
        'Tambourine': 'folk',
        'Xylophone': 'classical',
        'Gong': 'ambient',
        'Triangle': 'classical',
        'Steel Drums': 'reggae',
        'Cowbell': 'world',
        'Castanets': 'world',
        'Cymbals': 'classical',
        
        // Electronic instruments
        'Synthesizer': 'electronic',
        'DJ Mixer': 'electronic',
        'Drum Machine': 'hip-hop',
        'Theremin': 'ambient',
        'Sampler': 'hip-hop',
        'Vocoder': 'funk',
        'Keytar': 'pop',
        
        // Vocal
        'Microphone': 'pop',
        'Megaphone': 'punk',
        'Beatboxing': 'hip-hop',
        'Yodeling': 'country',
        'Opera Singing': 'classical',
        'Whistling': 'folk'
      };
      
      const defaultGenre = instrumentGenreMap[instrument.name] || 
                          (instrument.category === 'String' ? 'folk' :
                           instrument.category === 'Wind' ? 'jazz' :
                           instrument.category === 'Percussion' ? 'world' :
                           instrument.category === 'Electronic' ? 'electronic' :
                           instrument.category === 'Keyboard' ? 'classical' : 'folk');
      
      // Create supporting instruments that complement the selected instrument
      const instrumentSupportMap: Record<string, string[]> = {
        // String instruments get rhythmic and harmonic support
        'Acoustic Guitar': ['piano', 'light percussion'],
        'Electric Guitar': ['bass', 'drums'],
        'Violin': ['piano', 'cello'],
        'Cello': ['piano', 'violin'],
        'Double Bass': ['piano', 'drums'],
        'Banjo': ['fiddle', 'acoustic guitar'],
        'Ukulele': ['light percussion', 'acoustic guitar'],
        'Harp': ['strings', 'flute'],
        'Sitar': ['tabla', 'tanpura'],
        'Mandolin': ['guitar', 'fiddle'],
        
        // Wind instruments get harmonic foundation
        'Saxophone': ['piano', 'bass', 'drums'],
        'Trumpet': ['piano', 'trombone'],
        'French Horn': ['strings', 'woodwinds'],
        'Clarinet': ['piano', 'strings'],
        'Flute': ['harp', 'strings'],
        'Trombone': ['trumpet', 'rhythm section'],
        'Harmonica': ['acoustic guitar', 'bass'],
        
        // Percussion gets melodic instruments
        'Drum Kit': ['bass', 'guitar'],
        'Bongos': ['bass', 'piano'],
        'Steel Drums': ['bass', 'guitar'],
        
        // Electronic gets supporting electronics
        'Synthesizer': ['drum machine', 'bass synth'],
        'DJ Mixer': ['electronic beats', 'bass'],
        'Drum Machine': ['synthesizer', 'bass'],
        
        // Vocal gets full band support
        'Microphone': ['guitar', 'piano', 'bass', 'drums'],
        'Beatboxing': ['minimal instrumentation']
      };
      
      const supportingInstruments = instrumentSupportMap[instrument.name] || 
                                  (instrument.category === 'String' ? ['piano', 'light percussion'] :
                                   instrument.category === 'Wind' ? ['piano', 'strings'] :
                                   instrument.category === 'Percussion' ? ['bass', 'guitar'] :
                                   instrument.category === 'Electronic' ? ['synthesizer', 'electronic beats'] :
                                   instrument.category === 'Keyboard' ? ['strings', 'light percussion'] : ['guitar', 'drums']);
      
      songAnalysis = {
        lyrics: `Verse 1:\nMy ${instrument.name} sings its ancient song\n${instrument.category} magic all along\nEvery note carries stories untold\nIn my hands, the music unfolds\n\nChorus:\nThis ${instrument.name} and me, we're one\nOur musical journey has just begun\nWith every chord, with every sound\nIn this moment, I am found\n\nVerse 2:\nThe ${instrument.name} speaks what words cannot say\nGuiding my soul in its own special way\nFrom ${instrument.category} traditions of old\nA new story is waiting to be told\n\nChorus:\nThis ${instrument.name} and me, we're one\nOur musical journey has just begun\nWith every chord, with every sound\nIn this moment, I am found`,
        mood: "passionate",
        genre: defaultGenre,
        tempo: "moderate",
        instruments: supportingInstruments,
        description: `A heartfelt ${defaultGenre} song showcasing the unique voice of the ${instrument.name}, a ${instrument.category} instrument with rich tonal qualities`
      };
    }

    return songAnalysis;
  } catch (error) {
    console.error('Error in analyzeImageForSong:', error);
    throw new Error(`Failed to analyze image for song: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

export const generateSongPrompt = (analysis: SongAnalysis): string => {
  return `A ${analysis.genre} song with a ${analysis.mood} mood and ${analysis.tempo} tempo. The song features ${analysis.instruments.join(', ')} and tells the story: ${analysis.description}`;
};
