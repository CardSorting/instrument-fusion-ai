import React, { useState, useEffect } from 'react';
import type { GeneratedResult } from '@/lib/types';
import { generateSoundEffect, generateVideo } from '@/lib/services/geminiService';
import { MusicNoteIcon, VideoCameraIcon } from './icons';

interface ResultDisplayProps {
  result: GeneratedResult;
}

const ResultDisplay: React.FC<ResultDisplayProps> = ({ result }) => {
  const [isSoundLoading, setIsSoundLoading] = useState(false);
  const [soundUrl, setSoundUrl] = useState<string | null>(null);
  const [soundError, setSoundError] = useState<string | null>(null);

  const [isVideoLoading, setIsVideoLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoLogs, setVideoLogs] = useState<string[]>([]);

  // Clean up the object URLs when the component unmounts or the result changes
  useEffect(() => {
    const currentSoundUrl = soundUrl;
    return () => {
      if (currentSoundUrl) {
        URL.revokeObjectURL(currentSoundUrl);
      }
    };
  }, [soundUrl]);


  const parts = result.text.split('\n').filter(p => p.trim() !== '');
  const title = parts[0] || "Your New Instrument";
  const description = parts.slice(1).join('\n');

  const handleGenerateSound = async () => {
    if (!description) return;

    setIsSoundLoading(true);
    setSoundError(null);
    setSoundUrl(null); 

    try {
      const audioBlob = await generateSoundEffect(description);
      const url = URL.createObjectURL(audioBlob);
      setSoundUrl(url);
    } catch (err) {
      console.error(err);
      setSoundError("Could not generate a sound demo. The sound waves might be shy today.");
    } finally {
      setIsSoundLoading(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!description || !result.image) return;

    setIsVideoLoading(true);
    setVideoError(null);
    setVideoUrl(null);
    setVideoLogs([]);

    const log = (message: string) => {
        setVideoLogs(prev => [...prev, message]);
    }

    try {
      const url = await generateVideo(result.image, description, log);
      setVideoUrl(url);
    } catch (err) {
      console.error(err);
      setVideoError("Could not create the music video. The AI director is on a break.");
      log(`Error: ${(err as Error).message}`);
    } finally {
      setIsVideoLoading(false);
    }
  };

  return (
    <div className="mt-8 animate-fade-in bg-slate-900/50 p-6 sm:p-8 rounded-xl border border-teal-500/30">
        <h2 className="text-3xl font-bold text-center mb-6 bg-gradient-to-r from-teal-300 to-sky-400 text-transparent bg-clip-text">
            Fusion Complete!
        </h2>
      <div className="flex flex-col gap-6 items-center text-center">
        {!videoUrl && (
            <div className="w-full max-w-md">
            <img 
                src={result.image} 
                alt="Generated Instrument" 
                className="w-full rounded-lg shadow-2xl shadow-teal-500/30"
            />
            </div>
        )}

        {videoUrl && (
            <div className="w-full max-w-md space-y-4 animate-fade-in">
                <h4 className="text-xl font-bold text-white">Your Music Video</h4>
                <video src={videoUrl} controls autoPlay loop className="w-full rounded-lg shadow-2xl shadow-sky-500/30" />
            </div>
        )}

        <div className="w-full max-w-xl">
          <h3 className="text-3xl font-bold mb-3 text-white">{title.replace('**Name:**', '').trim()}</h3>
          <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{description}</p>
          
          <div className="mt-6 space-y-4">
            {/* Sound Generation UI */}
            {!soundUrl && !isSoundLoading && !isVideoLoading && (
              <button
                onClick={handleGenerateSound}
                className="px-6 py-3 font-semibold rounded-full transition-all duration-300 ease-in-out flex items-center gap-2 mx-auto bg-sky-500 hover:bg-sky-400 text-white shadow-lg hover:shadow-sky-500/50 transform hover:scale-105"
                aria-label="Generate a sound demo"
              >
                <MusicNoteIcon className="w-5 h-5" />
                Hear a Demo
              </button>
            )}
            {isSoundLoading && (
                <div className="flex items-center justify-center gap-3 text-slate-400 p-3">
                    <div className="w-3 h-3 rounded-full bg-sky-400 animate-pulse [animation-delay:-0.3s]"></div>
	                <div className="w-3 h-3 rounded-full bg-sky-400 animate-pulse [animation-delay:-0.15s]"></div>
	                <div className="w-3 h-3 rounded-full bg-sky-400 animate-pulse"></div>
                    <span>Crafting the soundscape...</span>
                </div>
            )}
            {soundError && <p className="text-center text-red-400 mt-2 bg-red-900/50 p-3 rounded-lg">{soundError}</p>}
            {soundUrl && (
                <div className="animate-fade-in">
                    <audio controls src={soundUrl} className="w-full max-w-sm mx-auto">
                        Your browser does not support the audio element.
                    </audio>
                </div>
            )}

            {/* Video Generation UI */}
            {soundUrl && !videoUrl && !isVideoLoading && (
                <button
                onClick={handleGenerateVideo}
                className="px-6 py-3 font-semibold rounded-full transition-all duration-300 ease-in-out flex items-center gap-2 mx-auto bg-violet-500 hover:bg-violet-400 text-white shadow-lg hover:shadow-violet-500/50 transform hover:scale-105"
                aria-label="Create a music video"
              >
                <VideoCameraIcon className="w-5 h-5" />
                Create Music Video
              </button>
            )}
            {isVideoLoading && (
                <div className="w-full max-w-md mx-auto text-left bg-slate-800 p-4 rounded-lg">
                    <div className="flex items-center justify-center gap-3 text-slate-400 mb-3">
                        <div className="w-3 h-3 rounded-full bg-violet-400 animate-pulse [animation-delay:-0.3s]"></div>
	                    <div className="w-3 h-3 rounded-full bg-violet-400 animate-pulse [animation-delay:-0.15s]"></div>
	                    <div className="w-3 h-3 rounded-full bg-violet-400 animate-pulse"></div>
                        <span>Directing the music video...</span>
                    </div>
                    <div className="text-xs text-slate-400 font-mono h-24 overflow-y-auto bg-slate-900 p-2 rounded">
                        {videoLogs.map((log, i) => <p key={i}>&gt; {log}</p>)}
                    </div>
                </div>
            )}
             {videoError && <p className="text-center text-red-400 mt-2 bg-red-900/50 p-3 rounded-lg">{videoError}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultDisplay;