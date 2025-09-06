import type { Instrument, InstrumentCategory } from './types';

export const INSTRUMENT_CATEGORIES: InstrumentCategory[] = ['String', 'Keyboard', 'Percussion', 'Wind', 'Electronic', 'Vocal'];

export const INSTRUMENTS: Instrument[] = [
  // String
  { name: 'Acoustic Guitar', emoji: '🎸', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=400&h=400&fit=crop&crop=center' },
  { name: 'Violin', emoji: '🎻', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Banjo', emoji: '🪕', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Cello', emoji: '🎻', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Harp', emoji: '😇', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=center' },
  { name: 'Ukulele', emoji: '🎸', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=400&h=400&fit=crop&crop=center' },
  { name: 'Double Bass', emoji: '🎻', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Sitar', emoji: '🧘', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=center' },
  { name: 'Mandolin', emoji: '🪕', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Viola', emoji: '🎻', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Lute', emoji: '📜', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=center' },
  { name: 'Koto', emoji: '🗾', category: 'String', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=center' },

  // Keyboard
  { name: 'Piano', emoji: '🎹', category: 'Keyboard', imageUrl: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400&h=400&fit=crop&crop=center' },
  { name: 'Accordion', emoji: '🪗', category: 'Keyboard', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=center' },
  { name: 'Pipe Organ', emoji: '🎹', category: 'Keyboard', imageUrl: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400&h=400&fit=crop&crop=center' },
  { name: 'Harpsichord', emoji: '🎹', category: 'Keyboard', imageUrl: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400&h=400&fit=crop&crop=center' },
  { name: 'Melodica', emoji: '🎹', category: 'Keyboard', imageUrl: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400&h=400&fit=crop&crop=center' },
  { name: 'Celesta', emoji: '✨', category: 'Keyboard', imageUrl: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400&h=400&fit=crop&crop=center' },
  { name: 'Electric Piano', emoji: '🎹', category: 'Keyboard', imageUrl: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400&h=400&fit=crop&crop=center' },
  
  // Percussion
  { name: 'Drum Kit', emoji: '🥁', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Conga Drum', emoji: '🪘', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Maracas', emoji: '🪇', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Bongos', emoji: '🪘', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Tambourine', emoji: '🔔', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Cymbals', emoji: '📀', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Xylophone', emoji: '🎶', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Gong', emoji: '🌕', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Triangle', emoji: '🔺', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Steel Drums', emoji: '🏝️', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Cowbell', emoji: '🐮', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Castanets', emoji: '💃', category: 'Percussion', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },

  // Wind
  { name: 'Saxophone', emoji: '🎷', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Trumpet', emoji: '🎺', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'French Horn', emoji: '📯', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Pan Flute', emoji: '🪈', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Clarinet', emoji: '🍃', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Trombone', emoji: '↔️', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Harmonica', emoji: '🎵', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Bagpipes', emoji: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Tuba', emoji: '🎺', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Flute', emoji: '🪈', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Oboe', emoji: '🍃', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Didgeridoo', emoji: '🇦🇺', category: 'Wind', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },

  // Electronic
  { name: 'Electric Guitar', emoji: '🎸', category: 'Electronic', imageUrl: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=400&h=400&fit=crop&crop=center' },
  { name: 'Synthesizer', emoji: '🎹', category: 'Electronic', imageUrl: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400&h=400&fit=crop&crop=center' },
  { name: 'DJ Mixer', emoji: '🎚️', category: 'Electronic', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=center' },
  { name: 'Drum Machine', emoji: '🥁', category: 'Electronic', imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=400&fit=crop&crop=center' },
  { name: 'Theremin', emoji: '📡', category: 'Electronic', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=center' },
  { name: 'Sampler', emoji: '🎛️', category: 'Electronic', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=center' },
  { name: 'Vocoder', emoji: '🤖', category: 'Electronic', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop&crop=center' },
  { name: 'Keytar', emoji: '🤘', category: 'Electronic', imageUrl: 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400&h=400&fit=crop&crop=center' },
  
  // Vocal
  { name: 'Microphone', emoji: '🎤', category: 'Vocal', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Megaphone', emoji: '📣', category: 'Vocal', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Beatboxing', emoji: '🗣️', category: 'Vocal', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Yodeling', emoji: '⛰️', category: 'Vocal', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Opera Singing', emoji: '🎭', category: 'Vocal', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
  { name: 'Whistling', emoji: '😗', category: 'Vocal', imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center' },
];