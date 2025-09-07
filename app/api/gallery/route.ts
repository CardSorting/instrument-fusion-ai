import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import '@/lib/serverInit'; // Initialize server on first import

interface DatabaseGeneration {
  id: number;
  instrument1_name: string;
  instrument1_emoji: string;
  instrument1_category: string;
  generated_image: string;
  generated_video: string;
  created_at: string;
  audio_url: string;
  lyrics: string;
  mood: string;
  genre: string;
  tempo: string;
  tags: string;
  song_file_name: string;
}

export async function GET(request: NextRequest) {
  try {
    // Get completed generations (combinations that have both video and song)
    const completedGenerations = db.prepare(`
      SELECT 
        c.id,
        c.instrument1_name,
        c.instrument1_emoji,
        c.instrument1_category,
        c.generated_image,
        c.generated_video,
        c.created_at,
        s.audio_url,
        s.lyrics,
        s.mood,
        s.genre,
        s.tempo,
        s.tags,
        s.file_name as song_file_name
      FROM combinations c
      LEFT JOIN songs s ON c.id = s.combination_id
      WHERE c.generated_video IS NOT NULL 
        AND s.audio_url IS NOT NULL
      ORDER BY c.created_at DESC
      LIMIT 50
    `).all() as DatabaseGeneration[];

    // Transform the data to match the frontend expectations
    const formattedGenerations = completedGenerations.map(gen => ({
      id: gen.id,
      instrument: {
        name: gen.instrument1_name,
        emoji: gen.instrument1_emoji,
        category: gen.instrument1_category
      },
      result: {
        image: gen.generated_image,
        videoUrl: gen.generated_video
      },
      song: {
        audioUrl: gen.audio_url,
        lyrics: gen.lyrics,
        mood: gen.mood,
        genre: gen.genre,
        tempo: gen.tempo,
        tags: gen.tags ? JSON.parse(gen.tags) : [],
        fileName: gen.song_file_name
      },
      createdAt: gen.created_at
    }));

    return NextResponse.json({
      generations: formattedGenerations,
      total: formattedGenerations.length
    });

  } catch (error) {
    console.error('Error fetching gallery:', error);
    return NextResponse.json(
      { error: 'Failed to fetch gallery' },
      { status: 500 }
    );
  }
}