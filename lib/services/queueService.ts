import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { GoogleGenAI } from "@google/genai";
import { fal } from "@fal-ai/client";
import * as fs from "node:fs";
import * as path from "node:path";
import { uploadBase64ImageToB2, downloadAndUploadToB2, generateFileName } from './storageService';
import db from '../database';
import type { Instrument } from '../types';

// Redis connection
const redis = new IORedis(process.env.REDIS_URL || 'redis://:MyStrongPassword123!@108.175.14.173:6379', {
  maxRetriesPerRequest: null,
});

// Job types
export interface GenerateThumbnailJob {
  instrument: Instrument;
  userPhoto: string;
  jobId: string;
}

export interface GenerateVideoJob {
  thumbnailUrl: string;
  description: string;
  jobId: string;
}

export interface GenerateSoundJob {
  videoUrl: string;
  description: string;
  jobId: string;
}

export interface JobProgress {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  message: string;
  result?: any;
  error?: string;
}

// Job progress tracking
const jobProgress = new Map<string, JobProgress>();

// Queues
export const thumbnailQueue = new Queue('thumbnail-generation', { connection: redis });
export const videoQueue = new Queue('video-generation', { connection: redis });
export const soundQueue = new Queue('sound-generation', { connection: redis });

// Helper function to load and convert image to base64
const loadImageAsBase64 = (imagePath: string): string => {
  try {
    if (imagePath.startsWith('/instruments/')) {
      const fullPath = path.join(process.cwd(), 'public', imagePath);
      const imageData = fs.readFileSync(fullPath);
      return imageData.toString('base64');
    } else if (imagePath.startsWith('http')) {
      throw new Error('External images not supported in this context');
    } else {
      throw new Error(`Unsupported image path: ${imagePath}`);
    }
  } catch (error) {
    console.warn(`Failed to load image ${imagePath}:`, error);
    throw error;
  }
};

// Thumbnail generation worker
const thumbnailWorker = new Worker('thumbnail-generation', async (job: Job<GenerateThumbnailJob>) => {
  const { instrument, userPhoto, jobId } = job.data;
  
  try {
    updateJobProgress(jobId, 'processing', 10, 'Starting thumbnail generation...');
    
    const API_KEY = process.env.API_KEY;
    if (!API_KEY) {
      throw new Error("API_KEY environment variable is not set.");
    }

    const ai = new GoogleGenAI({ apiKey: API_KEY });

    if (!instrument.imageUrl) {
      throw new Error('Instrument is missing image URL');
    }

    updateJobProgress(jobId, 'processing', 30, 'Loading instrument image...');
    const instrumentBase64 = loadImageAsBase64(instrument.imageUrl);

    updateJobProgress(jobId, 'processing', 50, 'Generating thumbnail with Gemini...');
    const userPhotoBase64 = userPhoto.includes('data:') 
      ? userPhoto.split(',')[1] 
      : userPhoto;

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
    
    const thumbnailImage = `data:image/png;base64,${imagePart.inlineData.data}`;

    updateJobProgress(jobId, 'processing', 80, 'Uploading thumbnail to storage...');
    const thumbnailFileName = generateFileName('thumbnail', 'png');
    const thumbnailB2Url = await uploadBase64ImageToB2(thumbnailImage, thumbnailFileName);

    updateJobProgress(jobId, 'completed', 100, 'Thumbnail generation complete!');
    
    return {
      thumbnailUrl: thumbnailB2Url,
      thumbnailImage,
    };
  } catch (error) {
    updateJobProgress(jobId, 'failed', 0, `Thumbnail generation failed: ${error}`);
    throw error;
  }
}, { connection: redis });

// Video generation worker
const videoWorker = new Worker('video-generation', async (job: Job<GenerateVideoJob>) => {
  const { thumbnailUrl, description, jobId } = job.data;
  
  try {
    updateJobProgress(jobId, 'processing', 10, 'Starting video generation...');
    
    const FAL_KEY = process.env.FAL_KEY;
    if (!FAL_KEY) {
      throw new Error("FAL_KEY environment variable is not set.");
    }

    updateJobProgress(jobId, 'processing', 30, 'Generating video with FAL...');
    const result = await fal.subscribe("fal-ai/pixverse/v5/image-to-video", {
      input: {
        prompt: `A short, animated music video of a musician playing an instrument. The scene is vibrant and energetic, capturing the essence of live performance. ${description}`,
        image_url: thumbnailUrl,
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

    updateJobProgress(jobId, 'completed', 100, 'Video generation complete!');
    
    return { videoUrl };
  } catch (error) {
    updateJobProgress(jobId, 'failed', 0, `Video generation failed: ${error}`);
    throw error;
  }
}, { connection: redis });

// Sound generation worker
const soundWorker = new Worker('sound-generation', async (job: Job<GenerateSoundJob>) => {
  const { videoUrl, description, jobId } = job.data;
  
  try {
    updateJobProgress(jobId, 'processing', 10, 'Starting sound effect generation...');
    
    const FAL_KEY = process.env.FAL_KEY;
    if (!FAL_KEY) {
      throw new Error("FAL_KEY environment variable is not set.");
    }

    updateJobProgress(jobId, 'processing', 30, 'Adding sound effects with FAL...');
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

    updateJobProgress(jobId, 'processing', 80, 'Uploading final video to storage...');
    const videoFileName = generateFileName('video', 'mp4');
    const finalVideoUrl = await downloadAndUploadToB2(videoWithSound, videoFileName, 'video/mp4');

    updateJobProgress(jobId, 'completed', 100, 'Sound effects added successfully!');
    
    return { finalVideoUrl };
  } catch (error) {
    updateJobProgress(jobId, 'failed', 0, `Sound generation failed: ${error}`);
    throw error;
  }
}, { connection: redis });

// Add event listeners to chain jobs
thumbnailWorker.on('completed', async (job, result) => {
  const { jobId, instrument } = job.data;
  
  try {
    // Start video generation
    await videoQueue.add('generate-video', {
      thumbnailUrl: result.thumbnailUrl,
      description: `Music video featuring ${instrument.name}`,
      jobId,
    });
  } catch (error) {
    updateJobProgress(jobId, 'failed', 0, `Failed to start video generation: ${error}`);
  }
});

videoWorker.on('completed', async (job, result) => {
  const { jobId, description } = job.data;
  
  try {
    // Start sound generation
    await soundQueue.add('generate-sound', {
      videoUrl: result.videoUrl,
      description,
      jobId,
    });
  } catch (error) {
    updateJobProgress(jobId, 'failed', 0, `Failed to start sound generation: ${error}`);
  }
});

soundWorker.on('completed', async (job, result) => {
  const { jobId } = job.data;
  
  try {
    // Get thumbnail URL from database
    const stmt = db.prepare(`SELECT generated_image FROM combinations WHERE job_id = ?`);
    const row = stmt.get(jobId) as { generated_image: string } | undefined;
    
    const finalResult = {
      thumbnailUrl: row?.generated_image || '',
      videoUrl: result.finalVideoUrl,
    };
    
    updateJobProgress(jobId, 'completed', 100, 'Music video workflow complete!', finalResult);
    
    // Update database with final results
    await handleJobCompletion(jobId, finalResult);
  } catch (error) {
    updateJobProgress(jobId, 'failed', 0, `Failed to complete workflow: ${error}`);
  }
});

// Job progress management
export const updateJobProgress = (jobId: string, status: JobProgress['status'], progress: number, message: string, result?: any, error?: string) => {
  jobProgress.set(jobId, {
    jobId,
    status,
    progress,
    message,
    result,
    error,
  });
};

export const getJobProgress = (jobId: string): JobProgress | undefined => {
  return jobProgress.get(jobId);
};

// Job completion handler
const handleJobCompletion = async (jobId: string, result: any) => {
  try {
    // Update database with final results
    const stmt = db.prepare(`
      UPDATE combinations 
      SET generated_image = ?, generated_video = ?
      WHERE job_id = ?
    `);
    
    stmt.run(result.thumbnailUrl, result.videoUrl, jobId);
    console.log(`Database updated for job ${jobId}`);
  } catch (error) {
    console.error(`Failed to update database for job ${jobId}:`, error);
  }
};

// Main workflow function
export const startMusicVideoWorkflow = async (instrument: Instrument, userPhoto: string): Promise<string> => {
  const jobId = `music-video-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  
  updateJobProgress(jobId, 'pending', 0, 'Starting music video generation workflow...');
  
  try {
    // Step 1: Generate thumbnail
    await thumbnailQueue.add('generate-thumbnail', {
      instrument,
      userPhoto,
      jobId,
    });
    
    return jobId;
  } catch (error) {
    updateJobProgress(jobId, 'failed', 0, `Workflow failed: ${error}`);
    throw error;
  }
};

// Cleanup function
export const cleanup = async () => {
  await thumbnailQueue.close();
  await videoQueue.close();
  await soundQueue.close();
  await thumbnailWorker.close();
  await videoWorker.close();
  await soundWorker.close();
  await redis.disconnect();
};
