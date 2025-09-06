import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { fal } from "@fal-ai/client";
import * as fs from "node:fs";
import * as path from "node:path";
import { uploadBase64ImageToB2, downloadAndUploadToB2, generateFileName } from './storageService';
import { generateMusicVideoThumbnail } from './falService';
import db from '../database';
import type { Instrument } from '../types';

// Redis abstraction layer to hide Redis instance
class RedisService {
  private redis: IORedis;
  private isConnected: boolean = false;

  constructor() {
    const redisConfig: any = {
      maxRetriesPerRequest: null, // Required by BullMQ
      enableReadyCheck: true,
      lazyConnect: true,
      connectTimeout: 30000, // Increased from 10s to 30s
      commandTimeout: 15000, // Increased from 5s to 15s
      retryDelayOnFailover: 100,
      retryDelayOnClusterDown: 300,
      enableOfflineQueue: false,
    };

    this.redis = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', redisConfig);
    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    this.redis.on('error', (error) => {
      console.error('Redis connection error:', error);
      this.isConnected = false;
    });

    this.redis.on('connect', () => {
      console.log('Redis connected successfully');
      this.isConnected = true;
    });

    this.redis.on('ready', () => {
      console.log('Redis ready for operations');
      this.isConnected = true;
    });

    this.redis.on('close', () => {
      console.log('Redis connection closed');
      this.isConnected = false;
    });
  }

  async ping(): Promise<string> {
    return await this.redis.ping();
  }

  async setex(key: string, seconds: number, value: string): Promise<string> {
    return await this.redis.setex(key, seconds, value);
  }

  async get(key: string): Promise<string | null> {
    return await this.redis.get(key);
  }

  async del(key: string): Promise<number> {
    return await this.redis.del(key);
  }

  getConnection(): IORedis {
    return this.redis;
  }

  isAvailable(): boolean {
    return this.isConnected;
  }

  async disconnect(): Promise<void> {
    await this.redis.disconnect();
  }
}

// Create Redis service instance
const redisService = new RedisService();
const redis = redisService.getConnection();

// Redis connection is now handled by RedisService class

// Configure FAL
const FAL_KEY = process.env.FAL_KEY;
if (FAL_KEY) {
  fal.config({
    credentials: FAL_KEY,
  });
}

// Job types
export interface GenerateThumbnailJob {
  instrument: Instrument;
  userPhoto: string;
  jobId: string;
}

export interface GenerateVideoJob {
  combinationId: number;
  thumbnailUrl: string;
  jobId: string;
}

export interface GenerateSoundJob {
  combinationId: number;
  videoUrl: string;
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

// Job progress tracking - using Redis for persistence with fallback to in-memory
const JOB_PROGRESS_KEY_PREFIX = 'job_progress:';
const jobProgressFallback = new Map<string, JobProgress>(); // Fallback for when Redis is unavailable

// Helper function to get Redis key for job progress
const getJobProgressKey = (jobId: string): string => `${JOB_PROGRESS_KEY_PREFIX}${jobId}`;

// Check if Redis is available
const isRedisAvailable = async (): Promise<boolean> => {
  try {
    if (!redisService.isAvailable()) {
      return false;
    }
    await redisService.ping();
    return true;
  } catch (error) {
    console.warn('Redis not available, using fallback storage:', error);
    return false;
  }
};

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
    await updateJobProgress(jobId, 'processing', 10, 'Starting thumbnail generation...');
    
    await updateJobProgress(jobId, 'processing', 30, 'Generating thumbnail with FAL AI...');
    const thumbnailImageUrl = await generateMusicVideoThumbnail(instrument, userPhoto);

    await updateJobProgress(jobId, 'processing', 80, 'Uploading thumbnail to storage...');
    const thumbnailFileName = generateFileName('thumbnail', 'png');
    const thumbnailB2Url = await downloadAndUploadToB2(thumbnailImageUrl, thumbnailFileName, 'image/png');

    await updateJobProgress(jobId, 'completed', 100, 'Thumbnail generation complete!');
    
    return {
      thumbnailUrl: thumbnailB2Url,
      thumbnailImage: thumbnailImageUrl,
    };
  } catch (error) {
    await updateJobProgress(jobId, 'failed', 0, `Thumbnail generation failed: ${error}`);
    throw error;
  }
}, { connection: redis });

// Video generation worker
const videoWorker = new Worker('video-generation', async (job: Job<GenerateVideoJob>) => {
  const { combinationId, thumbnailUrl, jobId } = job.data;
  
  try {
    await updateJobProgress(jobId, 'processing', 10, 'Starting video generation...');
    
    const FAL_KEY = process.env.FAL_KEY;
    if (!FAL_KEY) {
      throw new Error("FAL_KEY environment variable is not set.");
    }

    await updateJobProgress(jobId, 'processing', 30, 'Generating video with FAL...');
    
    // Validate thumbnail URL
    if (!thumbnailUrl || typeof thumbnailUrl !== 'string') {
      throw new Error("Invalid thumbnail URL provided for video generation");
    }
    
    // Ensure the URL is accessible
    if (!thumbnailUrl.startsWith('http')) {
      throw new Error("Thumbnail URL must be a valid HTTP/HTTPS URL");
    }
    
    console.log(`Generating video with thumbnail URL: ${thumbnailUrl}`);
    
    const result = await fal.subscribe("fal-ai/pixverse/v5/image-to-video", {
      input: {
        prompt: `Bring this musician to life in a dynamic performance video. Show them playing their instrument with energy and passion.`,
        image_url: thumbnailUrl,
        aspect_ratio: "16:9",
        resolution: "720p",
        duration: "5",
        camera_movement: "zoom_in",
        negative_prompt: "blurry, low quality, low resolution, pixelated, noisy, grainy, out of focus, poorly lit, poorly exposed, poorly composed, poorly framed, poorly cropped, poorly color corrected, poorly color graded",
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
      console.error('Video generation result:', JSON.stringify(result, null, 2));
      throw new Error("Failed to generate video. The API did not return a video URL.");
    }

    console.log(`Video generated successfully: ${videoUrl}`);
    await updateJobProgress(jobId, 'completed', 100, 'Video generation complete!');
    
    return { videoUrl };
  } catch (error) {
    console.error(`Video generation failed for job ${jobId}:`, error);
    
    // Log detailed error information for debugging
    if (error && typeof error === 'object') {
      if ('body' in error) {
        console.error('FAL AI Error Details:', JSON.stringify(error.body, null, 2));
      }
      if ('message' in error) {
        console.error('Error message:', error.message);
      }
      if ('status' in error) {
        console.error('Error status:', error.status);
      }
    }
    
    await updateJobProgress(jobId, 'failed', 0, `Video generation failed: ${error}`);
    throw error;
  }
}, { connection: redis });

// Sound generation worker
const soundWorker = new Worker('sound-generation', async (job: Job<GenerateSoundJob>) => {
  const { combinationId, videoUrl, jobId } = job.data;
  
  try {
    await updateJobProgress(jobId, 'processing', 10, 'Starting sound effect generation...');
    
    const FAL_KEY = process.env.FAL_KEY;
    if (!FAL_KEY) {
      throw new Error("FAL_KEY environment variable is not set.");
    }

    await updateJobProgress(jobId, 'processing', 30, 'Adding sound effects with FAL...');
    
    // Validate video URL
    if (!videoUrl || typeof videoUrl !== 'string') {
      throw new Error("Invalid video URL provided for sound generation");
    }
    
    // Ensure the URL is accessible
    if (!videoUrl.startsWith('http')) {
      throw new Error("Video URL must be a valid HTTP/HTTPS URL");
    }
    
    console.log(`Adding sound effects to video URL: ${videoUrl}`);
    
    const soundPrompt = `Add authentic musical sounds that match this performance. Include the instrument being played, ambient performance sounds, and the energy of a live show.`;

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
      console.error('Sound generation result:', JSON.stringify(result, null, 2));
      throw new Error("Failed to generate sound effect. The API did not return a video URL.");
    }

    console.log(`Sound effects added successfully: ${videoWithSound}`);
    await updateJobProgress(jobId, 'processing', 80, 'Uploading final video to storage...');
    const videoFileName = generateFileName('video', 'mp4');
    const finalVideoUrl = await downloadAndUploadToB2(videoWithSound, videoFileName, 'video/mp4');

    await updateJobProgress(jobId, 'completed', 100, 'Sound effects added successfully!');
    
    return { finalVideoUrl };
  } catch (error) {
    console.error(`Sound generation failed for job ${jobId}:`, error);
    
    // Log detailed error information for debugging
    if (error && typeof error === 'object') {
      if ('body' in error) {
        console.error('FAL AI Error Details:', JSON.stringify(error.body, null, 2));
      }
      if ('message' in error) {
        console.error('Error message:', error.message);
      }
      if ('status' in error) {
        console.error('Error status:', error.status);
      }
    }
    
    await updateJobProgress(jobId, 'failed', 0, `Sound generation failed: ${error}`);
    throw error;
  }
}, { connection: redis });

// Add event listeners to chain jobs (removed automatic chaining)

videoWorker.on('completed', async (job, result) => {
  const { jobId, combinationId } = job.data;
  
  try {
    // Start sound generation
    await soundQueue.add('generate-sound', {
      combinationId,
      videoUrl: result.videoUrl,
      jobId,
    });
  } catch (error) {
    await updateJobProgress(jobId, 'failed', 0, `Failed to start sound generation: ${error}`);
  }
});

soundWorker.on('completed', async (job, result) => {
  const { jobId, combinationId } = job.data;
  
  try {
    const finalResult = {
      videoUrl: result.finalVideoUrl,
    };
    
    await updateJobProgress(jobId, 'completed', 100, 'Video generation complete!', finalResult);
    
    // Update database with final results
    await handleVideoCompletion(combinationId, finalResult);
  } catch (error) {
    await updateJobProgress(jobId, 'failed', 0, `Failed to complete video generation: ${error}`);
  }
});

// Job progress management
export const updateJobProgress = async (jobId: string, status: JobProgress['status'], progress: number, message: string, result?: any, error?: string) => {
  const jobProgressData: JobProgress = {
    jobId,
    status,
    progress,
    message,
    result,
    error,
  };
  
  try {
    if (await isRedisAvailable()) {
      const key = getJobProgressKey(jobId);
      await redisService.setex(key, 3600, JSON.stringify(jobProgressData)); // Expire after 1 hour
      console.log(`Updated job progress for ${jobId}: ${status} - ${message}`);
    } else {
      // Fallback to in-memory storage
      jobProgressFallback.set(jobId, jobProgressData);
      console.log(`Updated job progress (fallback) for ${jobId}: ${status} - ${message}`);
    }
  } catch (error) {
    // Fallback to in-memory storage on error
    jobProgressFallback.set(jobId, jobProgressData);
    console.error(`Failed to update job progress for ${jobId}, using fallback:`, error);
  }
};

export const getJobProgress = async (jobId: string): Promise<JobProgress | undefined> => {
  try {
    if (await isRedisAvailable()) {
      const key = getJobProgressKey(jobId);
      const data = await redisService.get(key);
      
      if (!data) {
        console.log(`No job progress found for ${jobId}`);
        return undefined;
      }
      
      return JSON.parse(data) as JobProgress;
    } else {
      // Fallback to in-memory storage
      const progress = jobProgressFallback.get(jobId);
      if (!progress) {
        console.log(`No job progress found (fallback) for ${jobId}`);
        return undefined;
      }
      return progress;
    }
  } catch (error) {
    // Fallback to in-memory storage on error
    const progress = jobProgressFallback.get(jobId);
    console.error(`Failed to get job progress for ${jobId}, using fallback:`, error);
    return progress;
  }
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

// Video completion handler
const handleVideoCompletion = async (combinationId: number, result: any) => {
  try {
    // Update database with video URL
    const stmt = db.prepare(`
      UPDATE combinations 
      SET generated_video = ?
      WHERE id = ?
    `);
    
    stmt.run(result.videoUrl, combinationId);
    console.log(`Database updated for combination ${combinationId} with video`);
  } catch (error) {
    console.error(`Failed to update database for combination ${combinationId}:`, error);
  }
};

// Main workflow function (deprecated - now using immediate thumbnail generation)
export const startMusicVideoWorkflow = async (instrument: Instrument, userPhoto: string): Promise<string> => {
  const jobId = `music-video-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  
  await updateJobProgress(jobId, 'pending', 0, 'Starting music video generation workflow...');
  
  try {
    // Step 1: Generate thumbnail
    await thumbnailQueue.add('generate-thumbnail', {
      instrument,
      userPhoto,
      jobId,
    });
    
    return jobId;
  } catch (error) {
    await updateJobProgress(jobId, 'failed', 0, `Workflow failed: ${error}`);
    throw error;
  }
};

// Video generation workflow function
export const startVideoGenerationWorkflow = async (combinationId: number, imageUrl: string): Promise<string> => {
  const jobId = `video-generation-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  
  await updateJobProgress(jobId, 'pending', 0, 'Starting video generation workflow...');
  
  try {
    // Step 1: Generate video
    await videoQueue.add('generate-video', {
      combinationId,
      thumbnailUrl: imageUrl,
      jobId,
    });
    
    return jobId;
  } catch (error) {
    await updateJobProgress(jobId, 'failed', 0, `Video generation workflow failed: ${error}`);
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
  await redisService.disconnect();
};
