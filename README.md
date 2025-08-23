# Claude Chat Tree Visualizer

A web-based tool to visualize your exported Claude conversations as interactive tree diagrams with powerful search capabilities.

## Quick Start

1. Go to [claude.ai](https://claude.ai) in your browser
2. Export your conversations (Settings → Data export)
3. Open `index.html` in your browser
4. Load your exported JSON file

That's it!

## Features

- **Interactive Tree Visualization**: See conversation branching with React Flow
- **Powerful Search**: Find any message across all conversations with instant results
- **Smart Navigation**: 
  - Click conversations to auto-focus on the tree
  - Click search results to jump to specific messages
  - Cross-conversation navigation with "Jump" buttons
- **Trackpad Navigation**: Mac-style two-finger pan and pinch-to-zoom
- **Visual Indicators**:
  - Attachment icons for messages with files (📷 for images, 📄 for documents)
  - Relative timestamps ("2h ago", "3d ago")
  - Search result highlighting
- **Keyboard Shortcuts**: Press `/` to focus search, `n/N` to cycle through results
- **Mini-map**: Navigate large conversations quickly

## Files

- `index.html` - The complete visualization tool (just open in your browser)

Now you can actually find where you started talking about Lorentz transformations.