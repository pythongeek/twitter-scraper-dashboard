import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const SCRAPER_DIR = path.join(process.cwd(), '../twitter-scraper/output');

export async function GET() {
  try {
    const archivePath = path.join(SCRAPER_DIR, 'archive.json');
    if (!fs.existsSync(archivePath)) {
      return NextResponse.json([]);
    }
    const tweets = JSON.parse(fs.readFileSync(archivePath, 'utf8'));
    // Return last 200 tweets, newest first
    const latest = tweets.slice(-200).reverse();
    return NextResponse.json(latest);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}