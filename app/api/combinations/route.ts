import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from "@google/genai";
import * as fs from "node:fs";
import * as path from "node:path";
import db from '@/lib/database';
import type { Instrument, SavedCombination, GeneratedResult } from '@/lib/types';

// Helper function to load and convert image to base64
const loadImageAsBase64 = (imagePath: string): string => {
  try {
    // Handle both local paths and URLs
    if (imagePath.startsWith('/instruments/')) {
      // Local image path - read from public directory
      const fullPath = path.join(process.cwd(), 'public', imagePath);
      const imageData = fs.readFileSync(fullPath);
      return imageData.toString('base64');
    } else if (imagePath.startsWith('http')) {
      // For external URLs, we'll need to fetch them
      // For now, we'll skip external images and use text description
      throw new Error('External images not supported in this context');
    } else {
      throw new Error(`Unsupported image path: ${imagePath}`);
    }
  } catch (error) {
    console.warn(`Failed to load image ${imagePath}:`, error);
    throw error;
  }
};

// Generate a music video thumbnail of user playing an instrument
const generateMusicVideoThumbnail = async (
  instrument: Instrument,
  userPhoto: string
): Promise<string> => {
  const API_KEY = process.env.API_KEY;
  if (!API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  try {
    // Check if instrument has image URL
    if (!instrument.imageUrl) {
      throw new Error('Instrument is missing image URL');
    }

    // Load the instrument image
    const instrumentBase64 = loadImageAsBase64(instrument.imageUrl);

    // Extract base64 data from user photo
    const userPhotoBase64 = userPhoto.includes('data:') 
      ? userPhoto.split(',')[1] 
      : userPhoto;

    // Create the image generation prompt for music video thumbnail
    const musicVideoPrompt = [
      { 
        text: `Create an exciting music video thumbnail featuring the person from the user photo playing a ${instrument.name}. 
               The scene should be dynamic and energetic, like a professional music video.
               The person should be in an expressive, engaging pose while playing the instrument.
               Use dramatic lighting, vibrant colors, and a concert-like atmosphere.
               The background should be visually striking - think concert stage, studio with neon lights, or outdoor performance venue.
               The image should capture the energy and passion of live music performance.
               Make it look like a thumbnail for a viral music video on social media.
               High quality, photorealistic, and visually stunning.` 
      },
      {
        inlineData: {
          mimeType: "image/png",
          data: instrumentBase64,
        },
      },
      {
        inlineData: {
          mimeType: "image/png",
          data: userPhotoBase64,
        },
      }
    ];

    const imageResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: musicVideoPrompt,
    });

    const imagePart = imageResponse.candidates?.[0]?.content?.parts?.find(part => part.inlineData);

    if (!imagePart?.inlineData?.data) {
      throw new Error("API did not return a valid music video thumbnail.");
    }
    
    return `data:image/png;base64,${imagePart.inlineData.data}`;
  } catch (error) {
    console.error('Error in generateMusicVideoThumbnail:', error);
    throw error;
  }
};

const generateMusicVideo = async (
  instrument: Instrument, 
  userPhoto?: string
): Promise<GeneratedResult> => {
  const API_KEY = process.env.API_KEY;
  if (!API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  // Prompt for the text generation model - music video description
  const textPrompt = `You are a music video director and creative writer. Create an exciting concept for a music video featuring someone playing a ${instrument.name}. 
                      Write a compelling description of the music video concept, including the style, mood, and visual elements. 
                      Make it sound like a viral music video that would get millions of views on social media.
                      The description should be engaging and capture the energy of the performance.
                      Format the response as: **Video Title:** [Creative Title] followed by the description.`;

  try {
    if (!userPhoto) {
      throw new Error('User photo is required for music video generation');
    }

    // Generate the music video thumbnail
    console.log('Generating music video thumbnail...');
    const thumbnailImage = await generateMusicVideoThumbnail(instrument, userPhoto);

    // Generate the text description
    const textResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: textPrompt,
    });

    const generatedText = textResponse.text;

    if (!generatedText) {
      throw new Error("API did not return valid text description.");
    }

    return {
      image: thumbnailImage,
      text: generatedText,
      userPhoto,
    };
  } catch (error) {
    console.error('Error in generateMusicVideo:', error);
    // Fallback to text-only generation if image loading fails
    console.log('Falling back to text-only generation...');
    
    const fallbackImagePrompt = `Create an exciting music video thumbnail featuring a musician playing a ${instrument.name}. 
             The scene should be dynamic and energetic, like a professional music video.
             Use dramatic lighting, vibrant colors, and a concert-like atmosphere.
             The background should be visually striking - think concert stage, studio with neon lights, or outdoor performance venue.
             The image should capture the energy and passion of live music performance.
             Make it look like a thumbnail for a viral music video on social media.
             High quality, photorealistic, and visually stunning.`;

    const [imageResponse, textResponse] = await Promise.all([
      ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: fallbackImagePrompt,
      }),
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: textPrompt,
      })
    ]);

    const imagePart = imageResponse.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
    const generatedText = textResponse.text;

    if (!imagePart?.inlineData?.data || !generatedText) {
      throw new Error("API did not return a valid image and text combination.");
    }
    
    const imageUrl = `data:image/png;base64,${imagePart.inlineData.data}`;

    return {
      image: imageUrl,
      text: generatedText,
      userPhoto,
    };
  }
};

// GET - Retrieve saved combinations
export async function GET() {
  try {
    const stmt = db.prepare(`
      SELECT * FROM combinations 
      ORDER BY created_at DESC 
      LIMIT 50
    `);
    const combinations = stmt.all() as SavedCombination[];
    
    return NextResponse.json({ combinations });
  } catch (error) {
    console.error('Error fetching combinations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch combinations' },
      { status: 500 }
    );
  }
}

// POST - Create new music video
export async function POST(request: NextRequest) {
  try {
    const { instrument, userPhoto } = await request.json() as {
      instrument: Instrument;
      userPhoto?: string;
    };

    if (!instrument) {
      return NextResponse.json(
        { error: 'Instrument is required' },
        { status: 400 }
      );
    }

    if (!userPhoto) {
      return NextResponse.json(
        { error: 'User photo is required for music video generation' },
        { status: 400 }
      );
    }

    // Generate the music video
    const result = await generateMusicVideo(instrument, userPhoto);

    // Save to database
    const stmt = db.prepare(`
      INSERT INTO combinations (
        instrument1_name, instrument1_emoji, instrument1_category,
        instrument2_name, instrument2_emoji, instrument2_category,
        generated_text, generated_image
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      instrument.name, instrument.emoji, instrument.category,
      'Music Video', '🎬', 'Video',
      result.text, result.image
    );

    // Update usage stats
    updateUsageStats(instrument.name);

    // Return the result with the database ID
    return NextResponse.json({
      id: info.lastInsertRowid,
      ...result,
      instrument
    });

  } catch (error) {
    console.error('Error creating music video:', error);
    return NextResponse.json(
      { error: 'Failed to create music video' },
      { status: 500 }
    );
  }
}

function updateUsageStats(instrumentName: string) {
  const updateStmt = db.prepare(`
    INSERT INTO usage_stats (instrument_name, usage_count, last_used_at)
    VALUES (?, 1, CURRENT_TIMESTAMP)
    ON CONFLICT(instrument_name) DO UPDATE SET
      usage_count = usage_count + 1,
      last_used_at = CURRENT_TIMESTAMP
  `);
  updateStmt.run(instrumentName);
}