# Claude Chat Tree Visualizer

A web-based tool to visualize your Claude conversations as a browsable tree diagrams with fast content search across the entire dataset.

<img width="1512" height="982" alt="Screenshot 2025-08-22 at 18 03 40" src="https://github.com/user-attachments/assets/4f99fb3d-68ab-4612-a843-241bdd90d61f" />
<img width="1512" height="982" alt="Screenshot 2025-08-22 at 18 03 08" src="https://github.com/user-attachments/assets/2c5e0e30-c100-4045-bd7e-efa7e0c0181c" />

Here's a video showing search within the conversation:

https://github.com/user-attachments/assets/91b505ef-a1b0-46d5-a4e8-c61f69ce1efa


## Quick Start

Claude's official data export is stripped of any parent uuid data for the message nodes themselves, and seems to be arranged entirely chronologically, making tree building hard. So I decided to go the browser console script route. Copy pasting the attached js script into your browser while at claude.ai will scrape all your conversations with their entire tree structures intact.

1. Go to [claude.ai](https://claude.ai) in your browser
2. Open DevTools (F12), go to console
3. Verify that what you're about to paste into the console isn't malicious!
4. Paste, enter
6. Open `index.html` in your browser
7. Load your exported JSON file

That's it!

## Features

- **Interactive Tree Visualization**: See conversation branching with React Flow
- **Powerful Search**: Find any message across all conversations with fast indexing
- **Smart Navigation**: 
  - Click conversations to auto-focus on the tree
  - Click search results to jump to specific messages
  - Cross-conversation navigation with "Jump" buttons
- **Trackpad Navigation**: No click and drag :)
- **Visual Indicators**:
  - Attachment icons for messages with files (📷 for images, 📄 for documents)
  - Relative timestamps ("2h ago", "3d ago")
  - Search result highlighting
- **Keyboard Shortcuts**: Press `/` to focus search, `n/N` to cycle through results
  
## Files

- `index.html` - The complete visualization tool (just open in your browser)
- `console_scraper.js` - The console script that will scrape your conversations

Now you can actually find where you started talking about Lorentz transformations.
