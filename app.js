// Graph visualization application
class GraphVisualization {
    constructor() {
        this.svg = d3.select('#graph-svg');
        this.tooltip = d3.select('#tooltip');
        this.infoBox = d3.select('#info-box');

        // Graph data
        this.allNodes = [...graphData.nodes];
        this.allLinks = [...graphData.links];
        this.filteredNodes = [];
        this.filteredLinks = [];

        // Current filters
        this.filters = {
            showTitles: true,
            showAuthors: true,
            showFirstAuthors: true,
            showJournals: true,
            year: '',
            journal: '',
            firstAuthor: ''
        };

        // Selected node
        this.selectedNode = null;

        // Initialize
        this.initializeFilters();
        this.setupEventListeners();
        this.initializeGraph();
        this.updateGraph();
    }

    initializeFilters() {
        // Populate year dropdown
        const yearSelect = d3.select('#filter-year');
        filterOptions.years.forEach(year => {
            yearSelect.append('option').attr('value', year).text(year);
        });

        // Populate journal dropdown
        const journalSelect = d3.select('#filter-journal');
        filterOptions.journals.forEach(journal => {
            journalSelect.append('option').attr('value', journal).text(journal);
        });

        // Populate first author dropdown
        const authorSelect = d3.select('#filter-first-author');
        filterOptions.firstAuthors.forEach(author => {
            authorSelect.append('option').attr('value', author).text(author);
        });
    }

    setupEventListeners() {
        // Checkbox listeners
        d3.select('#show-titles').on('change', (e) => {
            this.filters.showTitles = e.target.checked;
            this.updateGraph();
        });

        d3.select('#show-authors').on('change', (e) => {
            this.filters.showAuthors = e.target.checked;
            this.updateGraph();
        });

        d3.select('#show-first-authors').on('change', (e) => {
            this.filters.showFirstAuthors = e.target.checked;
            this.updateGraph();
        });

        d3.select('#show-journals').on('change', (e) => {
            this.filters.showJournals = e.target.checked;
            this.updateGraph();
        });

        // Dropdown listeners
        d3.select('#filter-year').on('change', (e) => {
            this.filters.year = e.target.value;
            this.updateGraph();
        });

        d3.select('#filter-journal').on('change', (e) => {
            this.filters.journal = e.target.value;
            this.updateGraph();
        });

        d3.select('#filter-first-author').on('change', (e) => {
            this.filters.firstAuthor = e.target.value;
            this.updateGraph();
        });

        // Reset button
        d3.select('#reset-filters').on('click', () => {
            this.resetFilters();
        });

        // Mobile toggle
        d3.select('#mobile-toggle').on('click', () => {
            d3.select('#left-panel').classed('open', function() {
                return !d3.select(this).classed('open');
            });
        });

        // Window resize
        window.addEventListener('resize', () => {
            this.updateDimensions();
        });
    }

    resetFilters() {
        this.filters = {
            showTitles: true,
            showAuthors: true,
            showFirstAuthors: true,
            showJournals: true,
            year: '',
            journal: '',
            firstAuthor: ''
        };

        d3.select('#show-titles').property('checked', true);
        d3.select('#show-authors').property('checked', true);
        d3.select('#show-first-authors').property('checked', true);
        d3.select('#show-journals').property('checked', true);
        d3.select('#filter-year').property('value', '');
        d3.select('#filter-journal').property('value', '');
        d3.select('#filter-first-author').property('value', '');

        this.updateGraph();
    }

    filterData() {
        // Start with all papers
        let papers = rawData;

        // Apply data filters (year, journal, first author)
        if (this.filters.year) {
            papers = papers.filter(p => p.PublicationYear === this.filters.year);
        }

        if (this.filters.journal) {
            papers = papers.filter(p => p.Journal === this.filters.journal);
        }

        if (this.filters.firstAuthor) {
            papers = papers.filter(p => p.FirstAuthor?.trim().replace(/\.$/, '') === this.filters.firstAuthor);
        }

        // Get PMIDs of filtered papers
        const filteredPMIDs = new Set(papers.map(p => p.PMID));

        // Filter nodes based on filtered papers and node type visibility
        this.filteredNodes = this.allNodes.filter(node => {
            // Check node type visibility
            if (node.type === 'title' && !this.filters.showTitles) return false;
            if (node.type === 'journal' && !this.filters.showJournals) return false;
            if (node.type === 'author') {
                if (node.isFirstAuthor && !this.filters.showFirstAuthors) return false;
                if (!node.isFirstAuthor && !this.filters.showAuthors) return false;
            }

            // For title nodes, check if in filtered papers
            if (node.type === 'title') {
                const pmid = node.uniqueId.replace('paper-', '');
                return filteredPMIDs.has(pmid);
            }

            // For other nodes, check if they're connected to any filtered paper
            const connectedLinks = this.allLinks.filter(link => {
                const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
                const targetId = typeof link.target === 'object' ? link.target.id : link.target;
                return sourceId === node.id || targetId === node.id;
            });

            return connectedLinks.some(link => {
                const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
                const targetId = typeof link.target === 'object' ? link.target.id : link.target;
                const otherNodeId = sourceId === node.id ? targetId : sourceId;
                const otherNode = this.allNodes.find(n => n.id === otherNodeId);

                if (otherNode && otherNode.type === 'title') {
                    const pmid = otherNode.uniqueId.replace('paper-', '');
                    return filteredPMIDs.has(pmid);
                }
                return false;
            });
        });

        // Filter links based on filtered nodes
        const filteredNodeIds = new Set(this.filteredNodes.map(n => n.id));
        this.filteredLinks = this.allLinks.filter(link => {
            const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
            const targetId = typeof link.target === 'object' ? link.target.id : link.target;
            return filteredNodeIds.has(sourceId) && filteredNodeIds.has(targetId);
        });
    }

    initializeGraph() {
        // Get dimensions
        const container = document.getElementById('graph-container');
        this.width = container.clientWidth;
        this.height = container.clientHeight;

        // Set SVG dimensions
        this.svg.attr('width', this.width).attr('height', this.height);

        // Create groups for links and nodes
        this.linkGroup = this.svg.append('g').attr('class', 'links');
        this.nodeGroup = this.svg.append('g').attr('class', 'nodes');

        // Create force simulation
        this.simulation = d3.forceSimulation()
            .force('link', d3.forceLink().id(d => d.id).distance(d => {
                // Shorter distance for first author links
                return d.isFirstAuthor ? 50 : 80;
            }))
            .force('charge', d3.forceManyBody().strength(-300))
            .force('center', d3.forceCenter(this.width / 2, this.height / 2))
            .force('collision', d3.forceCollide().radius(d => {
                // Different sizes for different node types
                if (d.type === 'title') return 25;
                if (d.type === 'journal') return 20;
                return 15;
            }));

        // Zoom behavior
        const zoom = d3.zoom()
            .scaleExtent([0.1, 4])
            .on('zoom', (event) => {
                this.linkGroup.attr('transform', event.transform);
                this.nodeGroup.attr('transform', event.transform);
            });

        this.svg.call(zoom);
    }

    updateDimensions() {
        const container = document.getElementById('graph-container');
        this.width = container.clientWidth;
        this.height = container.clientHeight;
        this.svg.attr('width', this.width).attr('height', this.height);
        this.simulation.force('center', d3.forceCenter(this.width / 2, this.height / 2));
        this.simulation.alpha(0.3).restart();
    }

    updateGraph() {
        // Filter data
        this.filterData();

        // Clear selection
        this.selectedNode = null;

        // Update links
        const links = this.linkGroup
            .selectAll('line')
            .data(this.filteredLinks, d => `${d.source.id || d.source}-${d.target.id || d.target}`);

        links.exit().remove();

        const linksEnter = links.enter()
            .append('line')
            .attr('class', d => `link ${d.isFirstAuthor ? 'first-author-link' : ''}`);

        const allLinks = linksEnter.merge(links);

        // Update nodes
        const nodes = this.nodeGroup
            .selectAll('g.node')
            .data(this.filteredNodes, d => d.id);

        nodes.exit().remove();

        const nodesEnter = nodes.enter()
            .append('g')
            .attr('class', d => `node ${d.type} ${d.isFirstAuthor ? 'first-author' : ''}`)
            .call(this.drag());

        // Add circles to new nodes
        nodesEnter.append('circle')
            .attr('r', d => {
                if (d.type === 'title') return 20;
                if (d.type === 'journal') return 15;
                return 12;
            });

        // Add labels to new nodes
        nodesEnter.append('text')
            .attr('class', 'node-label')
            .attr('dy', d => {
                if (d.type === 'title') return 28;
                if (d.type === 'journal') return 23;
                return 20;
            })
            .text(d => {
                if (d.type === 'title') return d.shortLabel;
                return d.label;
            });

        const allNodes = nodesEnter.merge(nodes);

        // Update node interactions
        allNodes
            .on('click', (event, d) => {
                event.stopPropagation();
                this.handleNodeClick(d);
            })
            .on('mouseover', (event, d) => {
                this.handleNodeHover(event, d);
            })
            .on('mouseout', () => {
                this.hideTooltip();
            });

        // Update simulation
        this.simulation.nodes(this.filteredNodes);
        this.simulation.force('link').links(this.filteredLinks);

        // Tick function
        this.simulation.on('tick', () => {
            allLinks
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            allNodes.attr('transform', d => `translate(${d.x},${d.y})`);
        });

        // Restart simulation
        this.simulation.alpha(1).restart();

        // Clear info box if no nodes
        if (this.filteredNodes.length === 0) {
            this.infoBox.html('<p class="info-placeholder">No nodes match the current filters</p>');
        } else {
            this.infoBox.html('<p class="info-placeholder">Click on a node to see details</p>');
        }
    }

    drag() {
        function dragstarted(event, d) {
            if (!event.active) this.simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
        }

        function dragged(event, d) {
            d.fx = event.x;
            d.fy = event.y;
        }

        function dragended(event, d) {
            if (!event.active) this.simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
        }

        return d3.drag()
            .on('start', dragstarted.bind(this))
            .on('drag', dragged.bind(this))
            .on('end', dragended.bind(this));
    }

    handleNodeClick(node) {
        // Toggle selection
        if (this.selectedNode === node) {
            this.selectedNode = null;
            this.clearHighlight();
        } else {
            this.selectedNode = node;
            this.highlightNode(node);
            this.showNodeInfo(node);
        }
    }

    highlightNode(node) {
        // Get connected nodes and links
        const connectedNodeIds = new Set([node.id]);
        const connectedLinkIds = new Set();

        this.filteredLinks.forEach(link => {
            const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
            const targetId = typeof link.target === 'object' ? link.target.id : link.target;

            if (sourceId === node.id) {
                connectedNodeIds.add(targetId);
                connectedLinkIds.add(`${sourceId}-${targetId}`);
            } else if (targetId === node.id) {
                connectedNodeIds.add(sourceId);
                connectedLinkIds.add(`${sourceId}-${targetId}`);
            }
        });

        // Highlight/dim nodes
        this.nodeGroup.selectAll('g.node')
            .classed('highlighted', d => d.id === node.id)
            .classed('dimmed', d => !connectedNodeIds.has(d.id));

        // Highlight/dim links
        this.linkGroup.selectAll('line')
            .classed('highlighted', d => {
                const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
                const targetId = typeof d.target === 'object' ? d.target.id : d.target;
                return connectedLinkIds.has(`${sourceId}-${targetId}`);
            })
            .classed('dimmed', d => {
                const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
                const targetId = typeof d.target === 'object' ? d.target.id : d.target;
                return !connectedLinkIds.has(`${sourceId}-${targetId}`);
            });
    }

    clearHighlight() {
        this.nodeGroup.selectAll('g.node')
            .classed('highlighted', false)
            .classed('dimmed', false);

        this.linkGroup.selectAll('line')
            .classed('highlighted', false)
            .classed('dimmed', false);

        this.infoBox.html('<p class="info-placeholder">Click on a node to see details</p>');
    }

    showNodeInfo(node) {
        let html = '';

        if (node.type === 'title' && node.fullData) {
            const data = node.fullData;
            html = '<div class="info-table">';
            html += `<div class="info-row"><div class="info-label">Type:</div><div class="info-value">Publication</div></div>`;
            html += `<div class="info-row"><div class="info-label">Title:</div><div class="info-value">${data.Title}</div></div>`;
            html += `<div class="info-row"><div class="info-label">Authors:</div><div class="info-value">${data.Authors}</div></div>`;
            html += `<div class="info-row"><div class="info-label">First Author:</div><div class="info-value">${data.FirstAuthor}</div></div>`;
            html += `<div class="info-row"><div class="info-label">Journal:</div><div class="info-value">${data.Journal}</div></div>`;
            html += `<div class="info-row"><div class="info-label">Year:</div><div class="info-value">${data.PublicationYear}</div></div>`;
            html += `<div class="info-row"><div class="info-label">PMID:</div><div class="info-value">${data.PMID}</div></div>`;
            if (data.DOI) {
                html += `<div class="info-row"><div class="info-label">DOI:</div><div class="info-value">${data.DOI}</div></div>`;
            }
            html += '</div>';
        } else if (node.type === 'author') {
            // Get all papers by this author
            const papers = this.getConnectedPapers(node);
            html = '<div class="info-table">';
            html += `<div class="info-row"><div class="info-label">Type:</div><div class="info-value">Author${node.isFirstAuthor ? ' (First Author)' : ''}</div></div>`;
            html += `<div class="info-row"><div class="info-label">Name:</div><div class="info-value">${node.label}</div></div>`;
            html += `<div class="info-row"><div class="info-label">Publications:</div><div class="info-value">${papers.length}</div></div>`;
            if (papers.length > 0) {
                html += `<div class="info-row"><div class="info-label">Papers:</div><div class="info-value"><ul class="info-list">`;
                papers.forEach(paper => {
                    html += `<li>${paper.label}</li>`;
                });
                html += '</ul></div></div>';
            }
            html += '</div>';
        } else if (node.type === 'journal') {
            // Get all papers in this journal
            const papers = this.getConnectedPapers(node);
            html = '<div class="info-table">';
            html += `<div class="info-row"><div class="info-label">Type:</div><div class="info-value">Journal</div></div>`;
            html += `<div class="info-row"><div class="info-label">Name:</div><div class="info-value">${node.label}</div></div>`;
            html += `<div class="info-row"><div class="info-label">Publications:</div><div class="info-value">${papers.length}</div></div>`;
            if (papers.length > 0) {
                html += `<div class="info-row"><div class="info-label">Papers:</div><div class="info-value"><ul class="info-list">`;
                papers.forEach(paper => {
                    html += `<li>${paper.label}</li>`;
                });
                html += '</ul></div></div>';
            }
            html += '</div>';
        }

        this.infoBox.html(html);
    }

    getConnectedPapers(node) {
        const papers = [];
        this.filteredLinks.forEach(link => {
            const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
            const targetId = typeof link.target === 'object' ? link.target.id : link.target;

            if (sourceId === node.id) {
                const targetNode = this.filteredNodes.find(n => n.id === targetId);
                if (targetNode && targetNode.type === 'title') {
                    papers.push(targetNode);
                }
            } else if (targetId === node.id) {
                const sourceNode = this.filteredNodes.find(n => n.id === sourceId);
                if (sourceNode && sourceNode.type === 'title') {
                    papers.push(sourceNode);
                }
            }
        });
        return papers;
    }

    handleNodeHover(event, node) {
        if (node.type === 'title') {
            this.tooltip
                .style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 10) + 'px')
                .html(node.label)
                .classed('visible', true);
        }
    }

    hideTooltip() {
        this.tooltip.classed('visible', false);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const viz = new GraphVisualization();
});
