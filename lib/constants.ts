import type { Instrument, InstrumentCategory } from './types';

export const INSTRUMENT_CATEGORIES: InstrumentCategory[] = ['String', 'Keyboard', 'Percussion', 'Wind', 'Electronic', 'Vocal'];

export const INSTRUMENTS: Instrument[] = [
  // String
  { name: 'Acoustic Guitar', emoji: '🎸', category: 'String', imageUrl: '/instruments/acoustic-guitar.png' },
  { name: 'Violin', emoji: '🎻', category: 'String', imageUrl: '/instruments/violin.png' },
  { name: 'Banjo', emoji: '🪕', category: 'String', imageUrl: '/instruments/banjo.png' },
  { name: 'Cello', emoji: '🎻', category: 'String', imageUrl: '/instruments/cello.png' },
  { name: 'Harp', emoji: '😇', category: 'String', imageUrl: '/instruments/harp.png' },
  { name: 'Ukulele', emoji: '🎸', category: 'String', imageUrl: '/instruments/ukulele.png' },
  { name: 'Double Bass', emoji: '🎻', category: 'String', imageUrl: '/instruments/double-bass.png' },
  { name: 'Sitar', emoji: '🧘', category: 'String', imageUrl: '/instruments/sitar.png' },
  { name: 'Mandolin', emoji: '🪕', category: 'String', imageUrl: '/instruments/mandolin.png' },
  { name: 'Viola', emoji: '🎻', category: 'String', imageUrl: '/instruments/viola.png' },
  { name: 'Lute', emoji: '📜', category: 'String', imageUrl: '/instruments/lute.png' },
  { name: 'Koto', emoji: '🗾', category: 'String', imageUrl: '/instruments/koto.png' },

  // Keyboard
  { name: 'Piano', emoji: '🎹', category: 'Keyboard', imageUrl: '/instruments/piano.png' },
  { name: 'Accordion', emoji: '🪗', category: 'Keyboard', imageUrl: '/instruments/accordion.png' },
  { name: 'Pipe Organ', emoji: '🎹', category: 'Keyboard', imageUrl: '/instruments/pipe-organ.png' },
  { name: 'Harpsichord', emoji: '🎹', category: 'Keyboard', imageUrl: '/instruments/harpsichord.png' },
  { name: 'Melodica', emoji: '🎹', category: 'Keyboard', imageUrl: '/instruments/melodica.png' },
  { name: 'Celesta', emoji: '✨', category: 'Keyboard', imageUrl: '/instruments/celesta.png' },
  { name: 'Electric Piano', emoji: '🎹', category: 'Keyboard', imageUrl: '/instruments/electric-piano.png' },
  
  // Percussion
  { name: 'Drum Kit', emoji: '🥁', category: 'Percussion', imageUrl: '/instruments/drum-kit.png' },
  { name: 'Conga Drum', emoji: '🪘', category: 'Percussion', imageUrl: '/instruments/conga-drum.png' },
  { name: 'Maracas', emoji: '🪇', category: 'Percussion', imageUrl: '/instruments/maracas.png' },
  { name: 'Bongos', emoji: '🪘', category: 'Percussion', imageUrl: '/instruments/bongos.png' },
  { name: 'Tambourine', emoji: '🔔', category: 'Percussion', imageUrl: '/instruments/tambourine.png' },
  { name: 'Cymbals', emoji: '📀', category: 'Percussion', imageUrl: '/instruments/cymbals.png' },
  { name: 'Xylophone', emoji: '🎶', category: 'Percussion', imageUrl: '/instruments/xylophone.png' },
  { name: 'Gong', emoji: '🌕', category: 'Percussion', imageUrl: '/instruments/gong.png' },
  { name: 'Triangle', emoji: '🔺', category: 'Percussion', imageUrl: '/instruments/triangle.png' },
  { name: 'Steel Drums', emoji: '🏝️', category: 'Percussion', imageUrl: '/instruments/steel-drums.png' },
  { name: 'Cowbell', emoji: '🐮', category: 'Percussion', imageUrl: '/instruments/cowbell.png' },
  { name: 'Castanets', emoji: '💃', category: 'Percussion', imageUrl: '/instruments/castanets.png' },

  // Wind
  { name: 'Saxophone', emoji: '🎷', category: 'Wind', imageUrl: '/instruments/saxophone.png' },
  { name: 'Trumpet', emoji: '🎺', category: 'Wind', imageUrl: '/instruments/trumpet.png' },
  { name: 'French Horn', emoji: '📯', category: 'Wind', imageUrl: '/instruments/french-horn.png' },
  { name: 'Pan Flute', emoji: '🪈', category: 'Wind', imageUrl: '/instruments/pan-flute.png' },
  { name: 'Clarinet', emoji: '🍃', category: 'Wind', imageUrl: '/instruments/clarinet.png' },
  { name: 'Trombone', emoji: '↔️', category: 'Wind', imageUrl: '/instruments/trombone.png' },
  { name: 'Harmonica', emoji: '🎵', category: 'Wind', imageUrl: '/instruments/harmonica.png' },
  { name: 'Bagpipes', emoji: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', category: 'Wind', imageUrl: '/instruments/bagpipes.png' },
  { name: 'Tuba', emoji: '🎺', category: 'Wind', imageUrl: '/instruments/tuba.png' },
  { name: 'Flute', emoji: '🪈', category: 'Wind', imageUrl: '/instruments/flute.png' },
  { name: 'Oboe', emoji: '🍃', category: 'Wind', imageUrl: '/instruments/oboe.png' },
  { name: 'Didgeridoo', emoji: '🇦🇺', category: 'Wind', imageUrl: '/instruments/didgeridoo.png' },

  // Electronic
  { name: 'Electric Guitar', emoji: '🎸', category: 'Electronic', imageUrl: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=400&h=400&fit=crop&crop=center' },
  { name: 'Synthesizer', emoji: '🎹', category: 'Electronic', imageUrl: '/instruments/synthesizer.png' },
  { name: 'DJ Mixer', emoji: '🎚️', category: 'Electronic', imageUrl: '/instruments/dj-mixer.png' },
  { name: 'Drum Machine', emoji: '🥁', category: 'Electronic', imageUrl: '/instruments/drum-machine.png' },
  { name: 'Theremin', emoji: '📡', category: 'Electronic', imageUrl: '/instruments/theremin.png' },
  { name: 'Sampler', emoji: '🎛️', category: 'Electronic', imageUrl: '/instruments/sampler.png' },
  { name: 'Vocoder', emoji: '🤖', category: 'Electronic', imageUrl: '/instruments/vocoder.png' },
  { name: 'Keytar', emoji: '🤘', category: 'Electronic', imageUrl: '/instruments/keytar.png' },
  
  // Vocal
  { name: 'Microphone', emoji: '🎤', category: 'Vocal', imageUrl: '/instruments/microphone.png' },
  { name: 'Megaphone', emoji: '📣', category: 'Vocal', imageUrl: '/instruments/megaphone.png' },
  { name: 'Beatboxing', emoji: '🗣️', category: 'Vocal', imageUrl: '/instruments/beatboxing.png' },
  { name: 'Yodeling', emoji: '⛰️', category: 'Vocal' },
  { name: 'Opera Singing', emoji: '🎭', category: 'Vocal', imageUrl: '/instruments/opera-singing.png' },
  { name: 'Whistling', emoji: '😗', category: 'Vocal', imageUrl: '/instruments/whistling.png' },
];