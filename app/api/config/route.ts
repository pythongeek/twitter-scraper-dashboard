import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const CONFIG_PATH = path.join(process.cwd(), '../../twitter-scraper/config/accounts.json');

export async function GET() {
  try {
    if (!fs.existsSync(CONFIG_PATH)) {
      return NextResponse.json({ error: 'Config not found' }, { status: 404 });
    }
    const data = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    // Validate required fields
    if (!body.accounts || !Array.isArray(body.accounts)) {
      return NextResponse.json({ error: 'accounts array required' }, { status: 400 });
    }
    if (!body.keywords || !Array.isArray(body.keywords)) {
      return NextResponse.json({ error: 'keywords array required' }, { status: 400 });
    }
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(body, null, 2));
    return NextResponse.json({ saved: true, at: new Date().toISOString() });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}