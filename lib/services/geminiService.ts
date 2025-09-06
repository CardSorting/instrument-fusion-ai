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

    const prompt = `You are a creative songwriter and music producer. Analyze this image of a musician playing a ${instrument.name} and write a complete song about what you see.

The image shows a musician with a ${instrument.name}. Look at:
- The setting and atmosphere
- The musician's expression and pose
- The instrument and how it's being played
- The overall mood and energy
- Any visual elements that tell a story

Write a complete song with:
1. **Lyrics**: 2-3 verses and a chorus that capture the story, mood, and energy of the scene
2. **Mood**: The emotional tone (e.g., "energetic", "melancholic", "joyful", "mysterious")
3. **Genre**: The musical style (e.g., "rock", "folk", "jazz", "electronic", "classical")
4. **Tempo**: The speed (e.g., "fast", "moderate", "slow", "very fast")
5. **Instruments**: Additional instruments that would complement the ${instrument.name} (e.g., ["drums", "bass", "guitar"])
6. **Description**: A brief description of what the song is about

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
      // Fallback: create a basic song analysis
      songAnalysis = {
        lyrics: `Verse 1:\nPlaying my ${instrument.name} with all my heart\nLost in the music, this is where I start\n\nChorus:\nThis is my moment, this is my song\nWith every note, I know I belong\n\nVerse 2:\nThe melody flows through my soul\nThis instrument makes me feel whole\n\nChorus:\nThis is my moment, this is my song\nWith every note, I know I belong`,
        mood: "energetic",
        genre: "rock",
        tempo: "moderate",
        instruments: ["drums", "bass"],
        description: `A song about a passionate musician playing the ${instrument.name}`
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
