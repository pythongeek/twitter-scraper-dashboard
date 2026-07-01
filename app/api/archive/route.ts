import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import type { Tweet } from '../../../types';

const SCRAPER_DIR = path.join(process.cwd(), '../twitter-scraper/output');
const ARCHIVE_FILES = ['archive.json', 'tweetclaw-export.json', 'tweets.json'];

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function asNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value.replace(/,/g, ''));
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function asBoolean(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value !== 'string') return undefined;

  const normalized = value.toLowerCase();
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;
  return undefined;
}

function firstString(record: RawRecord, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = asString(record[key]);
    if (value) return value;
  }
  return undefined;
}

function nestedString(record: RawRecord, key: string, nestedKeys: string[]): string | undefined {
  const value = record[key];
  if (!isRecord(value)) return undefined;
  return firstString(value, nestedKeys);
}

function nestedNumber(record: RawRecord, key: string, nestedKeys: string[]): number {
  const value = record[key];
  if (!isRecord(value)) return 0;
  for (const nestedKey of nestedKeys) {
    const parsed = asNumber(value[nestedKey]);
    if (parsed !== 0) return parsed;
  }
  return 0;
}

function unwrapRecords(value: unknown): RawRecord[] {
  if (Array.isArray(value)) return value.filter(isRecord);
  if (!isRecord(value)) return [];

  for (const key of ['tweets', 'data', 'results', 'items', 'posts']) {
    const nested = value[key];
    if (Array.isArray(nested)) return nested.filter(isRecord);
  }

  return [];
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function sentimentLabel(value: unknown): Tweet['sentiment']['label'] {
  const label = typeof value === 'string' ? value.toLowerCase() : '';
  if (label === 'positive' || label === 'negative') return label;
  return 'neutral';
}

function normalizeTweet(record: RawRecord): Tweet | null {
  const text = firstString(record, ['text', 'tweetText', 'fullText', 'full_text', 'content', 'body']);
  if (!text) return null;

  const sentiment: RawRecord = isRecord(record.sentiment) ? record.sentiment : {};
  const author =
    firstString(record, ['author', 'username', 'userName', 'screenName']) ??
    nestedString(record, 'user', ['username', 'screenName', 'name']) ??
    nestedString(record, 'author', ['username', 'screenName', 'name']) ??
    'unknown';
  const time =
    firstString(record, ['time', 'createdAt', 'created_at', 'timestamp', 'date']) ??
    new Date().toISOString();
  const likes =
    asNumber(record.likes) ||
    asNumber(record.likeCount) ||
    asNumber(record.favoriteCount) ||
    nestedNumber(record, 'metrics', ['likes', 'likeCount', 'favorite_count']);
  const retweets =
    asNumber(record.retweets) ||
    asNumber(record.retweetCount) ||
    asNumber(record.reposts) ||
    nestedNumber(record, 'metrics', ['retweets', 'retweetCount', 'retweet_count']);
  const id = firstString(record, ['id', 'tweetId', 'tweet_id']);
  const url =
    firstString(record, ['url', 'tweetUrl', 'tweet_url', 'link']) ??
    (id && author !== 'unknown' ? `https://x.com/${author.replace(/^@/, '')}/status/${id}` : '');
  const sources = stringArray(record.sources);

  return {
    author: author.replace(/^@/, ''),
    text,
    time,
    likes,
    retweets,
    url,
    sources: sources.length ? sources : ['TweetClaw'],
    sentiment: {
      score: asNumber(sentiment.score ?? record.sentimentScore),
      comparative: asNumber(sentiment.comparative),
      label: sentimentLabel(sentiment.label ?? record.sentiment),
      positiveWords: stringArray(sentiment.positiveWords),
      negativeWords: stringArray(sentiment.negativeWords),
    },
    escalate: asBoolean(record.escalate) ?? false,
    escalationReason: asString(record.escalationReason),
    matchedKeywords: stringArray(record.matchedKeywords),
    collectedAt: firstString(record, ['collectedAt', 'collected_at']) ?? time,
  };
}

function readArchive(): Tweet[] {
  const archivePath = ARCHIVE_FILES
    .map((fileName) => path.join(SCRAPER_DIR, fileName))
    .find((filePath) => fs.existsSync(filePath));

  if (!archivePath) return [];

  const records = unwrapRecords(JSON.parse(fs.readFileSync(archivePath, 'utf8')));
  return records
    .map(normalizeTweet)
    .filter((tweet): tweet is Tweet => tweet !== null);
}

export async function GET() {
  try {
    const tweets = readArchive();
    // Return last 200 tweets, newest first
    const latest = tweets.slice(-200).reverse();
    return NextResponse.json(latest);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to read tweet archive';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
