import { NextRequest, NextResponse } from 'next/server';
import { fal } from "@fal-ai/client";
import * as fs from "node:fs";
import * as path from "node:path";
import db from '@/lib/database';
import { uploadBase64ImageToB2, downloadAndUploadToB2, generateFileName } from '@/lib/services/storageService';
import { startMusicVideoWorkflow } from '@/lib/services/queueService';
import { generateMusicVideoThumbnail, generateMusicVideoDescription } from '@/lib/services/falService';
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

// This function is now imported from falService.ts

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
  try {
    if (!userPhoto) {
      throw new Error('User photo is required for music video generation');
    }

    // Generate the music video thumbnail using FAL AI
    console.log('Generating music video thumbnail...');
    const thumbnailImageUrl = await generateMusicVideoThumbnail(instrument, userPhoto);

    // Generate the text description using FAL AI
    console.log('Generating music video description...');
    const generatedText = await generateMusicVideoDescription(instrument);

    // Upload thumbnail to B2
    console.log('Uploading thumbnail to B2...');
    const thumbnailFileName = generateFileName('thumbnail', 'png');
    const thumbnailB2Url = await uploadBase64ImageToB2(thumbnailImageUrl, thumbnailFileName);

    // Generate video with sound effects
    console.log('Generating video with sound effects...');
    let videoB2Url: string | undefined;
    try {
      const video = await generateVideo(thumbnailImageUrl, generatedText);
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
    throw error;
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

    // Generate text description immediately using FAL AI
    const generatedText = await generateMusicVideoDescription(instrument);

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