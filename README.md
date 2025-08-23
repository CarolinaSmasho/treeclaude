# Claude Chat Tree Visualizer

A tool to scrape your Claude conversations with full tree structure and visualize them with powerful search capabilities.

## Quick Start

### 1. Get Your Cookies

1. Go to [claude.ai](https://claude.ai) in your browser
2. Open DevTools (F12) → Application → Cookies
3. Copy ALL cookies as a single string (they look like: `sessionKey=abc123; intercom-session=xyz; __cf_bm=def456`)

### 2. Setup

```bash
# Create your cookie file
cp .env.example .env

# Edit .env and add your cookies:
# CLAUDE_COOKIES="sessionKey=abc123; intercom-session=xyz; __cf_bm=def456; ..."
```

### 3. Scrape Your Conversations

```bash
# This will fetch ALL your conversations with proper tree structure
node scraper.js
```

The scraper will:
- Fetch all your conversations with full parent-child relationships
- Save progress as it goes (you can stop/resume anytime)
- Be polite to Claude's servers (500ms between requests)
- Output to `conversations_tree.json`

### 4. Visualize & Search

Open `index.html` in your browser and load the `conversations_tree.json` file.

## Features

- **Real Tree Structure**: Unlike Claude's export, this preserves all branching conversations
- **Powerful Search**: Find any topic across all conversations and branches
- **Search Navigation**: Press `/` to focus search, `n/N` to cycle through results
- **Visual Highlighting**: Matching nodes glow, non-matches dim
- **Conversation Context**: See which conversation each search result is from
- **Resume Support**: Scraper saves progress, won't re-fetch completed conversations

## How It Works

The scraper hits Claude's internal API (the same one their web interface uses) to get conversations with the `tree=true` parameter, which includes proper parent-child message relationships that their export feature strips out.

## Rate Limiting

The scraper is conservative:
- 500ms delay between requests (2 req/sec max)
- Exponential backoff on rate limits
- Respects 429 responses
- Your cookies will eventually expire - just update them in `.env`

## Files

- `scraper.js` - The actual scraper that fetches your data
- `index.html` - The visualization tool
- `.env` - Your cookies (create from `.env.example`)
- `conversations_tree.json` - Output file with proper tree structure

Now you can actually find where you started talking about Lorentz transformations.