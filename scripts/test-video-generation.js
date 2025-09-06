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
