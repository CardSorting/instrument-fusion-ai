import { GoogleGenAI, Modality } from "@google/genai";
import { fal } from "@fal-ai/client";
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

export const combineInstruments = async (
  instrument1: Instrument, 
  instrument2: Instrument, 
  userPhoto?: string
): Promise<GeneratedResult> => {
  try {
    const response = await fetch('/api/combinations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        instrument1,
        instrument2,
        userPhoto,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to combine instruments');
    }

    const result = await response.json();
    // Extract just the generated result data, excluding the database ID and instrument objects
    return {
      image: result.image,
      text: result.text,
      userPhoto: result.userPhoto,
    };
  } catch (error) {
    console.error('Error in combineInstruments:', error);
    throw error;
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