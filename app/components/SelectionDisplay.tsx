import React from 'react';
import type { Instrument } from '@/lib/types';
import { PlusIcon } from './icons';

interface SelectionDisplayProps {
  instrument1: Instrument | null;
  instrument2: Instrument | null;
}

const InstrumentCard: React.FC<{ instrument: Instrument | null }> = ({ instrument }) => (
  <div className="flex-1 flex flex-col items-center justify-center bg-slate-700/50 rounded-xl p-4 h-48 border-2 border-dashed border-slate-600">
    {instrument ? (
      <>
        <div className="w-24 h-24 bg-slate-800/50 rounded-full mb-3 flex items-center justify-center overflow-hidden">
          {instrument.imageUrl ? (
            <>
              <img 
                src={instrument.imageUrl} 
                alt={instrument.name}
                className="w-full h-full object-cover rounded-full"
                onError={(e) => {
                  // Hide the image and show emoji if image fails to load
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
              <span className="text-5xl hidden" role="img" aria-label={instrument.name}>{instrument.emoji}</span>
            </>
          ) : (
            <span className="text-5xl" role="img" aria-label={instrument.name}>{instrument.emoji}</span>
          )}
        </div>
        <p className="font-bold text-center">{instrument.name}</p>
      </>
    ) : (
      <div className="text-center text-slate-400">
        <div className="w-24 h-24 bg-slate-800 rounded-full mb-3 flex items-center justify-center">
            <span className="text-3xl">?</span>
        </div>
        <p className="font-semibold">Select an Instrument</p>
      </div>
    )}
  </div>
);

const SelectionDisplay: React.FC<SelectionDisplayProps> = ({ instrument1, instrument2 }) => {
  return (
    <div className="flex items-center justify-center gap-4 sm:gap-8">
      <InstrumentCard instrument={instrument1} />
      <div className="text-teal-400">
        <PlusIcon className="w-10 h-10" />
      </div>
      <InstrumentCard instrument={instrument2} />
    </div>
  );
};

export default SelectionDisplay;