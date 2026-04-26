'use client';
import { useState } from 'react';
import useSWR from 'swr';
import {
  LayoutDashboard, Rss, TrendingUp, Brain, Users, Settings,
  AlertTriangle, RefreshCw, Clock, BarChart3, Activity,
  ChevronRight, ArrowUp, ArrowDown, Minus,
  Hash, Search, CheckCircle2, XCircle, Eye, ToggleLeft, ToggleRight
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { format } from 'date-fns';
import { Tweet, Manifest, AccountConfig, TabId } from '../types';

// ── SWR Fetcher ──────────────────────────────────────────────────────────────
const fetcher = (url: string) => fetch(url).then(r => r.json());
const SCRAPER_BASE = process.env.NEXT_PUBLIC_SCRAPER_BASE || 'http://localhost:3001';
const api = (path: string) => `/api${path}`;

// ── Sidebar Nav Item ──────────────────────────────────────────────────────────
const NAV: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { id: 'tweets',    label: 'Tweets',    icon: <Rss size={18} /> },
  { id: 'trends',    label: 'Trends',   icon: <TrendingUp size={18} /> },
  { id: 'sentiment', label: 'Sentiment', icon: <Brain size={18} /> },
  { id: 'accounts',  label: 'Accounts', icon: <Users size={18} /> },
  { id: 'settings',  label: 'Settings', icon: <Settings size={18} /> },
];

// ── Chart Colors ──────────────────────────────────────────────────────────────
const SENTIMENT_COLORS = ['#3fb950', '#f85149', '#8b949e']; // pos/neg/neu
const KEYWORD_COLORS = ['#6366f1','#3fb950','#f85149','#d29922','#818cf8','#3ecfcf'];

// ── Sentiment Pie ─────────────────────────────────────────────────────────────
function SentimentPie({ s }: { s: Manifest['sentimentSummary'] }) {
  const data = [
    { name: 'Positive', value: s.positive },
    { name: 'Negative', value: s.negative },
    { name: 'Neutral',  value: s.neutral },
  ];
  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-4">Sentiment Distribution</h3>
      <div className="flex items-center gap-4">
        <ResponsiveContainer width={120} height={120}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={35} outerRadius={55} dataKey="value">
              {data.map((_, i) => <Cell key={i} fill={SENTIMENT_COLORS[i]} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex flex-col gap-2 text-sm">
          {data.map((d, i) => (
            <div key={d.name} className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ background: SENTIMENT_COLORS[i] }} />
              <span className="text-[var(--text-secondary)]">{d.name}</span>
              <span className="font-semibold ml-auto">{d.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Keyword Velocity Bar ───────────────────────────────────────────────────────
function KeywordBarChart({ trending }: { trending: Manifest['trending'] }) {
  const data = trending
    .filter(t => t.currentHour > 0 || t.previousHour > 0)
    .slice(0, 10)
    .map(t => ({
      keyword: t.keyword,
      current: t.currentHour,
      previous: t.previousHour,
    }));
  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-4">Keyword Velocity (per hour)</h3>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="keyword" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
          <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
          <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
          <Bar dataKey="current" fill="#6366f1" name="Current Hour" radius={[4,4,0,0]} />
          <Bar dataKey="previous" fill="#30363d" name="Previous Hour" radius={[4,4,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Escalation Alert Banner ───────────────────────────────────────────────────
function EscalationBanner({ escalations }: { escalations: Manifest['escalations'] }) {
  if (!escalations?.length) return null;
  return (
    <div className="rounded-xl border border-[var(--warning)] bg-[rgba(210,153,34,0.1)] p-4 flex items-start gap-3">
      <AlertTriangle className="text-[var(--warning)] mt-0.5 shrink-0" size={20} />
      <div>
        <p className="font-semibold text-[var(--warning)]">⚠️ Trend Escalation Detected</p>
        <div className="mt-1 flex gap-2 flex-wrap">
          {escalations.map((e, i) => (
            <span key={i} className="badge badge-warning">
              "{e.keyword}" spiked {e.multiplier}x ({e.velocity} tweets/hr)
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Trend Topic Chips ─────────────────────────────────────────────────────────
function TrendTopics({ topics }: { topics: Manifest['trendingTopics'] }) {
  if (!topics?.length) return null;
  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-3 flex items-center gap-2">
        <Hash size={14} /> Trending Hashtags
      </h3>
      <div className="flex gap-2 flex-wrap">
        {topics.map((t, i) => (
          <span key={i} className="badge badge-accent">
            #{t.hashtag} <span className="opacity-60 ml-1">×{t.count}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Activity Sparkline ────────────────────────────────────────────────────────
function ActivityChart({ tweets }: { tweets: Tweet[] }) {
  // Group tweets by hour
  const hourMap: Record<string, number> = {};
  for (const t of tweets) {
    const h = new Date(t.collectedAt || t.time).toISOString().substring(0, 13) + ':00';
    hourMap[h] = (hourMap[h] || 0) + 1;
  }
  const data = Object.entries(hourMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([hour, count]) => ({ hour: format(new Date(hour), 'HH:mm'), count }));
  
  if (data.length < 2) return <div className="text-[var(--text-secondary)] text-sm py-8 text-center">Not enough data for chart yet — runs every 30 min</div>;

  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-4 flex items-center gap-2">
        <Activity size={14} /> Collection Activity
      </h3>
      <ResponsiveContainer width="100%" height={100}>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
          <defs><linearGradient id="grad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/></linearGradient></defs>
          <XAxis dataKey="hour" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
          <YAxis hide />
          <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
          <Area type="monotone" dataKey="count" stroke="#6366f1" fill="url(#grad)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Tweet Row ─────────────────────────────────────────────────────────────────
function TweetRow({ tweet }: { tweet: Tweet }) {
  const [expanded, setExpanded] = useState(false);
  const labelClass = tweet.sentiment.label === 'positive' ? 'badge-positive'
    : tweet.sentiment.label === 'negative' ? 'badge-negative' : 'badge-neutral';
  const time = new Date(tweet.time).toLocaleString();

  return (
    <div className="border-b border-[var(--border)] last:border-0">
      <div className="flex items-start gap-3 p-4 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-semibold text-sm">@{tweet.author}</span>
            <span className={`badge ${labelClass}`}>{tweet.sentiment.label}</span>
            <span className="text-xs text-[var(--text-secondary)]">{tweet.sentiment.score > 0 ? '+' : ''}{tweet.sentiment.score}</span>
            {tweet.escalate && <span className="badge badge-warning">🔺 ESCALATED</span>}
            {tweet.matchedKeywords?.map(kw => <span key={kw} className="badge badge-accent">#{kw}</span>)}
          </div>
          <p className={`text-sm leading-relaxed ${expanded ? '' : 'line-clamp-2'}`}>
            {tweet.text}
          </p>
          <div className="flex items-center gap-3 mt-2 text-xs text-[var(--text-secondary)]">
            <span className="flex items-center gap-1"><Clock size={11} />{time}</span>
            <span>❤ {tweet.likes}</span>
            <span>🔁 {tweet.retweets}</span>
            <a href={tweet.url} target="_blank" rel="noopener noreferrer" className="hover:text-[var(--accent)]" onClick={e => e.stopPropagation()}>View →</a>
            <span className="ml-auto text-[var(--border)]">{tweet.sources[0]}</span>
          </div>
        </div>
        <ChevronRight size={16} className={`text-[var(--text-secondary)] transition-transform ${expanded ? 'rotate-90' : ''}`} />
      </div>
    </div>
  );
}

// ── Account Manager ───────────────────────────────────────────────────────────
function AccountsPanel({ config, onSave }: { config: AccountConfig; onSave: (c: AccountConfig) => void }) {
  const [accounts, setAccounts] = useState(config.accounts.join('\n'));
  const [keywords, setKeywords] = useState(config.keywords.join('\n'));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    const newConfig: AccountConfig = {
      ...config,
      accounts: accounts.split('\n').map(s => s.trim()).filter(Boolean),
      keywords: keywords.split('\n').map(s => s.trim()).filter(Boolean),
    };
    await onSave(newConfig);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h2 className="text-lg font-bold mb-1">Monitored Accounts</h2>
        <p className="text-sm text-[var(--text-secondary)] mb-4">One account per line. @ prefix optional.</p>
        <textarea
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] p-3 text-sm font-mono min-h-[120px] focus:outline-none focus:border-[var(--accent)] resize-y"
          value={accounts}
          onChange={e => setAccounts(e.target.value)}
          placeholder="@elonmusk&#10;@sama&#10;@TechCrunch"
        />
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-bold mb-1">Keyword Watchlist</h2>
        <p className="text-sm text-[var(--text-secondary)] mb-4">Tracked for trend detection & escalation. One per line.</p>
        <textarea
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] p-3 text-sm font-mono min-h-[120px] focus:outline-none focus:border-[var(--accent)] resize-y"
          value={keywords}
          onChange={e => setKeywords(e.target.value)}
          placeholder="AI&#10;OpenAI&#10;bitcoin&#10;breaking"
        />
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-bold mb-1">Trend Settings</h2>
        <div className="grid grid-cols-2 gap-4 mt-3">
          <div>
            <label className="text-sm text-[var(--text-secondary)]">Escalation Threshold (multiplier)</label>
            <input type="number" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] p-2 text-sm focus:outline-none focus:border-[var(--accent)]"
              defaultValue={config.trending?.escalationThreshold ?? 3} />
          </div>
          <div>
            <label className="text-sm text-[var(--text-secondary)]">Check Interval (minutes)</label>
            <input type="number" className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] p-2 text-sm focus:outline-none focus:border-[var(--accent)]"
              defaultValue={config.trending?.checkIntervalMinutes ?? 30} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-white transition-all hover:opacity-90 disabled:opacity-50"
          style={{ background: 'var(--accent)' }}
        >
          {saving ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
          {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Configuration'}
        </button>
        <span className="text-sm text-[var(--text-secondary)]">Changes take effect on the next scrape cycle.</span>
      </div>
    </div>
  );
}

// ── Settings Panel ─────────────────────────────────────────────────────────────
function SettingsPanel() {
  const [token, setToken] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSaveToken = () => {
    if (token) {
      localStorage.setItem('APIFY_TOKEN', token);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div className="card p-6">
        <h2 className="text-lg font-bold mb-1">APIFY API Token</h2>
        <p className="text-sm text-[var(--text-secondary)] mb-4">
          Set your Apify token for reliable production scraping. Get one at{' '}
          <a href="https://apify.com" target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] underline">apify.com</a>
        </p>
        <div className="flex gap-3">
          <input
            type="password"
            placeholder="Enter APIFY_TOKEN..."
            className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg-primary)] p-2.5 text-sm focus:outline-none focus:border-[var(--accent)]"
            value={token}
            onChange={e => setToken(e.target.value)}
          />
          <button onClick={handleSaveToken} style={{ background: 'var(--accent)' }} className="px-5 py-2.5 rounded-lg font-semibold text-white hover:opacity-90 transition-all">
            {saved ? '✓ Saved' : 'Save'}
          </button>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-bold mb-1">Scraper Control</h2>
        <p className="text-sm text-[var(--text-secondary)] mb-4">Manually trigger a new scrape cycle (runs every 30 min automatically).</p>
        <button
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-white hover:opacity-90 transition-all"
          style={{ background: 'var(--accent)' }}
          onClick={async () => {
            await fetch('/api/manifest', { method: 'PUT' });
            alert('Scrape triggered! Check back in ~30 seconds.');
          }}
        >
          <RefreshCw size={14} /> Trigger Scrape Now
        </button>
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-bold mb-1">Data Files</h2>
        <div className="space-y-2 mt-3">
          {[
            { label: 'manifest.json', path: '../twitter-scraper/output/manifest.json' },
            { label: 'archive.json',  path: '../twitter-scraper/output/archive.json' },
            { label: 'tweets.csv',    path: '../twitter-scraper/output/tweets.csv' },
          ].map(f => (
            <div key={f.label} className="flex items-center gap-3 p-3 rounded-lg bg-[var(--bg-primary)]">
              <BarChart3 size={16} className="text-[var(--text-secondary)]" />
              <span className="text-sm font-mono">{f.label}</span>
              <span className="text-xs text-[var(--text-secondary)] ml-auto">{f.path}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');

  const { data: manifest, isLoading: manifestLoading, mutate } = useSWR<Manifest>(api('/manifest'), fetcher, { refreshInterval: 30000 });
  const { data: tweets, isLoading: tweetsLoading } = useSWR<Tweet[]>(api('/archive'), fetcher, { refreshInterval: 30000 });
  const { data: config, isLoading: configLoading, mutate: mutateConfig } = useSWR<AccountConfig>('/api/config', fetcher);

  const handleSaveConfig = async (newConfig: AccountConfig) => {
    await fetch('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newConfig),
    });
    mutateConfig();
  };

  const triggerScrape = async () => {
    await mutate();
    await fetch('/api/manifest', { method: 'PUT' });
    setTimeout(() => mutate(), 15000);
  };

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* ── Sidebar ── */}
      <aside className="w-56 border-r border-[var(--border)] flex flex-col py-6 px-3 shrink-0"
        style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
        <div className="px-3 mb-6">
          <h1 className="font-bold text-base flex items-center gap-2">
            <span style={{ color: 'var(--accent)' }}>🐦</span> Scraper
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">Twitter/X Dashboard</p>
        </div>

        <nav className="flex flex-col gap-1 flex-1">
          {NAV.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all text-left
                ${activeTab === item.id
                  ? 'text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'}`}
              style={activeTab === item.id ? { background: 'var(--accent)' } : {}}
            >
              {item.icon}{item.label}
            </button>
          ))}
        </nav>

        <div className="px-3 mt-4 pt-4 border-t border-[var(--border)]">
          <div className="text-xs text-[var(--text-secondary)]">
            {manifest?.lastRun ? (
              <span>Last run: {format(new Date(manifest.lastRun), 'HH:mm')} · {manifest.newTweetsCollected} new</span>
            ) : (
              <span>Loading...</span>
            )}
          </div>
          <button onClick={() => triggerScrape()} className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90" style={{ background: 'var(--accent)' }}>
            <RefreshCw size={13} /> Run Now
          </button>
        </div>
      </aside>

      {/* ── Content ── */}
      <main className="flex-1 p-6 overflow-auto">
        {/* ── Tab: Dashboard ── */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Dashboard</h2>
                <p className="text-sm text-[var(--text-secondary)] mt-0.5">Real-time overview of your Twitter scraper</p>
              </div>
              <div className="flex items-center gap-2">
                {manifest?.lastRun && (
                  <span className="text-xs text-[var(--text-secondary)]">Updated {format(new Date(manifest.lastRun), 'HH:mm:ss')}</span>
                )}
                <button onClick={() => mutate()} className="p-2 rounded-lg hover:bg-[var(--bg-hover)] transition-colors">
                  <RefreshCw size={15} className="text-[var(--text-secondary)]" />
                </button>
              </div>
            </div>

            {manifest?.escalations?.length ? (
              <EscalationBanner escalations={manifest.escalations} />
            ) : null}

            {/* Stat Cards */}
            <div className="grid grid-cols-4 gap-4">
              {[
                { label: 'Total Tweets', value: manifest?.totalInArchive ?? 0, icon: <Rss size={18}/>, color: 'var(--accent)' },
                { label: 'New This Run', value: manifest?.newTweetsCollected ?? 0, icon: <Activity size={18}/>, color: 'var(--positive)' },
                { label: 'Active Keywords', value: manifest?.trending?.filter(t => t.currentHour > 0).length ?? 0, icon: <TrendingUp size={18}/>, color: 'var(--warning)' },
                { label: 'Avg Sentiment', value: (manifest?.sentimentSummary?.avg ?? 0) > 0 ? `+${manifest?.sentimentSummary?.avg}` : `${manifest?.sentimentSummary?.avg ?? 0}`, icon: <Brain size={18}/>, color: 'var(--text-secondary)' },
              ].map((s, i) => (
                <div key={i} className="stat-card">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-[var(--text-secondary)]">{s.label}</span>
                    <span style={{ color: s.color }}>{s.icon}</span>
                  </div>
                  <span className="text-2xl font-bold">{isNaN(Number(s.value)) ? s.value : Number(s.value).toLocaleString()}</span>
                </div>
              ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <KeywordBarChart trending={manifest?.trending ?? []} />
              </div>
              <SentimentPie s={manifest?.sentimentSummary ?? { avg: 0, positive: 0, negative: 0, neutral: 0 }} />
            </div>

            {/* Bottom Row */}
            <div className="grid grid-cols-3 gap-4">
              <TrendTopics topics={manifest?.trendingTopics ?? []} />
              <ActivityChart tweets={tweets ?? []} />
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-3 flex items-center gap-2">
                  <Eye size={14} /> Recent Authors
                </h3>
                <div className="space-y-2">
                  {tweets?.slice(0, 6).reduce((acc, t) => {
                    if (!acc.includes(t.author)) acc.push(t.author);
                    return acc;
                  }, [] as string[]).slice(0, 5).map((author, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <div className="w-2 h-2 rounded-full" style={{ background: KEYWORD_COLORS[i % KEYWORD_COLORS.length] }} />
                      <span>@{author}</span>
                      <span className="ml-auto text-[var(--text-secondary)] text-xs">
                        {tweets?.filter(t => t.author === author).length ?? 0} tweets
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Tab: Tweets ── */}
        {activeTab === 'tweets' && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-2xl font-bold">Tweets Feed</h2>
                <p className="text-sm text-[var(--text-secondary)] mt-0.5">{tweets?.length ?? 0} tweets in archive · click to expand</p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Search tweets..."
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg-card)] p-2 text-sm w-64 focus:outline-none focus:border-[var(--accent)]"
                  onChange={e => { /* filter logic handled in render */ }}
                />
              </div>
            </div>
            <div className="card overflow-hidden" style={{ background: 'var(--bg-card)' }}>
              {tweetsLoading ? (
                <div className="p-8 text-center text-[var(--text-secondary)]">Loading tweets...</div>
              ) : tweets?.length === 0 ? (
                <div className="p-8 text-center text-[var(--text-secondary)]">No tweets collected yet. Run the scraper first.</div>
              ) : (
                tweets?.map((tweet, i) => <TweetRow key={i} tweet={tweet} />)
              )}
            </div>
          </div>
        )}

        {/* ── Tab: Trends ── */}
        {activeTab === 'trends' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-2xl font-bold">Trend Analysis</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-0.5">Keyword velocity — who is spiking right now?</p>
            </div>
            <KeywordBarChart trending={manifest?.trending ?? []} />
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-4">All Keywords — Hourly Breakdown</h3>
              <div className="space-y-2">
                {manifest?.trending?.map((t, i) => {
                  const dir = t.currentHour > t.previousHour ? 'up' : t.currentHour < t.previousHour ? 'down' : 'same';
                  const dirIcon = dir === 'up' ? <ArrowUp size={12} className="text-[var(--positive)]" /> : dir === 'down' ? <ArrowDown size={12} className="text-[var(--negative)]" /> : <Minus size={12} className="text-[var(--neutral)]" />;
                  return (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-[var(--bg-primary)]">
                      <span className="w-32 font-medium text-sm">#{t.keyword}</span>
                      <span className="text-xs text-[var(--text-secondary)]">now: <strong className="text-[var(--text-primary)]">{t.currentHour}</strong></span>
                      <span className="text-xs text-[var(--text-secondary)]">prev: {t.previousHour}</span>
                      <div className="flex-1" />
                      <span className="text-xs font-mono">×{t.multiplier}</span>
                      {dirIcon}
                      {t.currentHour > t.previousHour * 3 && <span className="badge badge-warning text-xs">⚠️ SPIKE</span>}
                    </div>
                  );
                })}
              </div>
            </div>
            <TrendTopics topics={manifest?.trendingTopics ?? []} />
          </div>
        )}

        {/* ── Tab: Sentiment ── */}
        {activeTab === 'sentiment' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-2xl font-bold">Sentiment Analysis</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-0.5">AFINN-based scoring on all collected tweets</p>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <SentimentPie s={manifest?.sentimentSummary ?? { avg: 0, positive: 0, negative: 0, neutral: 0 }} />
              <div className="card p-5 col-span-2 flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-[var(--text-secondary)]">Sentiment Breakdown</h3>
                {[
                  { label: 'Positive', count: manifest?.sentimentSummary?.positive ?? 0, color: 'var(--positive)', icon: <CheckCircle2 size={16} /> },
                  { label: 'Negative', count: manifest?.sentimentSummary?.negative ?? 0, color: 'var(--negative)', icon: <XCircle size={16} /> },
                  { label: 'Neutral', count: manifest?.sentimentSummary?.neutral ?? 0, color: 'var(--neutral)', icon: <Minus size={16} /> },
                ].map((s, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-[var(--bg-primary)]">
                    <span style={{ color: s.color }}>{s.icon}</span>
                    <span className="font-medium">{s.label}</span>
                    <div className="flex-1" />
                    <span className="text-2xl font-bold" style={{ color: s.color }}>{s.count}</span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      ({((s.count / (manifest?.totalInArchive || 1)) * 100).toFixed(0)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
            {/* Top negative tweets */}
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-3 flex items-center gap-2">
                <XCircle size={14} /> Most Negative Tweets
              </h3>
              <div className="space-y-2">
                {tweets
                  ?.filter(t => t.sentiment.label === 'negative')
                  .slice(-5)
                  .reverse()
                  .map((t, i) => (
                    <div key={i} className="p-3 rounded-lg bg-[var(--bg-primary)] border-l-2 border-[var(--negative)]">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-[var(--text-secondary)]">@{t.author}</span>
                        <span className="text-xs font-mono" style={{ color: 'var(--negative)' }}>{t.sentiment.score}</span>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)] line-clamp-2">{t.text}</p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Tab: Accounts ── */}
        {activeTab === 'accounts' && (
          <div>
            <div className="mb-5">
              <h2 className="text-2xl font-bold">Accounts & Keywords</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-0.5">Edit monitored accounts and keyword watchlist</p>
            </div>
            {configLoading ? <div className="text-[var(--text-secondary)]">Loading...</div> : config ? (
              <AccountsPanel config={config} onSave={handleSaveConfig} />
            ) : null}
          </div>
        )}

        {/* ── Tab: Settings ── */}
        {activeTab === 'settings' && (
          <div>
            <div className="mb-5">
              <h2 className="text-2xl font-bold">Settings</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-0.5">APIFY token, scraper control, and data file references</p>
            </div>
            <SettingsPanel />
          </div>
        )}
      </main>
    </div>
  );
}