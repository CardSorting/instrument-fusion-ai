import { fal } from "@fal-ai/client";
import type { Instrument, GeneratedResult } from "../types";

// Safely access environment variables to avoid "process is not defined" errors in the browser.
const FAL_KEY = typeof process !== 'undefined' ? process.env.FAL_KEY : undefined;

if (FAL_KEY) {
  fal.config({
    credentials: FAL_KEY,
  });
}

export const generateMusicVideo = async (
  instrument: Instrument, 
  userPhoto: string
): Promise<GeneratedResult> => {
  try {
    const response = await fetch('/api/combinations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        instrument,
        userPhoto,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to generate music video');
    }

    const result = await response.json();
    // Extract just the generated result data, excluding the database ID and instrument objects
    return {
      image: result.image,
      text: result.text,
      userPhoto: result.userPhoto,
      videoUrl: result.videoUrl,
    };
  } catch (error) {
    console.error('Error in generateMusicVideo:', error);
    throw error;
  }
};

// Generate music video thumbnail using FAL AI nano-banana edit
export const generateMusicVideoThumbnail = async (
  instrument: Instrument,
  userPhoto: string
): Promise<string> => {
  if (!FAL_KEY) {
    throw new Error("FAL_KEY environment variable is not set.");
  }

  try {
    // Validate input
    if (!userPhoto) {
      throw new Error("User photo is required for thumbnail generation");
    }

    console.log("Generating thumbnail with FAL AI nano-banana/edit model");
    console.log("User photo length:", userPhoto.length);

    // Create the prompt for image editing
    const prompt = `Create an exciting music video thumbnail featuring the person from the user photo playing a ${instrument.name}. 
                   The scene should be dynamic and energetic, like a professional music video.
                   The person should be in an expressive, engaging pose while playing the instrument.
                   Use dramatic lighting, vibrant colors, and a concert-like atmosphere.
                   The background should be visually striking - think concert stage, studio with neon lights, or outdoor performance venue.
                   The image should capture the energy and passion of live music performance.
                   Make it look like a thumbnail for a viral music video on social media.
                   High quality, photorealistic, and visually stunning.`;

    // Convert base64 data to proper data URI format for FAL AI
    const imageDataUri = `data:image/png;base64,${userPhoto}`;
    
    const result = await fal.subscribe("fal-ai/nano-banana/edit", {
      input: {
        prompt: prompt,
        image_urls: [imageDataUri], // Use the properly formatted data URI
        num_images: 1,
        output_format: "png"
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === "IN_PROGRESS") {
          update.logs.map((log) => log.message).forEach(console.log);
        }
      },
    });

    const imageUrl = result?.data?.images?.[0]?.url;
    if (!imageUrl) {
      throw new Error("Failed to generate music video thumbnail. The API did not return an image URL.");
    }

    return imageUrl;
  } catch (error) {
    console.error('Error in generateMusicVideoThumbnail:', error);
    
    // Log more detailed error information for debugging
    if (error && typeof error === 'object' && 'body' in error) {
      console.error('FAL AI Error Details:', JSON.stringify(error.body, null, 2));
    }
    
    throw error;
  }
};

// Generate text description using FAL AI (using a text generation model)
export const generateMusicVideoDescription = async (
  instrument: Instrument
): Promise<string> => {
  if (!FAL_KEY) {
    throw new Error("FAL_KEY environment variable is not set.");
  }

  try {
    // For text generation, we'll use a different FAL model or create a simple prompt-based approach
    // Since FAL doesn't have a direct text generation model like Gemini, we'll create a structured description
    const descriptions = {
      'piano': '**Video Title:** "Piano Dreams" - A cinematic music video featuring a passionate pianist in a grand concert hall, with dramatic lighting and emotional depth.',
      'guitar': '**Video Title:** "Electric Soul" - An energetic performance video with dynamic camera movements, neon lights, and the raw power of live music.',
      'drums': '**Video Title:** "Rhythm of Fire" - A high-energy drum performance with explosive visuals, stage pyrotechnics, and crowd energy.',
      'violin': '**Video Title:** "Strings of Passion" - An elegant and emotional violin performance with beautiful lighting and artistic cinematography.',
      'saxophone': '**Video Title:** "Jazz Nights" - A smooth jazz performance in an intimate club setting with warm, golden lighting.',
    };

    const defaultDescription = `**Video Title:** "${instrument.name} Performance" - An exciting music video featuring a dynamic performance with ${instrument.name}, showcasing the energy and passion of live music with professional production quality.`;

    return descriptions[instrument.name.toLowerCase() as keyof typeof descriptions] || defaultDescription;
  } catch (error) {
    console.error('Error in generateMusicVideoDescription:', error);
    throw error;
  }
};

export const generateSoundEffect = async (videoUrl: string, description: string): Promise<string> => {
  if (!FAL_KEY) {
    throw new Error("FAL_KEY environment variable is not set.");
  }

  const soundPrompt = `Musical performance sound effects for a ${description}. Include instrument sounds, ambient music, and performance atmosphere.`;

  try {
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
  } catch (error) {
    console.error("FAL Sound Effect API Error:", error);
    throw new Error(`Failed to generate sound effect: ${error}`);
  }
};

export const generateVideo = async (
  imageUrl: string,
  description: string,
  onLog: (log: string) => void
): Promise<string> => {
  if (!FAL_KEY) {
    throw new Error("FAL_KEY environment variable is not set.");
  }

  onLog("Submitting request to video generator...");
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
        update.logs.forEach((log) => onLog(log.message));
      } else if (update.status === "COMPLETED") {
        onLog("Video generation complete!");
      }
    },
  });

  const videoUrl = result?.data?.video?.url;
  if (!videoUrl) {
    console.error("fal.ai response:", result);
    throw new Error("Failed to generate video. The API did not return a video URL.");
  }

  return videoUrl;
};

export const generateVideoWithSound = async (
  imageUrl: string,
  description: string,
  onLog: (log: string) => void
): Promise<string> => {
  if (!FAL_KEY) {
    throw new Error("FAL_KEY environment variable is not set.");
  }

  try {
    // Step 1: Generate the video
    onLog("Generating video from image...");
    const videoUrl = await generateVideo(imageUrl, description, onLog);
    
    // Step 2: Add sound effects to the video
    onLog("Adding sound effects to video...");
    const videoWithSound = await generateSoundEffect(videoUrl, description);
    
    onLog("Video with sound effects complete!");
    return videoWithSound;
  } catch (error) {
    console.error("Error in generateVideoWithSound:", error);
    throw error;
  }
};
