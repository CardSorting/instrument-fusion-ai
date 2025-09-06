import { GoogleGenAI, Modality } from "@google/genai";
import { fal } from "@fal-ai/client";
import * as fs from "node:fs";
import * as path from "node:path";
import type { Instrument, GeneratedResult } from "../types";

// Safely access environment variables to avoid "process is not defined" errors in the browser.
const API_KEY = typeof process !== 'undefined' ? process.env.API_KEY : undefined;
const ELEVENLABS_API_KEY = typeof process !== 'undefined' ? process.env.ELEVENLABS_API_KEY : undefined;
const FAL_KEY = typeof process !== 'undefined' ? process.env.FAL_KEY : undefined;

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

export const combineInstruments = async (
  instrument1: Instrument, 
  instrument2: Instrument, 
  userPhoto?: string
): Promise<GeneratedResult> => {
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


export const generateSoundEffect = async (description: string): Promise<Blob> => {
  if (!ELEVENLABS_API_KEY) {
    throw new Error("ELEVENLABS_API_KEY environment variable is not set.");
  }

  const soundPrompt = `A short, clear, high-quality audio clip of a musical phrase played on a fantastical new instrument. Its sound is described as: "${description}".`;

  const response = await fetch('https://api.elevenlabs.io/v1/text-to-sound-effects', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'xi-api-key': ELEVENLABS_API_KEY,
      'accept': 'audio/mpeg',
    },
    body: JSON.stringify({
      text: soundPrompt,
      duration_seconds: 7,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error("ElevenLabs API Error:", errorBody);
    throw new Error(`Failed to generate sound effect. Status: ${response.status}`);
  }

  const audioBlob = await response.blob();
  return audioBlob;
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
      prompt: `A short, animated music video of a musician playing a fantastical instrument. The scene is vibrant and matches the instrument's unique sound, which is described as: ${description}`,
      image_url: imageUrl,
      aspect_ratio: "1:1",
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