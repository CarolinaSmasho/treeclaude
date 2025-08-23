#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
    baseUrl: 'https://claude.ai/api',
    delay: 500, // ms between requests
    maxRetries: 3,
    backoffMultiplier: 2,
    outputFile: './conversations_tree.json',
    progressFile: './scrape_progress.json'
};

// Load cookies from environment or config file
function loadCookies() {
    try {
        if (process.env.CLAUDE_COOKIES) {
            return process.env.CLAUDE_COOKIES;
        }
        
        const cookieFile = './.env';
        if (fs.existsSync(cookieFile)) {
            const content = fs.readFileSync(cookieFile, 'utf8');
            const match = content.match(/CLAUDE_COOKIES=(.+)/);
            if (match) {
                return match[1].replace(/^["']|["']$/g, ''); // Remove quotes
            }
        }
        
        console.error('\n❌ No cookies found!');
        console.log('\nTo get your cookies:');
        console.log('1. Go to claude.ai in your browser');
        console.log('2. Open DevTools (F12) → Application → Cookies');
        console.log('3. Copy ALL cookies as a single string');
        console.log('4. Create a .env file with: CLAUDE_COOKIES="your_cookies_here"');
        console.log('\nExample .env file:');
        console.log('CLAUDE_COOKIES="sessionKey=abc123; intercom-session=xyz; __cf_bm=def456"');
        process.exit(1);
    } catch (error) {
        console.error('Error loading cookies:', error.message);
        process.exit(1);
    }
}

// Rate limiting helper
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// HTTP client with rate limiting and retries
class ClaudeAPI {
    constructor(cookies) {
        this.cookies = cookies;
        this.headers = {
            'accept': '*/*',
            'accept-language': 'en-US,en;q=0.9',
            'anthropic-client-platform': 'web_claude_ai',
            'anthropic-client-version': '1.0.0',
            'content-type': 'application/json',
            'cookie': cookies,
            'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
        };
    }

    async request(url, options = {}) {
        const fullUrl = url.startsWith('http') ? url : `${CONFIG.baseUrl}${url}`;
        
        for (let attempt = 1; attempt <= CONFIG.maxRetries; attempt++) {
            try {
                console.log(`  → ${fullUrl}`);
                
                const response = await fetch(fullUrl, {
                    ...options,
                    headers: { ...this.headers, ...options.headers }
                });

                if (response.status === 401) {
                    console.error('\n❌ Authentication failed - cookies expired!');
                    console.log('Please update your cookies in the .env file');
                    process.exit(1);
                }

                if (response.status === 429) {
                    const retryAfter = response.headers.get('retry-after') || (CONFIG.backoffMultiplier ** attempt);
                    console.log(`  ⏳ Rate limited, waiting ${retryAfter}s...`);
                    await delay(retryAfter * 1000);
                    continue;
                }

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }

                const data = await response.json();
                await delay(CONFIG.delay); // Rate limiting
                return data;

            } catch (error) {
                console.log(`  ⚠️  Attempt ${attempt} failed: ${error.message}`);
                if (attempt === CONFIG.maxRetries) {
                    throw error;
                }
                await delay(CONFIG.delay * CONFIG.backoffMultiplier ** attempt);
            }
        }
    }
}

// Progress tracking
class ProgressTracker {
    constructor() {
        this.progress = this.loadProgress();
    }

    loadProgress() {
        try {
            if (fs.existsSync(CONFIG.progressFile)) {
                return JSON.parse(fs.readFileSync(CONFIG.progressFile, 'utf8'));
            }
        } catch (error) {
            console.log('Starting fresh (no previous progress found)');
        }
        return {
            organizationId: null,
            conversationIds: [],
            completedConversations: [],
            conversations: {}
        };
    }

    saveProgress() {
        try {
            fs.writeFileSync(CONFIG.progressFile, JSON.stringify(this.progress, null, 2));
        } catch (error) {
            console.error('Failed to save progress:', error.message);
        }
    }

    markConversationComplete(id, data) {
        this.progress.completedConversations.push(id);
        this.progress.conversations[id] = data;
        this.saveProgress();
    }
}

// Main scraper class
class ClaudeScraper {
    constructor() {
        this.cookies = loadCookies();
        this.api = new ClaudeAPI(this.cookies);
        this.tracker = new ProgressTracker();
    }

    async getOrganizationId() {
        if (this.tracker.progress.organizationId) {
            console.log(`📁 Using cached organization ID: ${this.tracker.progress.organizationId}`);
            return this.tracker.progress.organizationId;
        }

        console.log('🔍 Finding organization ID...');
        
        // Try to get org ID from the conversations endpoint
        const response = await this.api.request('/organizations');
        if (response.length > 0) {
            const orgId = response[0].uuid;
            this.tracker.progress.organizationId = orgId;
            this.tracker.saveProgress();
            console.log(`✅ Found organization ID: ${orgId}`);
            return orgId;
        }
        
        throw new Error('Could not find organization ID');
    }

    async getConversationList(orgId) {
        if (this.tracker.progress.conversationIds.length > 0) {
            console.log(`📋 Using cached conversation list (${this.tracker.progress.conversationIds.length} conversations)`);
            return this.tracker.progress.conversationIds;
        }

        console.log('📋 Fetching conversation list...');
        const conversations = [];
        let offset = 0;
        const limit = 100;

        while (true) {
            const response = await this.api.request(
                `/organizations/${orgId}/chat_conversations?limit=${limit}&offset=${offset}`
            );

            if (!response || response.length === 0) break;
            
            conversations.push(...response.map(conv => ({
                uuid: conv.uuid,
                name: conv.name,
                updated_at: conv.updated_at
            })));

            console.log(`  Found ${conversations.length} conversations so far...`);
            
            if (response.length < limit) break;
            offset += limit;
        }

        this.tracker.progress.conversationIds = conversations;
        this.tracker.saveProgress();
        
        console.log(`✅ Found ${conversations.length} total conversations`);
        return conversations;
    }

    async fetchConversationTree(orgId, convId) {
        console.log(`🌳 Fetching tree for conversation: ${convId}`);
        
        const response = await this.api.request(
            `/organizations/${orgId}/chat_conversations/${convId}?tree=true&rendering_mode=messages&render_all_tools=true`
        );

        if (!response || !response.chat_messages) {
            throw new Error('Invalid conversation response');
        }

        return {
            uuid: response.uuid,
            name: response.name,
            created_at: response.created_at,
            updated_at: response.updated_at,
            chat_messages: response.chat_messages
        };
    }

    async scrapeAll() {
        console.log('🚀 Starting Claude conversation scraper...\n');

        try {
            const orgId = await this.getOrganizationId();
            const conversations = await this.getConversationList(orgId);

            console.log(`\n📥 Scraping ${conversations.length} conversations...`);
            console.log(`⏭️  Skipping ${this.tracker.progress.completedConversations.length} already completed\n`);

            const remaining = conversations.filter(
                conv => !this.tracker.progress.completedConversations.includes(conv.uuid)
            );

            for (let i = 0; i < remaining.length; i++) {
                const conv = remaining[i];
                const progress = `[${this.tracker.progress.completedConversations.length + i + 1}/${conversations.length}]`;
                
                console.log(`${progress} ${conv.name || 'Untitled'}`);
                
                try {
                    const tree = await this.fetchConversationTree(orgId, conv.uuid);
                    this.tracker.markConversationComplete(conv.uuid, tree);
                    console.log(`  ✅ Saved ${tree.chat_messages.length} messages\n`);
                } catch (error) {
                    console.log(`  ❌ Failed: ${error.message}\n`);
                }
            }

            // Save final output
            const allConversations = Object.values(this.tracker.progress.conversations);
            fs.writeFileSync(CONFIG.outputFile, JSON.stringify(allConversations, null, 2));
            
            console.log(`🎉 Scraping complete!`);
            console.log(`📁 Saved ${allConversations.length} conversations to ${CONFIG.outputFile}`);
            console.log(`🌳 Total messages with tree structure: ${allConversations.reduce((sum, conv) => sum + conv.chat_messages.length, 0)}`);

            // Clean up progress file
            if (fs.existsSync(CONFIG.progressFile)) {
                fs.unlinkSync(CONFIG.progressFile);
            }

        } catch (error) {
            console.error('\n💥 Scraping failed:', error.message);
            console.log('\n🔄 Progress saved. Run the script again to resume.');
            process.exit(1);
        }
    }
}

// Run if called directly
if (require.main === module) {
    const scraper = new ClaudeScraper();
    scraper.scrapeAll().catch(console.error);
}

module.exports = ClaudeScraper;