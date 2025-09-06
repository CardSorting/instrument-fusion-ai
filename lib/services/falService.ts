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

    // Create dynamic prompt based on instrument type
    const getInstrumentSpecificPrompt = (instrument: Instrument): string => {
      const instrumentName = instrument.name.toLowerCase();
      
      // Define instrument-specific requirements
      const instrumentConfigs = {
        // Keyboard instruments - require sitting
        'piano': {
          posture: 'sitting at a piano bench',
          position: 'hands positioned over piano keys',
          atmosphere: 'elegant and classical setting'
        },
        'electric-piano': {
          posture: 'sitting at an electric piano',
          position: 'hands on the keyboard',
          atmosphere: 'modern studio or stage setting'
        },
        'harpsichord': {
          posture: 'sitting at a harpsichord',
          position: 'hands on the keyboard',
          atmosphere: 'classical or baroque setting'
        },
        'pipe-organ': {
          posture: 'sitting at an organ console',
          position: 'hands on multiple keyboards, feet on pedals',
          atmosphere: 'church or concert hall setting'
        },
        'celesta': {
          posture: 'sitting at a celesta',
          position: 'hands on the keyboard',
          atmosphere: 'orchestral or chamber music setting'
        },
        
        // Percussion instruments - require sitting
        'drum-kit': {
          posture: 'sitting on a drum stool',
          position: 'hands holding drumsticks, feet on pedals',
          atmosphere: 'dynamic stage or studio setting'
        },
        'drums': {
          posture: 'sitting on a drum stool',
          position: 'hands holding drumsticks',
          atmosphere: 'energetic performance setting'
        },
        'bongos': {
          posture: 'sitting with bongos between knees',
          position: 'hands playing the bongo drums',
          atmosphere: 'rhythmic and vibrant setting'
        },
        'conga-drum': {
          posture: 'standing or sitting with conga drum',
          position: 'hands playing the conga',
          atmosphere: 'latin or world music setting'
        },
        'steel-drums': {
          posture: 'standing at steel drums',
          position: 'hands holding mallets',
          atmosphere: 'caribbean or tropical setting'
        },
        'xylophone': {
          posture: 'standing at a xylophone',
          position: 'hands holding mallets',
          atmosphere: 'orchestral or marching band setting'
        },
        
        // String instruments - can be standing or sitting
        'guitar': {
          posture: 'standing or sitting with guitar',
          position: 'guitar held against body, hands on strings and neck',
          atmosphere: 'rock, folk, or acoustic setting'
        },
        'electric-guitar': {
          posture: 'standing with electric guitar',
          position: 'guitar strapped on, hands on strings and neck',
          atmosphere: 'rock stage or studio setting'
        },
        'acoustic-guitar': {
          posture: 'sitting or standing with acoustic guitar',
          position: 'guitar held naturally, hands on strings',
          atmosphere: 'intimate acoustic or folk setting'
        },
        'violin': {
          posture: 'standing with violin under chin',
          position: 'violin held between chin and shoulder, bow in hand',
          atmosphere: 'classical concert or chamber setting'
        },
        'viola': {
          posture: 'standing with viola under chin',
          position: 'viola held between chin and shoulder, bow in hand',
          atmosphere: 'orchestral or chamber music setting'
        },
        'cello': {
          posture: 'sitting with cello between knees',
          position: 'cello held between knees, bow in hand',
          atmosphere: 'classical concert hall setting'
        },
        'double-bass': {
          posture: 'standing with double bass',
          position: 'bass held upright, hands on strings and neck',
          atmosphere: 'jazz club or orchestral setting'
        },
        'harp': {
          posture: 'sitting with harp',
          position: 'harp between knees, hands plucking strings',
          atmosphere: 'ethereal and angelic setting'
        },
        'banjo': {
          posture: 'sitting or standing with banjo',
          position: 'banjo held against body, hands on strings',
          atmosphere: 'bluegrass or folk setting'
        },
        'ukulele': {
          posture: 'sitting or standing with ukulele',
          position: 'ukulele held against body, hands on strings',
          atmosphere: 'hawaiian or casual setting'
        },
        'mandolin': {
          posture: 'sitting or standing with mandolin',
          position: 'mandolin held against body, hands on strings',
          atmosphere: 'folk or bluegrass setting'
        },
        'sitar': {
          posture: 'sitting with sitar',
          position: 'sitar held across lap, hands on strings',
          atmosphere: 'indian classical or world music setting'
        },
        'lute': {
          posture: 'sitting with lute',
          position: 'lute held against body, hands on strings',
          atmosphere: 'renaissance or medieval setting'
        },
        'koto': {
          posture: 'sitting with koto',
          position: 'koto on floor, hands with picks on strings',
          atmosphere: 'japanese traditional setting'
        },
        
        // Wind instruments - standing
        'saxophone': {
          posture: 'standing with saxophone',
          position: 'saxophone held to mouth, hands on keys',
          atmosphere: 'jazz club or big band setting'
        },
        'trumpet': {
          posture: 'standing with trumpet',
          position: 'trumpet held to mouth, hands on valves',
          atmosphere: 'jazz, classical, or marching band setting'
        },
        'trombone': {
          posture: 'standing with trombone',
          position: 'trombone held to mouth, hand on slide',
          atmosphere: 'jazz, classical, or marching band setting'
        },
        'flute': {
          posture: 'standing with flute',
          position: 'flute held horizontally to mouth, hands on keys',
          atmosphere: 'classical orchestral or chamber setting'
        },
        'clarinet': {
          posture: 'standing with clarinet',
          position: 'clarinet held to mouth, hands on keys',
          atmosphere: 'classical orchestral or jazz setting'
        },
        'oboe': {
          posture: 'standing with oboe',
          position: 'oboe held to mouth, hands on keys',
          atmosphere: 'classical orchestral setting'
        },
        'bassoon': {
          posture: 'standing with bassoon',
          position: 'bassoon held to mouth with strap, hands on keys',
          atmosphere: 'classical orchestral setting'
        },
        'french-horn': {
          posture: 'standing with french horn',
          position: 'french horn held to mouth, hand in bell',
          atmosphere: 'classical orchestral setting'
        },
        'tuba': {
          posture: 'standing with tuba',
          position: 'tuba held to mouth, hands on valves',
          atmosphere: 'marching band or orchestral setting'
        },
        'harmonica': {
          posture: 'standing or sitting with harmonica',
          position: 'harmonica held to mouth, hands cupping it',
          atmosphere: 'blues, folk, or country setting'
        },
        'pan-flute': {
          posture: 'standing with pan flute',
          position: 'pan flute held vertically to mouth',
          atmosphere: 'world music or new age setting'
        },
        'didgeridoo': {
          posture: 'standing with didgeridoo',
          position: 'didgeridoo held vertically to mouth',
          atmosphere: 'australian aboriginal or world music setting'
        },
        
        // Electronic instruments
        'synthesizer': {
          posture: 'standing at synthesizer',
          position: 'hands on keyboard and controls',
          atmosphere: 'electronic music studio or stage setting'
        },
        'keytar': {
          posture: 'standing with keytar',
          position: 'keytar strapped on, hands on keyboard',
          atmosphere: '80s synth-pop or electronic stage setting'
        },
        'sampler': {
          posture: 'standing at sampler',
          position: 'hands on pads and controls',
          atmosphere: 'hip-hop studio or electronic music setting'
        },
        'drum-machine': {
          posture: 'standing at drum machine',
          position: 'hands on pads and controls',
          atmosphere: 'electronic music studio setting'
        },
        'dj-mixer': {
          posture: 'standing at DJ mixer',
          position: 'hands on turntables and mixer',
          atmosphere: 'club or electronic music setting'
        },
        'theremin': {
          posture: 'standing with theremin',
          position: 'hands in air controlling the theremin',
          atmosphere: 'sci-fi or experimental music setting'
        },
        'vocoder': {
          posture: 'standing with microphone and vocoder',
          position: 'singing into microphone',
          atmosphere: 'electronic or robotic music setting'
        },
        
        // Vocal and other instruments
        'microphone': {
          posture: 'standing with microphone',
          position: 'singing into microphone',
          atmosphere: 'concert stage or recording studio setting'
        },
        'opera-singing': {
          posture: 'standing in operatic pose',
          position: 'dramatic singing pose with microphone',
          atmosphere: 'opera house or classical concert setting'
        },
        'beatboxing': {
          posture: 'standing with microphone',
          position: 'beatboxing into microphone',
          atmosphere: 'hip-hop or urban music setting'
        },
        'whistling': {
          posture: 'standing or sitting',
          position: 'whistling naturally',
          atmosphere: 'casual or folk music setting'
        },
        
        // Percussion accessories
        'tambourine': {
          posture: 'standing or sitting with tambourine',
          position: 'tambourine in hand, shaking or striking',
          atmosphere: 'folk, gospel, or world music setting'
        },
        'maracas': {
          posture: 'standing or sitting with maracas',
          position: 'maracas in both hands, shaking rhythmically',
          atmosphere: 'latin or caribbean music setting'
        },
        'castanets': {
          posture: 'standing or sitting with castanets',
          position: 'castanets in hands, clicking rhythmically',
          atmosphere: 'flamenco or spanish music setting'
        },
        'triangle': {
          posture: 'standing with triangle',
          position: 'triangle in one hand, striker in other',
          atmosphere: 'orchestral or marching band setting'
        },
        'cymbals': {
          posture: 'standing with cymbals',
          position: 'cymbals in both hands, ready to crash',
          atmosphere: 'orchestral or marching band setting'
        },
        'gong': {
          posture: 'standing with gong mallet',
          position: 'mallet raised, ready to strike gong',
          atmosphere: 'orchestral or ceremonial setting'
        },
        'cowbell': {
          posture: 'standing with cowbell',
          position: 'cowbell in one hand, striker in other',
          atmosphere: 'rock, latin, or marching band setting'
        }
      };
      
      const config = instrumentConfigs[instrumentName as keyof typeof instrumentConfigs];
      
      if (config) {
        return `Show the person from the user photo playing a ${instrument.name}. 
                Keep the person's appearance and facial expression exactly as they appear in the original photo.
                Have them ${config.posture} with ${config.position}.
                Create a ${config.atmosphere} that complements the instrument.
                Maintain the original lighting and background as much as possible.
                Make the changes look natural and realistic for playing a ${instrument.name}.
                Preserve the original photo's style while adapting to the instrument's requirements.`;
      }
      
      // Fallback for unknown instruments
      return `Show the person from the user photo playing a ${instrument.name}. 
              Keep the person's appearance and facial expression exactly as they appear in the original photo.
              Adjust their pose and posture to naturally accommodate playing the ${instrument.name}.
              Add the ${instrument.name} in the correct position for playing.
              Maintain the original lighting, background, and overall composition as much as possible.
              Make the changes look natural and realistic for the specific instrument.
              Preserve the original photo's style and atmosphere.`;
    };

    const prompt = getInstrumentSpecificPrompt(instrument);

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
