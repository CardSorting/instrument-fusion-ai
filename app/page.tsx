'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Instrument, GeneratedResult } from '@/lib/types';
import { INSTRUMENTS } from '@/lib/constants';
import InstrumentGrid from './components/InstrumentGrid';
import SelectionDisplay from './components/SelectionDisplay';
import ResultDisplay from './components/ResultDisplay';
import HistoryDisplay from './components/HistoryDisplay';
import Loader from './components/Loader';
import PhotoUpload from './components/PhotoUpload';
import JobProgress from './components/JobProgress';
import { SparklesIcon, ShuffleIcon } from './components/icons';

const App: React.FC = () => {
  const [selectedInstrument, setSelectedInstrument] = useState<Instrument | null>(null);
  const [generatedResult, setGeneratedResult] = useState<GeneratedResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [jobProgress, setJobProgress] = useState<any>(null);
  const [currentCombinationId, setCurrentCombinationId] = useState<number | null>(null);

  // Poll for job progress
  useEffect(() => {
    if (!currentJobId) return;

    const pollJob = async () => {
      try {
        const response = await fetch(`/api/jobs/${currentJobId}`);
        if (response.ok) {
          const progress = await response.json();
          setJobProgress(progress);
          
          if (progress.status === 'completed' && progress.result) {
            setGeneratedResult(prev => prev ? {
              ...prev,
              videoUrl: progress.result.videoUrl,
            } : null);
            setIsLoading(false);
            setCurrentJobId(null);
          } else if (progress.status === 'failed') {
            setError(progress.error || 'Video generation failed');
            setIsLoading(false);
            setCurrentJobId(null);
          }
        }
      } catch (error) {
        console.error('Error polling job:', error);
      }
    };

    const interval = setInterval(pollJob, 2000); // Poll every 2 seconds
    return () => clearInterval(interval);
  }, [currentJobId, generatedResult?.text, userPhoto]);

  const handleSelectInstrument = (instrument: Instrument) => {
    if (isLoading) return;
    
    if (instrument.name === selectedInstrument?.name) {
      setSelectedInstrument(null);
      return;
    }

    setSelectedInstrument(instrument);
  };

  const handleReset = () => {
    setSelectedInstrument(null);
    setGeneratedResult(null);
    setError(null);
    setIsLoading(false);
    setUserPhoto(null);
    setCurrentJobId(null);
    setJobProgress(null);
    setCurrentCombinationId(null);
  };

  const handleRandomize = () => {
    if (isLoading) return;
    
    // Get a random instrument
    const shuffledInstruments = [...INSTRUMENTS].sort(() => Math.random() - 0.5);
    const randomInstrument = shuffledInstruments[0];
    
    setSelectedInstrument(randomInstrument);
    setGeneratedResult(null);
    setError(null);
  };

  const handleGenerateThumbnail = useCallback(async () => {
    if (!selectedInstrument) {
      setError("Please select an instrument to create a music video.");
      return;
    }

    if (!userPhoto) {
      setError("Please upload a photo to create your music video.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedResult(null);
    setJobProgress(null);

    try {
      const response = await fetch('/api/combinations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          instrument: selectedInstrument,
          userPhoto: userPhoto,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create music video thumbnail');
      }

      const result = await response.json();
      
      // Set result with thumbnail
      setGeneratedResult({
        image: result.image,
        text: result.text,
        userPhoto: result.userPhoto,
        videoUrl: undefined,
      });
      
      // Store combination ID for video generation
      setCurrentCombinationId(result.id);
      setIsLoading(false);
    } catch (err) {
      console.error(err);
      setError("Failed to create your music video thumbnail. The AI might be resting. Please try again later.");
      setIsLoading(false);
    }
  }, [selectedInstrument, userPhoto]);

  const handleGenerateVideo = useCallback(async () => {
    if (!currentCombinationId || !generatedResult) {
      setError("Please generate a thumbnail first.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setJobProgress(null);

    try {
      const response = await fetch('/api/generate-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          combinationId: currentCombinationId,
          imageUrl: generatedResult.image,
          description: generatedResult.text,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate video');
      }

      const result = await response.json();
      
      // Start tracking the video generation job
      setCurrentJobId(result.jobId);
    } catch (err) {
      console.error(err);
      setError("Failed to generate video. Please try again later.");
      setIsLoading(false);
    }
  }, [currentCombinationId, generatedResult]);

  const canGenerateThumbnail = selectedInstrument && userPhoto && !isLoading;
  const canGenerateVideo = currentCombinationId && generatedResult && !isLoading && !generatedResult.videoUrl;

  return (
    <div className="min-h-screen bg-slate-900 text-gray-100 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <div className="flex items-center justify-center gap-3">
            <SparklesIcon className="w-8 h-8 text-teal-400" />
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight bg-gradient-to-r from-teal-300 to-sky-400 text-transparent bg-clip-text">
              Music Video Generator AI
            </h1>
          </div>
          <p className="mt-4 text-lg text-slate-400 max-w-2xl mx-auto">
            Upload your photo, select an instrument, and watch AI create an amazing music video thumbnail of you performing!
          </p>
        </header>

        <main>
          <div className="bg-slate-800/50 p-6 rounded-2xl shadow-2xl border border-slate-700">
            <SelectionDisplay 
              instrument={selectedInstrument} 
            />

            <div className="my-6">
              <PhotoUpload 
                onPhotoSelect={setUserPhoto}
                selectedPhoto={userPhoto}
              />
            </div>

            <div className="flex items-center justify-center space-x-4 my-6">
              {!generatedResult ? (
                <button 
                  onClick={handleGenerateThumbnail}
                  disabled={!canGenerateThumbnail}
                  className={`px-8 py-3 text-lg font-semibold rounded-full transition-all duration-300 ease-in-out flex items-center gap-2 ${
                    canGenerateThumbnail 
                      ? 'bg-teal-500 hover:bg-teal-400 text-white shadow-lg hover:shadow-teal-500/50 transform hover:scale-105' 
                      : 'bg-slate-600 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <SparklesIcon className="w-5 h-5" />
                  Generate Thumbnail
                </button>
              ) : (
                <button 
                  onClick={handleGenerateVideo}
                  disabled={!canGenerateVideo}
                  className={`px-8 py-3 text-lg font-semibold rounded-full transition-all duration-300 ease-in-out flex items-center gap-2 ${
                    canGenerateVideo 
                      ? 'bg-purple-500 hover:bg-purple-400 text-white shadow-lg hover:shadow-purple-500/50 transform hover:scale-105' 
                      : 'bg-slate-600 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <SparklesIcon className="w-5 h-5" />
                  Generate Video
                </button>
              )}
              <button
                onClick={handleRandomize}
                disabled={isLoading}
                className={`px-6 py-3 font-medium rounded-full transition-all duration-300 ease-in-out flex items-center gap-2 ${
                  isLoading
                    ? "bg-slate-600 text-slate-400 cursor-not-allowed"
                    : "text-purple-400 hover:text-white hover:bg-purple-600 border border-purple-400 hover:border-purple-600"
                }`}
              >
                <ShuffleIcon className="w-4 h-4" />
                Randomize
              </button>
              <button
                onClick={handleReset}
                className="px-6 py-3 font-medium text-slate-400 hover:text-white hover:bg-slate-700 rounded-full transition-colors"
              >
                Reset
              </button>
            </div>
            
            {jobProgress && <JobProgress progress={jobProgress} />}
            {isLoading && !jobProgress && <Loader />}
            {error && <p className="text-center text-red-400 mt-4 bg-red-900/50 p-3 rounded-lg">{error}</p>}
            {generatedResult && !jobProgress && (
              <ResultDisplay 
                result={generatedResult} 
                onGenerateVideo={handleGenerateVideo}
                canGenerateVideo={Boolean(canGenerateVideo)}
                isGeneratingVideo={Boolean(isLoading && currentJobId !== null)}
              />
            )}

            {!generatedResult && !isLoading && (
              <>
                <div className="text-center mt-10 border-t border-slate-700 pt-6">
                  <h2 className="text-2xl font-bold">Select an Instrument to Begin</h2>
                  <p className="text-slate-400 mt-1 mb-6">
                    {selectedInstrument ? `Selected: ${selectedInstrument.name}` : 'Choose an instrument for your music video'}
                  </p>
                </div>
                <InstrumentGrid 
                  instruments={INSTRUMENTS}
                  onSelect={handleSelectInstrument}
                  selectedInstruments={selectedInstrument ? [selectedInstrument] : []}
                />
              </>
            )}
          </div>
        </main>

        <HistoryDisplay />
        
        <footer className="text-center mt-8 text-slate-500 text-sm">
          <p>Powered by FAL AI. Created with passion by a world-class React engineer.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;