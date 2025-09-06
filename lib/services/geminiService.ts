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
  if (!API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  // Prompt for the text generation model
  const textPrompt = `You are a creative luthier and musical inventor. You have just created a new instrument by combining a ${instrument1.name} and a ${instrument2.name}. Invent a creative name for this new instrument. Then, write a short, imaginative description of what it sounds like and what makes it unique. The name should be the first line of your response, formatted as: **Name:** [Invented Name]`;

  // Get stock images for the instruments
  const instrument1Image = await fetchStockImage(instrument1.imageUrl || '');
  const instrument2Image = await fetchStockImage(instrument2.imageUrl || '');

  // Create the image-to-image generation prompt
  const imagePrompt = [
    { 
      text: `Create a fantastical hybrid musical instrument by combining these two instruments: ${instrument1.name} and ${instrument2.name}. 
             The result should be a seamless fusion that maintains the essential characteristics of both instruments while creating something entirely new and magical. 
             Make it look like a real, playable instrument that a musician would be excited to perform with. 
             ${userPhoto ? 'Include the person from the uploaded photo as the musician playing this new instrument.' : 'Include a musician joyfully playing this new instrument.'}
             The scene should be dynamic and engaging, with the musician in an expressive pose that shows their excitement about this unique creation.` 
    },
    {
      inlineData: {
        mimeType: "image/png",
        data: instrument1Image,
      },
    },
    {
      inlineData: {
        mimeType: "image/png", 
        data: instrument2Image,
      },
    },
    ...(userPhoto ? [{
      inlineData: {
        mimeType: "image/png",
        data: userPhoto,
      },
    }] : [])
  ];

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
};

// Helper function to fetch and convert stock images to base64
const fetchStockImage = async (imageUrl: string): Promise<string> => {
  try {
    const response = await fetch(imageUrl);
    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    return base64;
  } catch (error) {
    console.error('Error fetching stock image:', error);
    // Return a placeholder base64 image if fetch fails
    return '';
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