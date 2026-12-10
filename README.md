# LBI Research Graph Visualization

An interactive graph visualization application for exploring research publications and their relationships using D3.js.

<p align="center">
   <img src="screenshots/graph.jpg" alt="Work Session">
</p>

## Features

### Interactive Graph
- **Force-directed layout**: Nodes automatically arrange themselves with physics-based simulation
- **Draggable nodes**: Click and drag any node to reposition it
- **Auto-balancing**: The graph automatically optimizes edge lengths for better visualization
- **Zoom and pan**: Use mouse wheel to zoom, click and drag background to pan

### Node Types
The graph displays four types of nodes, each with distinct colors and shapes:
- 🔵 **Journal Articles** (Blue Rectangles): Research paper titles displayed in rectangular nodes with text visible
- 🟢 **Co-Authors** (Green Circles): Individual authors from publications
- 🔴 **Primary Authors** (Red Circles): Authors who are primary/first authors on papers
- 🟠 **Journals** (Orange Circles): Journals and books where papers are published
- ⬢ **Research Areas** (Hexagons): LBI research sub-areas A1–A4 (purple, *Intensive Care*) and B1–B4 (dark slate, *Tissue Regeneration*). Dashed links connect papers to their sub-area; dotted links mark uncertain assignments. Use the **Research Area** filter to show one sub-area, or **Unassigned** for papers that fit none.

### Research areas (draft)
The research areas come from LBI's internal research-program mindmap (about 2012). Paper assignments are a **title-based draft** awaiting expert review.

| File | Purpose |
|---|---|
| `taxonomy.js` | Areas → sub-areas → topics, generated from the mindmap |
| `paper_topics.csv` | PMID → sub-area codes (`;`-separated) + `high`/`low` confidence. **Edit this file** |
| `paper_topics.js` | Generated copy of the CSV for the browser |

```bash
# Regenerate the taxonomy (the .mmap is not committed: it contains internal notes)
python3 scripts/extract_taxonomy.py "Knowledge Base MindMap with publications_Cloud.mmap" > taxonomy.js
# After editing paper_topics.csv: validate and regenerate paper_topics.js
python3 scripts/check_paper_topics.py
```
Both outputs are `.js` files rather than JSON/CSV because `index.html` is opened directly from disk, where browsers block loading local data files.

## Usage

### Opening the Application
1. Open `index.html` in a modern web browser
2. The graph will load automatically with all nodes visible

## Data Source
The visualization is based on a public subset of research publications from the Ludwig Boltzmann Institute.
