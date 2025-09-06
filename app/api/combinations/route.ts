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

const combineInstruments = async (
  instrument1: Instrument, 
  instrument2: Instrument, 
  userPhoto?: string
): Promise<GeneratedResult> => {
  const API_KEY = process.env.API_KEY;
  if (!API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  // Prompt for the text generation model
  const textPrompt = `You are a creative luthier and musical inventor. You have just created a new instrument by combining a ${instrument1.name} and a ${instrument2.name}. Invent a creative name for this new instrument. Then, write a short, imaginative description of what it sounds like and what makes it unique. The name should be the first line of your response, formatted as: **Name:** [Invented Name]`;

  try {
    // Check if instruments have image URLs
    if (!instrument1.imageUrl || !instrument2.imageUrl) {
      throw new Error('One or both instruments are missing image URLs');
    }

    // Load the instrument images
    const instrument1Base64 = loadImageAsBase64(instrument1.imageUrl);
    const instrument2Base64 = loadImageAsBase64(instrument2.imageUrl);

    // Create the image generation prompt with actual instrument images
    const imagePrompt = [
      { 
        text: `Create a fantastical hybrid musical instrument by combining these two instruments: ${instrument1.name} and ${instrument2.name}. 
               The result should be a seamless fusion that maintains the essential characteristics of both instruments while creating something entirely new and magical. 
               Make it look like a real, playable instrument that a musician would be excited to perform with. 
               ${userPhoto ? 'Include the person from the uploaded photo as the musician playing this new instrument.' : 'Include a musician joyfully playing this new instrument.'}
               The scene should be dynamic and engaging, with the musician in an expressive pose that shows their excitement about this unique creation.
               The image should be high-quality, photorealistic, and showcase the instrument against a clean, neutral studio background to emphasize the performance.` 
      },
      {
        inlineData: {
          mimeType: "image/png",
          data: instrument1Base64,
        },
      },
      {
        inlineData: {
          mimeType: "image/png", 
          data: instrument2Base64,
        },
      }
    ];

    // Add user photo if provided
    if (userPhoto) {
      // Extract base64 data from data URL if needed
      const base64Data = userPhoto.includes('data:') 
        ? userPhoto.split(',')[1] 
        : userPhoto;
      
      imagePrompt.push({
        inlineData: {
          mimeType: "image/png",
          data: base64Data,
        },
      });
    }

    // Make the two API calls in parallel to save time
    const [imageResponse, textResponse] = await Promise.all([
      ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: imagePrompt,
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
  } catch (error) {
    console.error('Error in combineInstruments:', error);
    // Fallback to text-only generation if image loading fails
    console.log('Falling back to text-only generation...');
    
    const fallbackImagePrompt = `Create a fantastical hybrid musical instrument by combining these two instruments: ${instrument1.name} and ${instrument2.name}. 
             The result should be a seamless fusion that maintains the essential characteristics of both instruments while creating something entirely new and magical. 
             Make it look like a real, playable instrument that a musician would be excited to perform with. 
             ${userPhoto ? 'Include the person from the uploaded photo as the musician playing this new instrument.' : 'Include a musician joyfully playing this new instrument.'}
             The scene should be dynamic and engaging, with the musician in an expressive pose that shows their excitement about this unique creation.
             The image should be high-quality, photorealistic, and showcase the instrument against a clean, neutral studio background to emphasize the performance.`;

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

// POST - Create new combination
export async function POST(request: NextRequest) {
  try {
    const { instrument1, instrument2, userPhoto } = await request.json() as {
      instrument1: Instrument;
      instrument2: Instrument;
      userPhoto?: string;
    };

    if (!instrument1 || !instrument2) {
      return NextResponse.json(
        { error: 'Both instruments are required' },
        { status: 400 }
      );
    }

    // Generate the AI combination
    const result = await combineInstruments(instrument1, instrument2, userPhoto);

    // Save to database
    const stmt = db.prepare(`
      INSERT INTO combinations (
        instrument1_name, instrument1_emoji, instrument1_category,
        instrument2_name, instrument2_emoji, instrument2_category,
        generated_text, generated_image
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      instrument1.name, instrument1.emoji, instrument1.category,
      instrument2.name, instrument2.emoji, instrument2.category,
      result.text, result.image
    );

    // Update usage stats
    updateUsageStats(instrument1.name);
    updateUsageStats(instrument2.name);

    // Return the result with the database ID
    return NextResponse.json({
      id: info.lastInsertRowid,
      ...result,
      instrument1,
      instrument2
    });

  } catch (error) {
    console.error('Error creating combination:', error);
    return NextResponse.json(
      { error: 'Failed to create combination' },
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