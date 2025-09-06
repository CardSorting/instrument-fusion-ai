import React from 'react';
import type { GeneratedResult } from '@/lib/types';
import { VideoCameraIcon } from './icons';

interface ResultDisplayProps {
  result: GeneratedResult;
}

const ResultDisplay: React.FC<ResultDisplayProps> = ({ result }) => {
  const parts = result.text.split('\n').filter(p => p.trim() !== '');
  const title = parts[0] || "Your Music Video";
  const description = parts.slice(1).join('\n');

  return (
    <div className="mt-8 animate-fade-in bg-slate-900/50 p-6 sm:p-8 rounded-xl border border-teal-500/30">
        <h2 className="text-3xl font-bold text-center mb-6 bg-gradient-to-r from-teal-300 to-sky-400 text-transparent bg-clip-text">
            Music Video Complete!
        </h2>
      <div className="flex flex-col gap-6 items-center text-center">
        {/* Show video if available, otherwise show thumbnail */}
        {result.videoUrl ? (
            <div className="w-full max-w-2xl space-y-4 animate-fade-in">
                <h4 className="text-xl font-bold text-white">Your Music Video</h4>
                <video 
                    src={result.videoUrl} 
                    controls 
                    autoPlay 
                    loop 
                    className="w-full rounded-lg shadow-2xl shadow-sky-500/30" 
                />
            </div>
        ) : (
            <div className="w-full max-w-md">
                <img 
                    src={result.image} 
                    alt="Music Video Thumbnail" 
                    className="w-full rounded-lg shadow-2xl shadow-teal-500/30"
                />
                <p className="text-slate-400 mt-2 text-sm">Video generation in progress...</p>
            </div>
        )}

        <div className="w-full max-w-xl">
          <h3 className="text-3xl font-bold mb-3 text-white">{title.replace('**Video Title:**', '').trim()}</h3>
          <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{description}</p>
        </div>
      </div>
    </div>
  );
};

export default ResultDisplay;