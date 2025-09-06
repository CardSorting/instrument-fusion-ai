#!/usr/bin/env node

/**
 * Test script for video generation workflow
 * Tests the complete pipeline: thumbnail -> video -> sound effects
 */

// Load environment variables from .env file
require('dotenv').config();

const { fal } = require('@fal-ai/client');

// Configure FAL
const FAL_KEY = process.env.FAL_KEY;
if (FAL_KEY) {
  fal.config({
    credentials: FAL_KEY,
  });
  console.log('✅ FAL API key configured');
} else {
  console.error('❌ FAL_KEY environment variable is not set');
  process.exit(1);
}

// Test the new FAL model directly
async function testFALModelDirectly() {
  console.log('🧪 Testing FAL model directly: fal-ai/wan/v2.2-a14b/image-to-video');
  
  try {
    // Test with a sample image URL
    const testImageUrl = "https://storage.googleapis.com/falserverless/model_tests/wan/dragon-warrior.jpg";
    
    console.log('📤 Submitting direct FAL test request...');
    
    const result = await fal.subscribe("fal-ai/wan/v2.2-a14b/image-to-video", {
      input: {
        image_url: testImageUrl,
        prompt: "The white dragon warrior stands still, eyes full of determination and strength. The camera slowly moves closer or circles around the warrior, highlighting the powerful presence and heroic spirit of the character.",
        num_frames: 81,
        frames_per_second: 16,
        resolution: "720p",
        aspect_ratio: "auto",
        num_inference_steps: 27,
        enable_safety_checker: true,
        enable_prompt_expansion: false,
        acceleration: "regular",
        guidance_scale: 3.5,
        guidance_scale_2: 3.5,
        shift: 5,
        interpolator_model: "film",
        num_interpolated_frames: 1,
        adjust_fps_for_interpolation: true,
        video_quality: "high",
        video_write_mode: "balanced"
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === "IN_PROGRESS") {
          update.logs.map((log) => log.message).forEach(console.log);
        }
      },
    });

    console.log('✅ FAL model direct test successful!');
    console.log('📹 Generated video URL:', result.data.video.url);
    console.log('🎯 Prompt used:', result.data.prompt);
    console.log('🎲 Seed used:', result.data.seed);
    
    return true;
  } catch (error) {
    console.error('❌ FAL model direct test failed:', error.message);
    if (error.body) {
      console.error('Error details:', JSON.stringify(error.body, null, 2));
    }
    return false;
  }
}

// Import using dynamic import for TypeScript modules
async function importQueueService() {
  try {
    // Try to import the compiled JavaScript version first
    return require('../lib/services/queueService.js');
  } catch (error) {
    // If that fails, try to import the TypeScript version using ts-node
    const { register } = require('ts-node');
    register({
      transpileOnly: true,
      compilerOptions: {
        module: 'commonjs',
        target: 'es2020',
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        strict: false,
        skipLibCheck: true,
        moduleResolution: 'node'
      }
    });
    return require('../lib/services/queueService.ts');
  }
}

async function testVideoGeneration() {
  console.log('🎬 Starting video generation test...');
  
  // First, test the FAL model directly
  console.log('\n=== STEP 1: Direct FAL Model Test ===');
  const falTestSuccess = await testFALModelDirectly();
  
  if (!falTestSuccess) {
    console.log('❌ Direct FAL test failed, aborting full workflow test');
    process.exit(1);
  }
  
  console.log('\n=== STEP 2: Full Workflow Test ===');
  
  // Debug: Show Redis URL (without password for security)
  const redisUrl = process.env.REDIS_URL;
  if (redisUrl) {
    const maskedUrl = redisUrl.replace(/:[^:@]+@/, ':***@');
    console.log(`🔗 Redis URL: ${maskedUrl}`);
  } else {
    console.log('⚠️  REDIS_URL not found in environment variables');
  }
  
  // Import the queue service
  const { startVideoGenerationWorkflow, getJobProgress, cleanup } = await importQueueService();
  
  // Test thumbnail URL from Backblaze B2
  const testThumbnailUrl = 'https://f005.backblazeb2.com/file/printeregg/music-videos/thumbnail_1757180622046_b3ia39.png';
  const testCombinationId = 999; // Test combination ID
  
  console.log(`📸 Using thumbnail URL: ${testThumbnailUrl}`);
  console.log(`🆔 Test combination ID: ${testCombinationId}`);
  
  try {
    // Start the video generation workflow
    console.log('\n🚀 Starting video generation workflow...');
    const jobId = await startVideoGenerationWorkflow(testCombinationId, testThumbnailUrl);
    console.log(`✅ Job started with ID: ${jobId}`);
    
    // Monitor job progress
    console.log('\n📊 Monitoring job progress...');
    let lastProgress = -1;
    let lastStatus = '';
    
    const progressInterval = setInterval(async () => {
      try {
        const progress = await getJobProgress(jobId);
        
        if (!progress) {
          console.log('❌ No progress found for job');
          return;
        }
        
        // Only log when progress or status changes
        if (progress.progress !== lastProgress || progress.status !== lastStatus) {
          console.log(`📈 Progress: ${progress.progress}% - ${progress.status} - ${progress.message}`);
          lastProgress = progress.progress;
          lastStatus = progress.status;
          
          // Check if job is complete or failed
          if (progress.status === 'completed') {
            console.log('\n🎉 Job completed successfully!');
            console.log('📋 Final result:', JSON.stringify(progress.result, null, 2));
            clearInterval(progressInterval);
            
            // Cleanup and exit
            setTimeout(async () => {
              await cleanup();
              process.exit(0);
            }, 2000);
          } else if (progress.status === 'failed') {
            console.log('\n❌ Job failed!');
            console.log('🚨 Error:', progress.error || progress.message);
            clearInterval(progressInterval);
            
            // Cleanup and exit
            setTimeout(async () => {
              await cleanup();
              process.exit(1);
            }, 2000);
          }
        }
      } catch (error) {
        console.error('❌ Error checking progress:', error);
      }
    }, 2000); // Check every 2 seconds
    
    // Set a maximum timeout of 10 minutes
    setTimeout(() => {
      console.log('\n⏰ Test timeout reached (10 minutes)');
      clearInterval(progressInterval);
      cleanup().then(() => process.exit(1));
    }, 10 * 60 * 1000);
    
  } catch (error) {
    console.error('❌ Failed to start video generation workflow:', error);
    
    // Log detailed error information
    if (error && typeof error === 'object') {
      if ('body' in error) {
        console.error('🔍 Error Details:', JSON.stringify(error.body, null, 2));
      }
      if ('message' in error) {
        console.error('📝 Error Message:', error.message);
      }
      if ('status' in error) {
        console.error('📊 Error Status:', error.status);
      }
    }
    
    await cleanup();
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Received SIGINT, cleaning up...');
  try {
    const { cleanup } = await importQueueService();
    await cleanup();
  } catch (error) {
    console.error('Error during cleanup:', error);
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM, cleaning up...');
  try {
    const { cleanup } = await importQueueService();
    await cleanup();
  } catch (error) {
    console.error('Error during cleanup:', error);
  }
  process.exit(0);
});

// Run the test
testVideoGeneration().catch(async (error) => {
  console.error('💥 Unhandled error:', error);
  try {
    const { cleanup } = await importQueueService();
    await cleanup();
  } catch (cleanupError) {
    console.error('Error during cleanup:', cleanupError);
  }
  process.exit(1);
});
