import { NextRequest, NextResponse } from 'next/server';
import { fal } from "@fal-ai/client";
import { downloadAndUploadToB2, generateFileName } from '@/lib/services/storageService';
import { startVideoGenerationWorkflow } from '@/lib/services/queueService';
import db from '@/lib/database';

// Configure FAL
const FAL_KEY = process.env.FAL_KEY;
if (FAL_KEY) {
  fal.config({
    credentials: FAL_KEY,
  });
}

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
      original_sound_switch: false,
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

// POST - Generate video from existing thumbnail
export async function POST(request: NextRequest) {
  try {
    const { combinationId, imageUrl, description } = await request.json() as {
      combinationId: number;
      imageUrl: string;
      description: string;
    };

    if (!combinationId || !imageUrl || !description) {
      return NextResponse.json(
        { error: 'combinationId, imageUrl, and description are required' },
        { status: 400 }
      );
    }

    // Start the video generation workflow using job queues
    const jobId = await startVideoGenerationWorkflow(combinationId, imageUrl, description);

    // Return the job ID for tracking
    return NextResponse.json({
      jobId,
      status: 'video_generation_started'
    });

  } catch (error) {
    console.error('Error generating video:', error);
    return NextResponse.json(
      { error: 'Failed to generate video' },
      { status: 500 }
    );
  }
}
