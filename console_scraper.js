// Claude Conversation Tree Scraper - Browser Console Version
// Run this in the DevTools console at claude.ai

(async function() {
    console.log('🚀 Starting Claude conversation scraper...');
    
    // Configuration
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
    const DELAY_MS = 500; // Be polite to the servers
    
    // Helper to download JSON
    function downloadJSON(data, filename) {
        const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    
    // Get organization ID from current page or API
    async function getOrganizationId() {
        try {
            // Try to get from URL first
            const urlMatch = window.location.pathname.match(/\/([a-f0-9-]{36})\//);
            if (urlMatch) {
                console.log('📁 Found org ID from URL:', urlMatch[1]);
                return urlMatch[1];
            }
            
            // Fallback: fetch from API
            const response = await fetch('/api/organizations');
            const orgs = await response.json();
            if (orgs && orgs.length > 0) {
                console.log('📁 Found org ID from API:', orgs[0].uuid);
                return orgs[0].uuid;
            }
            
            throw new Error('Could not find organization ID');
        } catch (error) {
            console.error('Failed to get organization ID:', error);
            throw error;
        }
    }
    
    // Fetch all conversations
    async function getAllConversations(orgId) {
        console.log('📋 Fetching conversation list...');
        const conversations = [];
        let offset = 0;
        const limit = 100;
        
        while (true) {
            try {
                const response = await fetch(`/api/organizations/${orgId}/chat_conversations?limit=${limit}&offset=${offset}`);
                
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                
                const batch = await response.json();
                if (!batch || batch.length === 0) break;
                
                conversations.push(...batch.map(conv => ({
                    uuid: conv.uuid,
                    name: conv.name || 'Untitled',
                    updated_at: conv.updated_at
                })));
                
                console.log(`  Found ${conversations.length} conversations so far...`);
                
                if (batch.length < limit) break;
                offset += limit;
                
                await delay(DELAY_MS);
            } catch (error) {
                console.error('Error fetching conversation list:', error);
                throw error;
            }
        }
        
        console.log(`✅ Found ${conversations.length} total conversations`);
        return conversations;
    }
    
    // Fetch single conversation with tree structure
    async function getConversationTree(orgId, convId) {
        const response = await fetch(
            `/api/organizations/${orgId}/chat_conversations/${convId}?tree=true&rendering_mode=messages&render_all_tools=true`
        );
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        return {
            uuid: data.uuid,
            name: data.name,
            created_at: data.created_at,
            updated_at: data.updated_at,
            chat_messages: data.chat_messages || []
        };
    }
    
    // Main scraping function
    try {
        const orgId = await getOrganizationId();
        const conversations = await getAllConversations(orgId);
        
        console.log(`\n📥 Scraping ${conversations.length} conversations...`);
        console.log('⏳ This might take a while - getting full tree structure for each...\n');
        
        const scrapedConversations = [];
        const errors = [];
        
        for (let i = 0; i < conversations.length; i++) {
            const conv = conversations[i];
            const progress = `[${i + 1}/${conversations.length}]`;
            
            try {
                console.log(`${progress} Fetching: ${conv.name}`);
                
                const tree = await getConversationTree(orgId, conv.uuid);
                scrapedConversations.push(tree);
                
                console.log(`  ✅ Got ${tree.chat_messages.length} messages`);
                
            } catch (error) {
                console.log(`  ❌ Failed: ${error.message}`);
                errors.push({
                    conversation: conv.name,
                    error: error.message
                });
            }
            
            // Rate limiting
            if (i < conversations.length - 1) {
                await delay(DELAY_MS);
            }
        }
        
        // Download results
        const filename = `claude_conversations_tree_${new Date().toISOString().split('T')[0]}.json`;
        downloadJSON(scrapedConversations, filename);
        
        console.log('\n🎉 Scraping complete!');
        console.log(`📁 Downloaded ${scrapedConversations.length} conversations as ${filename}`);
        console.log(`🌳 Total messages: ${scrapedConversations.reduce((sum, conv) => sum + conv.chat_messages.length, 0)}`);
        
        if (errors.length > 0) {
            console.log(`⚠️  ${errors.length} conversations failed:`);
            errors.forEach(err => console.log(`   • ${err.conversation}: ${err.error}`));
        }
        
        console.log('\n✨ You can now load this file in the tree visualizer!');
        
        return {
            success: true,
            conversations: scrapedConversations,
            errors: errors
        };
        
    } catch (error) {
        console.error('\n💥 Scraping failed:', error);
        return {
            success: false,
            error: error.message
        };
    }
})();