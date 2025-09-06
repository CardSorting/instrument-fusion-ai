import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from "@google/genai";
import { fal } from "@fal-ai/client";
import * as fs from "node:fs";
import * as path from "node:path";
import db from '@/lib/database';
import { uploadBase64ImageToB2, downloadAndUploadToB2, generateFileName } from '@/lib/services/storageService';
import { startMusicVideoWorkflow } from '@/lib/services/queueService';
import type { Instrument, SavedCombination, GeneratedResult } from '@/lib/types';

// Configure FAL
const FAL_KEY = process.env.FAL_KEY;
if (FAL_KEY) {
  fal.config({
    credentials: FAL_KEY,
  });
}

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

// Generate video from image using FAL
const generateVideo = async (
  imageUrl: string,
  description: string
): Promise<string> => {
  if (!FAL_KEY) {
    throw new Error("FAL_KEY environment variable is not set.");
  }

  const result = await fal.subscribe("fal-ai/pixverse/v5/image-to-video", {
    input: {
      prompt: `A short, animated music video of a musician playing an instrument. The scene is vibrant and energetic, capturing the essence of live performance. ${description}`,
      image_url: imageUrl,
      aspect_ratio: "16:9",
      resolution: "720p",
      duration: "5",
      camera_movement: "zoom_in",
    },
    logs: true,
    onQueueUpdate: (update) => {
      if (update.status === "IN_PROGRESS") {
        update.logs.forEach((log) => console.log(log.message));
      }
    },
  });

  const videoUrl = result?.data?.video?.url;
  if (!videoUrl) {
    throw new Error("Failed to generate video. The API did not return a video URL.");
  }

  return videoUrl;
};

// Add sound effects to video using FAL
const generateSoundEffect = async (videoUrl: string, description: string): Promise<string> => {
  if (!FAL_KEY) {
    throw new Error("FAL_KEY environment variable is not set.");
  }

  const soundPrompt = `Musical performance sound effects for a ${description}. Include instrument sounds, ambient music, and performance atmosphere.`;

  const result = await fal.subscribe("fal-ai/pixverse/v5/sound-effect", {
    input: {
      video_url: videoUrl,
      original_sound_switch: false, // Replace original audio
      prompt: soundPrompt,
    },
    logs: true,
    onQueueUpdate: (update) => {
      if (update.status === "IN_PROGRESS") {
        update.logs.forEach((log) => console.log(log.message));
      }
    },
  });

  const videoWithSound = result?.data?.video?.url;
  if (!videoWithSound) {
    throw new Error("Failed to generate sound effect. The API did not return a video URL.");
  }

  return videoWithSound;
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

    // Upload thumbnail to B2
    console.log('Uploading thumbnail to B2...');
    const thumbnailFileName = generateFileName('thumbnail', 'png');
    const thumbnailB2Url = await uploadBase64ImageToB2(thumbnailImage, thumbnailFileName);

    // Generate video with sound effects
    console.log('Generating video with sound effects...');
    let videoB2Url: string | undefined;
    try {
      const video = await generateVideo(thumbnailImage, generatedText);
      const videoWithSound = await generateSoundEffect(video, generatedText);
      
      // Upload video to B2
      console.log('Uploading video to B2...');
      const videoFileName = generateFileName('video', 'mp4');
      videoB2Url = await downloadAndUploadToB2(videoWithSound, videoFileName, 'video/mp4');
      
      console.log('Video generation and upload complete!');
    } catch (videoError) {
      console.warn('Video generation failed, continuing with thumbnail only:', videoError);
      // Continue without video if generation fails
    }

    return {
      image: thumbnailB2Url,
      text: generatedText,
      userPhoto,
      videoUrl: videoB2Url,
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

    // Upload fallback image to B2
    try {
      const fallbackFileName = generateFileName('fallback', 'png');
      const fallbackB2Url = await uploadBase64ImageToB2(imageUrl, fallbackFileName);
      
      return {
        image: fallbackB2Url,
        text: generatedText,
        userPhoto,
      };
    } catch (uploadError) {
      console.warn('Failed to upload fallback image to B2, using base64:', uploadError);
      return {
        image: imageUrl,
        text: generatedText,
        userPhoto,
      };
    }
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

    // Start the music video workflow using job queues
    const jobId = await startMusicVideoWorkflow(instrument, userPhoto);

    // Generate text description immediately
    const API_KEY = process.env.API_KEY;
    if (!API_KEY) {
      throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const textPrompt = `You are a music video director and creative writer. Create an exciting concept for a music video featuring someone playing a ${instrument.name}. 
                      Write a compelling description of the music video concept, including the style, mood, and visual elements. 
                      Make it sound like a viral music video that would get millions of views on social media.
                      The description should be engaging and capture the energy of the performance.
                      Format the response as: **Video Title:** [Creative Title] followed by the description.`;

    const textResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: textPrompt,
    });

    const generatedText = textResponse.text;

    // Save to database with job ID
    const stmt = db.prepare(`
      INSERT INTO combinations (
        instrument1_name, instrument1_emoji, instrument1_category,
        instrument2_name, instrument2_emoji, instrument2_category,
        generated_text, generated_image, generated_video, job_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      instrument.name, instrument.emoji, instrument.category,
      'Music Video', '🎬', 'Video',
      generatedText, null, null, jobId // Will be updated when job completes
    );

    // Update usage stats
    updateUsageStats(instrument.name);

    // Return the job ID for tracking
    return NextResponse.json({
      id: info.lastInsertRowid,
      jobId,
      text: generatedText,
      instrument,
      status: 'processing'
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