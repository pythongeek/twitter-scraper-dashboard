import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const SCRAPER_DIR = path.join(process.cwd(), '../twitter-scraper/output');

export async function GET() {
  try {
    const manifestPath = path.join(SCRAPER_DIR, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      return NextResponse.json({ lastRun: null, newTweetsCollected: 0, totalInArchive: 0, trending: [], escalations: [], trendingTopics: [], sentimentSummary: { avg: 0, positive: 0, negative: 0, neutral: 0 } });
    }
    const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT() {
  try {
    const { APIFY_TOKEN, SCRAPER_DIR: dir } = await import('fs');
    // Trigger a re-run by touching a flag file — the cron agent picks it up
    const flagPath = path.join(process.cwd(), '../../twitter-scraper/trigger.flag');
    fs.writeFileSync(flagPath, Date.now().toString());
    return NextResponse.json({ triggered: true, at: new Date().toISOString() });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}