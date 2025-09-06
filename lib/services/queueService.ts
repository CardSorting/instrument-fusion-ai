import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { fal } from "@fal-ai/client";
import * as fs from "node:fs";
import * as path from "node:path";
import sharp from 'sharp';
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
// Sound queue removed - no longer needed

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

// Helper function to resize image to fit FAL AI requirements (max 1920px)
const resizeImageForFAL = async (imageUrl: string): Promise<string> => {
  try {
    console.log(`Resizing image for FAL AI: ${imageUrl}`);
    
    // Download the image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`);
    }
    
    const imageBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(imageBuffer);
    
    // Get image metadata
    const metadata = await sharp(buffer).metadata();
    console.log(`Original image dimensions: ${metadata.width}x${metadata.height}`);
    
    // Check if resizing is needed
    const maxDimension = 1920;
    if (metadata.width && metadata.height && 
        metadata.width <= maxDimension && metadata.height <= maxDimension) {
      console.log('Image dimensions are within limits, no resizing needed');
      return imageUrl;
    }
    
    // Calculate new dimensions while maintaining aspect ratio
    let newWidth = metadata.width || maxDimension;
    let newHeight = metadata.height || maxDimension;
    
    if (newWidth > maxDimension || newHeight > maxDimension) {
      const aspectRatio = newWidth / newHeight;
      if (newWidth > newHeight) {
        newWidth = maxDimension;
        newHeight = Math.round(maxDimension / aspectRatio);
      } else {
        newHeight = maxDimension;
        newWidth = Math.round(maxDimension * aspectRatio);
      }
    }
    
    console.log(`Resizing to: ${newWidth}x${newHeight}`);
    
    // Resize the image
    const resizedBuffer = await sharp(buffer)
      .resize(newWidth, newHeight, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .jpeg({ quality: 90 })
      .toBuffer();
    
    // Upload resized image to B2
    const resizedFileName = generateFileName('resized-thumbnail', 'jpg');
    const resizedUrl = await uploadBase64ImageToB2(
      resizedBuffer.toString('base64'), 
      resizedFileName
    );
    
    console.log(`Resized image uploaded: ${resizedUrl}`);
    return resizedUrl;
    
  } catch (error) {
    console.error('Error resizing image:', error);
    throw new Error(`Failed to resize image: ${error}`);
  }
};

// Helper function to convert image to 16:9 aspect ratio for Veo 3 with smart cropping
const convertTo16x9ForVeo3 = async (imageUrl: string): Promise<string> => {
  try {
    console.log(`Converting image to 16:9 for Veo 3 with smart cropping: ${imageUrl}`);
    
    // Download the image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`);
    }
    
    const imageBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(imageBuffer);
    
    // Get image metadata
    const metadata = await sharp(buffer).metadata();
    console.log(`Original image dimensions: ${metadata.width}x${metadata.height}`);
    
    if (!metadata.width || !metadata.height) {
      throw new Error('Could not determine image dimensions');
    }
    
    const originalWidth = metadata.width;
    const originalHeight = metadata.height;
    const originalAspectRatio = originalWidth / originalHeight;
    const targetAspectRatio = 16 / 9;
    
    // Target dimensions (720p for Veo 3)
    const targetWidth = 1280;
    const targetHeight = 720;
    
    let processedBuffer: Buffer;
    
    if (Math.abs(originalAspectRatio - targetAspectRatio) < 0.1) {
      // Image is already close to 16:9, just resize
      console.log('Image is already close to 16:9, resizing only');
      processedBuffer = await sharp(buffer)
        .resize(targetWidth, targetHeight, {
          fit: 'fill'
        })
        .jpeg({ quality: 90 })
        .toBuffer();
    } else if (originalAspectRatio > targetAspectRatio) {
      // Image is wider than 16:9, crop horizontally
      console.log('Image is wider than 16:9, cropping horizontally');
      
      // Calculate the height that would give us 16:9 with original width
      const idealHeight = Math.round(originalWidth / targetAspectRatio);
      
      if (idealHeight <= originalHeight) {
        // We can crop vertically to get 16:9
        const cropTop = Math.round((originalHeight - idealHeight) / 2);
        processedBuffer = await sharp(buffer)
          .extract({
            left: 0,
            top: cropTop,
            width: originalWidth,
            height: idealHeight
          })
          .resize(targetWidth, targetHeight)
          .jpeg({ quality: 90 })
          .toBuffer();
      } else {
        // We need to crop horizontally
        const idealWidth = Math.round(originalHeight * targetAspectRatio);
        const cropLeft = Math.round((originalWidth - idealWidth) / 2);
        processedBuffer = await sharp(buffer)
          .extract({
            left: cropLeft,
            top: 0,
            width: idealWidth,
            height: originalHeight
          })
          .resize(targetWidth, targetHeight)
          .jpeg({ quality: 90 })
          .toBuffer();
      }
    } else {
      // Image is taller than 16:9, crop vertically with smart positioning
      console.log('Image is taller than 16:9, cropping vertically with smart positioning');
      
      // Calculate the width that would give us 16:9 with original height
      const idealWidth = Math.round(originalHeight * targetAspectRatio);
      
      if (idealWidth <= originalWidth) {
        // We can crop horizontally to get 16:9
        const cropLeft = Math.round((originalWidth - idealWidth) / 2);
        processedBuffer = await sharp(buffer)
          .extract({
            left: cropLeft,
            top: 0,
            width: idealWidth,
            height: originalHeight
          })
          .resize(targetWidth, targetHeight)
          .jpeg({ quality: 90 })
          .toBuffer();
      } else {
        // We need to crop vertically - use smart positioning
        const idealHeight = Math.round(originalWidth / targetAspectRatio);
        
        // Smart cropping: analyze the image to determine best crop position
        // For now, use a rule-based approach that favors the upper portion
        // but not too aggressively to avoid cutting off the person's head
        
        const excessHeight = originalHeight - idealHeight;
        let cropTop: number;
        
        if (excessHeight < originalHeight * 0.3) {
          // Small excess, crop from top (person likely in upper portion)
          cropTop = Math.round(excessHeight * 0.3);
        } else if (excessHeight < originalHeight * 0.5) {
          // Medium excess, crop more from top but leave some space
          cropTop = Math.round(excessHeight * 0.4);
        } else {
          // Large excess, crop from center to preserve both head and body
          cropTop = Math.round(excessHeight * 0.5);
        }
        
        console.log(`Smart vertical crop: removing ${excessHeight}px from top ${cropTop}px`);
        
        processedBuffer = await sharp(buffer)
          .extract({
            left: 0,
            top: cropTop,
            width: originalWidth,
            height: idealHeight
          })
          .resize(targetWidth, targetHeight)
          .jpeg({ quality: 90 })
          .toBuffer();
      }
    }
    
    // Upload processed image to B2
    const processedFileName = generateFileName('veo3-thumbnail', 'jpg');
    const processedUrl = await uploadBase64ImageToB2(
      processedBuffer.toString('base64'), 
      processedFileName
    );
    
    console.log(`Smart 16:9 processed image uploaded: ${processedUrl}`);
    return processedUrl;
    
  } catch (error) {
    console.error('Error converting image to 16:9:', error);
    throw new Error(`Failed to convert image to 16:9: ${error}`);
  }
};

// Thumbnail generation worker
const thumbnailWorker = new Worker('thumbnail-generation', async (job: Job<GenerateThumbnailJob>) => {
  const { instrument, userPhoto, jobId } = job.data;
  
  try {
    await updateJobProgress(jobId, 'processing', 10, 'Starting thumbnail generation...');
    
    await updateJobProgress(jobId, 'processing', 30, 'Generating thumbnail with FAL AI...');
    const thumbnailImageUrl = await generateMusicVideoThumbnail(instrument, userPhoto);

    await updateJobProgress(jobId, 'processing', 60, 'Applying smart cropping for 16:9 aspect ratio...');
    const croppedThumbnailUrl = await convertTo16x9ForVeo3(thumbnailImageUrl);

    await updateJobProgress(jobId, 'processing', 80, 'Uploading thumbnail to storage...');
    const thumbnailFileName = generateFileName('thumbnail', 'jpg');
    const thumbnailB2Url = await downloadAndUploadToB2(croppedThumbnailUrl, thumbnailFileName, 'image/jpeg');

    await updateJobProgress(jobId, 'completed', 100, 'Thumbnail generation complete!');
    
    return {
      thumbnailUrl: thumbnailB2Url,
      thumbnailImage: croppedThumbnailUrl,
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

    await updateJobProgress(jobId, 'processing', 30, 'Preparing image for video generation...');
    
    // Validate thumbnail URL
    if (!thumbnailUrl || typeof thumbnailUrl !== 'string') {
      throw new Error("Invalid thumbnail URL provided for video generation");
    }
    
    // Ensure the URL is accessible
    if (!thumbnailUrl.startsWith('http')) {
      throw new Error("Thumbnail URL must be a valid HTTP/HTTPS URL");
    }
    
    // Thumbnail is already cropped to 16:9, use it directly
    const resizedThumbnailUrl = thumbnailUrl;
    
    await updateJobProgress(jobId, 'processing', 50, 'Generating video with FAL...');
    console.log(`Generating video with resized thumbnail URL: ${resizedThumbnailUrl}`);
    
    const result = await fal.subscribe("fal-ai/veo3/image-to-video", {
      input: {
        prompt: "Subtle breathing and natural micro-movements to bring the image to life",
        image_url: resizedThumbnailUrl,
        duration: "8s",
        generate_audio: false,
        resolution: "720p"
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
    
    // Upload video to Backblaze B2
    await updateJobProgress(jobId, 'processing', 80, 'Uploading video to storage...');
    const videoFileName = generateFileName('video', 'mp4');
    const finalVideoUrl = await downloadAndUploadToB2(videoUrl, videoFileName, 'video/mp4');
    
    console.log(`Video uploaded to B2: ${finalVideoUrl}`);
    
    // Update database with final result
    const finalResult = { videoUrl: finalVideoUrl };
    await handleVideoCompletion(combinationId, finalResult);
    
    await updateJobProgress(jobId, 'completed', 100, 'Video generation complete!', finalResult);
    
    return { videoUrl: finalVideoUrl };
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

// Sound generation worker has been removed - video generation now completes the job directly

// Add event listeners to chain jobs (removed automatic chaining)

// Event listeners removed - video generation now completes the job directly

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
  await thumbnailWorker.close();
  await videoWorker.close();
  await redisService.disconnect();
};
