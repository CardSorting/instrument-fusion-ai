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

    const result = await model.generateContent([prompt, {
      inlineData: {
        data: imageUrl.split(',')[1], // Remove data:image/...;base64, prefix
        mimeType: "image/png"
      }
    }]);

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
      // Fallback: create a basic song analysis that reflects the instrument
      const defaultGenre = instrument.category === 'String' ? 'folk' :
                           instrument.category === 'Wind' ? 'jazz' :
                           instrument.category === 'Percussion' ? 'world' :
                           instrument.category === 'Electronic' ? 'electronic' :
                           instrument.category === 'Keyboard' ? 'classical' : 'folk';
      
      const supportingInstruments = instrument.category === 'String' ? ['acoustic guitar', 'piano'] :
                                  instrument.category === 'Wind' ? ['piano', 'double bass'] :
                                  instrument.category === 'Percussion' ? ['guitar', 'bass'] :
                                  instrument.category === 'Electronic' ? ['synthesizer', 'drum machine'] :
                                  instrument.category === 'Keyboard' ? ['strings', 'woodwinds'] : ['guitar', 'drums'];
      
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
