import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/database';
import { combineInstruments } from '@/lib/services/geminiService';
import type { Instrument, SavedCombination } from '@/lib/types';

// GET - Retrieve saved combinations
export async function GET() {
  try {
    const stmt = db.prepare(`
      SELECT * FROM combinations 
      ORDER BY created_at DESC 
      LIMIT 50
    `);
    const combinations = stmt.all() as SavedCombination[];
    
    return NextResponse.json({ combinations });
  } catch (error) {
    console.error('Error fetching combinations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch combinations' },
      { status: 500 }
    );
  }
}

// POST - Create new combination
export async function POST(request: NextRequest) {
  try {
    const { instrument1, instrument2, userPhoto } = await request.json() as {
      instrument1: Instrument;
      instrument2: Instrument;
      userPhoto?: string;
    };

    if (!instrument1 || !instrument2) {
      return NextResponse.json(
        { error: 'Both instruments are required' },
        { status: 400 }
      );
    }

    // Generate the AI combination
    const result = await combineInstruments(instrument1, instrument2, userPhoto);

    // Save to database
    const stmt = db.prepare(`
      INSERT INTO combinations (
        instrument1_name, instrument1_emoji, instrument1_category,
        instrument2_name, instrument2_emoji, instrument2_category,
        generated_text, generated_image
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      instrument1.name, instrument1.emoji, instrument1.category,
      instrument2.name, instrument2.emoji, instrument2.category,
      result.text, result.image
    );

    // Update usage stats
    updateUsageStats(instrument1.name);
    updateUsageStats(instrument2.name);

    // Return the result with the database ID
    return NextResponse.json({
      id: info.lastInsertRowid,
      ...result,
      instrument1,
      instrument2
    });

  } catch (error) {
    console.error('Error creating combination:', error);
    return NextResponse.json(
      { error: 'Failed to create combination' },
      { status: 500 }
    );
  }
}

function updateUsageStats(instrumentName: string) {
  const updateStmt = db.prepare(`
    INSERT INTO usage_stats (instrument_name, usage_count, last_used_at)
    VALUES (?, 1, CURRENT_TIMESTAMP)
    ON CONFLICT(instrument_name) DO UPDATE SET
      usage_count = usage_count + 1,
      last_used_at = CURRENT_TIMESTAMP
  `);
  updateStmt.run(instrumentName);
}