import React, { useState } from 'react';
import type { Instrument, InstrumentCategory } from '@/lib/types';
import { INSTRUMENT_CATEGORIES } from '@/lib/constants';

interface InstrumentGridProps {
  instruments: Instrument[];
  onSelect: (instrument: Instrument) => void;
  selectedInstruments: Instrument[];
}

const InstrumentGrid: React.FC<InstrumentGridProps> = ({ instruments, onSelect, selectedInstruments }) => {
  const [activeCategory, setActiveCategory] = useState<InstrumentCategory>(INSTRUMENT_CATEGORIES[0]);
  const isSelectionFull = selectedInstruments.length >= 2;
  
  const categoryInstruments = instruments.filter(inst => inst.category === activeCategory);

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center justify-center gap-2 border-b border-slate-700 pb-4">
        {INSTRUMENT_CATEGORIES.map(category => (
          <button
            key={category}
            onClick={() => setActiveCategory(category)}
            className={`px-4 py-2 text-sm font-semibold rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-teal-400 ${
              activeCategory === category
                ? 'bg-teal-500 text-white'
                : 'text-slate-300 bg-slate-800 hover:bg-slate-700'
            }`}
          >
            {category}
          </button>
        ))}
      </div>
      
      {/* Instrument Grid for Active Tab */}
      <div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
          {categoryInstruments.map((instrument) => {
            const isSelected = selectedInstruments.some(inst => inst.name === instrument.name);
            const isDisabled = isSelectionFull && !isSelected;

            return (
              <button
                key={instrument.name}
                onClick={() => onSelect(instrument)}
                disabled={isDisabled}
                className={`flex flex-col items-center justify-center p-2 aspect-square text-center rounded-lg group transition-all duration-300 transform focus:outline-none focus:ring-4 focus:ring-teal-500 focus:ring-opacity-75 ${
                  isSelected ? 'ring-4 ring-teal-400 bg-slate-700' : 'ring-2 ring-transparent bg-slate-800'
                } ${isDisabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer hover:bg-slate-700 hover:scale-105'}`}
                aria-pressed={isSelected}
                aria-label={instrument.name}
              >
                {instrument.imageUrl ? (
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg overflow-hidden mb-2">
                    <img 
                      src={instrument.imageUrl} 
                      alt={instrument.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // Hide the image and show emoji if image fails to load
                        e.currentTarget.style.display = 'none';
                        e.currentTarget.nextElementSibling?.classList.remove('hidden');
                      }}
                    />
                    <span className="text-4xl sm:text-5xl hidden" role="img" aria-hidden="true">{instrument.emoji}</span>
                  </div>
                ) : (
                  <span className="text-4xl sm:text-5xl" role="img" aria-hidden="true">{instrument.emoji}</span>
                )}
                <span className="font-semibold text-white text-xs sm:text-sm truncate mt-2">{instrument.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default InstrumentGrid;