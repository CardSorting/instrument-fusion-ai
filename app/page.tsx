'use client';

import React, { useState, useCallback } from 'react';
import { Instrument, GeneratedResult } from '@/lib/types';
import { INSTRUMENTS } from '@/lib/constants';
import InstrumentGrid from './components/InstrumentGrid';
import SelectionDisplay from './components/SelectionDisplay';
import ResultDisplay from './components/ResultDisplay';
import HistoryDisplay from './components/HistoryDisplay';
import Loader from './components/Loader';
import PhotoUpload from './components/PhotoUpload';
import { SparklesIcon, ShuffleIcon } from './components/icons';

const App: React.FC = () => {
  const [selectedInstrument1, setSelectedInstrument1] = useState<Instrument | null>(null);
  const [selectedInstrument2, setSelectedInstrument2] = useState<Instrument | null>(null);
  const [generatedResult, setGeneratedResult] = useState<GeneratedResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [userPhoto, setUserPhoto] = useState<string | null>(null);

  const handleSelectInstrument = (instrument: Instrument) => {
    if (isLoading) return;
    
    if (instrument.name === selectedInstrument1?.name) {
      setSelectedInstrument1(null);
      return;
    }
    if (instrument.name === selectedInstrument2?.name) {
      setSelectedInstrument2(null);
      return;
    }

    if (!selectedInstrument1) {
      setSelectedInstrument1(instrument);
    } else if (!selectedInstrument2) {
      setSelectedInstrument2(instrument);
    }
  };

  const handleReset = () => {
    setSelectedInstrument1(null);
    setSelectedInstrument2(null);
    setGeneratedResult(null);
    setError(null);
    setIsLoading(false);
    setUserPhoto(null);
  };

  const handleRandomize = () => {
    if (isLoading) return;
    
    // Get two random different instruments
    const shuffledInstruments = [...INSTRUMENTS].sort(() => Math.random() - 0.5);
    const randomInstrument1 = shuffledInstruments[0];
    const randomInstrument2 = shuffledInstruments[1];
    
    setSelectedInstrument1(randomInstrument1);
    setSelectedInstrument2(randomInstrument2);
    setGeneratedResult(null);
    setError(null);
  };

  const handleCombine = useCallback(async () => {
    if (!selectedInstrument1 || !selectedInstrument2) {
      setError("Please select two instruments to combine.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedResult(null);

    try {
      const response = await fetch('/api/combinations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          instrument1: selectedInstrument1,
          instrument2: selectedInstrument2,
          userPhoto: userPhoto,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create combination');
      }

      const result = await response.json();
      setGeneratedResult({
        image: result.image,
        text: result.text,
      });
    } catch (err) {
      console.error(err);
      setError("Failed to create a new instrument. The AI might be resting. Please try again later.");
    } finally {
      setIsLoading(false);
    }
  }, [selectedInstrument1, selectedInstrument2]);

  const canCombine = selectedInstrument1 && selectedInstrument2 && !isLoading;

  return (
    <div className="min-h-screen bg-slate-900 text-gray-100 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <div className="flex items-center justify-center gap-3">
            <SparklesIcon className="w-8 h-8 text-teal-400" />
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight bg-gradient-to-r from-teal-300 to-sky-400 text-transparent bg-clip-text">
              Instrument Fusion AI
            </h1>
          </div>
          <p className="mt-4 text-lg text-slate-400 max-w-2xl mx-auto">
            Select two musical instruments and watch AI magically combine them into something new.
          </p>
        </header>

        <main>
          <div className="bg-slate-800/50 p-6 rounded-2xl shadow-2xl border border-slate-700">
            <SelectionDisplay 
              instrument1={selectedInstrument1} 
              instrument2={selectedInstrument2} 
            />

            <div className="my-6">
              <PhotoUpload 
                onPhotoSelect={setUserPhoto}
                selectedPhoto={userPhoto}
              />
            </div>

            <div className="flex items-center justify-center space-x-4 my-6">
              <button 
                onClick={handleCombine}
                disabled={!canCombine}
                className={`px-8 py-3 text-lg font-semibold rounded-full transition-all duration-300 ease-in-out flex items-center gap-2 ${
                  canCombine 
                    ? 'bg-teal-500 hover:bg-teal-400 text-white shadow-lg hover:shadow-teal-500/50 transform hover:scale-105' 
                    : 'bg-slate-600 text-slate-400 cursor-not-allowed'
                }`}
              >
                <SparklesIcon className="w-5 h-5" />
                Combine
              </button>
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
            
            {isLoading && <Loader />}
            {error && <p className="text-center text-red-400 mt-4 bg-red-900/50 p-3 rounded-lg">{error}</p>}
            {generatedResult && <ResultDisplay result={generatedResult} />}

            {!generatedResult && !isLoading && (
              <>
                <div className="text-center mt-10 border-t border-slate-700 pt-6">
                  <h2 className="text-2xl font-bold">Select Two Instruments to Begin</h2>
                  <p className="text-slate-400 mt-1 mb-6">
                    {`You have selected ${selectedInstrument1 && selectedInstrument2 ? 2 : (selectedInstrument1 || selectedInstrument2 ? 1 : 0)} of 2 instruments.`}
                  </p>
                </div>
                <InstrumentGrid 
                  instruments={INSTRUMENTS}
                  onSelect={handleSelectInstrument}
                  selectedInstruments={[selectedInstrument1, selectedInstrument2].filter(Boolean) as Instrument[]}
                />
              </>
            )}
          </div>
        </main>

        <HistoryDisplay />
        
        <footer className="text-center mt-8 text-slate-500 text-sm">
          <p>Powered by Google Gemini. Created with passion by a world-class React engineer.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;