# LBI Research Graph Visualization

An interactive graph visualization application for exploring research publications and their relationships using D3.js.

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

### Filtering & Display Options

#### Display Checkboxes (Left Panel)
Control which node types are visible:
- ☑️ **Journal Articles**: Show/hide paper nodes
- ☑️ **Co-Authors**: Show/hide co-author nodes
- ☑️ **Primary Authors**: Show/hide primary author highlighting
- ☑️ **Journals**: Show/hide journal nodes

#### Data Filters (Left Panel)
Filter the graph by specific criteria:
- **Publication Year**: Show only papers from a specific year
- **Journal/Book**: Show only papers from a specific journal
- **Primary Author**: Show only papers by a specific primary author
- **Co-Author**: Show only papers by a specific co-author

Multiple filters can be active simultaneously, progressively narrowing down the displayed data.

### Node Interactions

#### Click
- Click any node to:
  - **Highlight** the node and its directly connected nodes
  - **Dim** all other nodes and edges
  - Display detailed information in the info box (left panel)

#### Information Display
When a node is clicked, the info box shows:
- **For Papers**: Title, co-authors, primary author, journal, year, PMID, DOI
- **For Authors**: Name, type (Primary Author or Co-Author), number of publications, list of papers
- **For Journals**: Name, number of publications, list of papers

### Mobile Support
- Responsive design works on tablets and smartphones
- Collapsible left panel with hamburger menu (☰) on mobile devices
- Touch-friendly interactions

## File Structure

```
lbi_graph/
├── index.html          # Main HTML structure
├── styles.css          # Styling and responsive design
├── app.js              # D3.js application logic
├── data.js             # Processed graph data from CSV
├── lbi_graph.csv       # Source data
└── README.md           # This file
```

## Usage

### Opening the Application
1. Open `index.html` in a modern web browser
2. The graph will load automatically with all nodes visible

### Exploring the Data
1. Use the mouse wheel or pinch gestures to zoom in/out
2. Click and drag the background to pan around
3. Click and drag nodes to reposition them
4. Use checkboxes to show/hide different node types
5. Use dropdown filters to focus on specific subsets of data

### Resetting
- Click the **"Reset All Filters"** button to return to the initial view with all data visible

## Technical Details

### Technologies Used
- **D3.js v7**: Data visualization and force simulation
- **Vanilla JavaScript**: Application logic
- **CSS3**: Styling and responsive design
- **HTML5**: Structure

### Graph Algorithm
- Uses D3's force simulation with the following forces:
  - **Link force**: Maintains connections between nodes (50px for primary authors, 80px for others)
  - **Charge force**: Repels nodes from each other (strength: -600)
  - **Center force**: Keeps the graph centered in the viewport
  - **Collision force**: Prevents node overlap (110px for title rectangles, varying for circles, full strength enforcement)

### Data Structure
The CSV data is processed into a graph with:
- **Nodes**: Each unique title (rectangle), author (circle), and journal (circle) becomes a node
- **Edges**: Connections between papers and their authors/journals
- **Node IDs**: Unique identifiers for each node
- **Link types**: Regular author links and primary-author links (styled differently)
- **Title Display**: Paper titles are wrapped and cropped to fit inside 200x40px rectangles

## Browser Compatibility
- Chrome/Edge (v90+)
- Firefox (v88+)
- Safari (v14+)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Data Source
The visualization is based on research publications from the Ludwig Boltzmann Institute, containing:
- 100 research papers
- Publication years: 2018-2025
- Multiple journals and research areas
- Extensive author collaboration networks

## Future Enhancements
Potential improvements could include:
- Export graph as image (PNG/SVG)
- Timeline view showing publications over time
- Clustering by research topic or journal
- Statistical summaries and analytics
- Citation network integration
- Adjustable rectangle sizes based on user preference
