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
            showTopics: true,
            year: '',
            journal: '',
            topic: '',
            author: '',
            firstAuthor: '',
            searchQuery: ''
        };

        // Search state
        this.searchResults = [];
        this.selectedSuggestionIndex = -1;

        // Selected node
        this.selectedNode = null;
        this.focusedAuthor = null; // Track author selected via filter/search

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

        // Populate research area dropdown
        const topicSelect = d3.select('#filter-topic');
        filterOptions.topics.forEach(topic => {
            topicSelect.append('option').attr('value', topic.code).text(`${topic.code} ${topic.name}`);
        });

        // Populate co-author dropdown (all co-authors)
        const allAuthorSelect = d3.select('#filter-author');
        filterOptions.allAuthors.forEach(author => {
            allAuthorSelect.append('option').attr('value', author).text(author);
        });

        // Populate primary author dropdown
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

        d3.select('#show-topics').on('change', (e) => {
            this.filters.showTopics = e.target.checked;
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

        d3.select('#filter-topic').on('change', (e) => {
            this.filters.topic = e.target.value;
            this.updateGraph();
        });

        d3.select('#filter-author').on('change', (e) => {
            this.filters.author = e.target.value;
            this.focusedAuthor = e.target.value || null;
            this.updateGraph();
        });

        d3.select('#filter-first-author').on('change', (e) => {
            this.filters.firstAuthor = e.target.value;
            this.focusedAuthor = e.target.value || null;
            this.updateGraph();
        });

        // Search field listeners
        const searchInput = d3.select('#search-input');
        const searchSuggestions = d3.select('#search-suggestions');

        searchInput.on('input', (e) => {
            this.handleSearchInput(e.target.value);
        });

        searchInput.on('keydown', (e) => {
            this.handleSearchKeydown(e);
        });

        searchInput.on('blur', () => {
            // Delay hiding to allow click on suggestions
            setTimeout(() => {
                searchSuggestions.classed('visible', false);
            }, 200);
        });

        searchInput.on('focus', (e) => {
            if (e.target.value) {
                this.handleSearchInput(e.target.value);
            }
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
            showTopics: true,
            year: '',
            journal: '',
            topic: '',
            author: '',
            firstAuthor: '',
            searchQuery: ''
        };

        d3.select('#show-titles').property('checked', true);
        d3.select('#show-authors').property('checked', true);
        d3.select('#show-first-authors').property('checked', true);
        d3.select('#show-journals').property('checked', true);
        d3.select('#show-topics').property('checked', true);
        d3.select('#filter-year').property('value', '');
        d3.select('#filter-topic').property('value', '');
        d3.select('#filter-journal').property('value', '');
        d3.select('#filter-author').property('value', '');
        d3.select('#filter-first-author').property('value', '');
        d3.select('#search-input').property('value', '');
        d3.select('#search-suggestions').classed('visible', false);

        this.searchResults = [];
        this.selectedSuggestionIndex = -1;
        this.focusedAuthor = null;

        this.updateGraph();
    }

    isFirstAuthorInVisiblePapers(node) {
        if (node.type !== 'author') return false;
        if (!node.firstAuthorPapers || node.firstAuthorPapers.length === 0) return false;

        // Check if any of the visible paper nodes match this author's first author papers
        const visiblePaperPMIDs = this.filteredNodes
            .filter(n => n.type === 'title')
            .map(n => n.uniqueId.replace('paper-', ''));

        return node.firstAuthorPapers.some(pmid => visiblePaperPMIDs.includes(pmid));
    }

    filterData() {
        // Start with all papers
        let papers = rawData;

        // Apply data filters (year, journal, primary author, co-author)
        if (this.filters.year) {
            papers = papers.filter(p => p.PublicationYear === this.filters.year);
        }

        if (this.filters.journal) {
            papers = papers.filter(p => p.Journal === this.filters.journal);
        }

        if (this.filters.topic) {
            papers = papers.filter(p => {
                const topics = getPaperTopics(p.PMID);
                return this.filters.topic === '__none__'
                    ? topics.length === 0
                    : topics.includes(this.filters.topic);
            });
        }

        if (this.filters.author) {
            papers = papers.filter(p => {
                const authors = p.Authors?.split(',').map(a => a.trim().replace(/\.$/, '')) || [];
                return authors.includes(this.filters.author);
            });
        }

        if (this.filters.firstAuthor) {
            papers = papers.filter(p => p.FirstAuthor?.trim().replace(/\.$/, '') === this.filters.firstAuthor);
        }

        // Apply search filter
        if (this.filters.searchQuery) {
            const query = this.filters.searchQuery.toLowerCase();
            papers = papers.filter(p => {
                const titleMatch = p.Title?.toLowerCase().includes(query);
                const authorsMatch = p.Authors?.toLowerCase().includes(query);
                return titleMatch || authorsMatch;
            });
        }

        // Get PMIDs of filtered papers
        const filteredPMIDs = new Set(papers.map(p => p.PMID));

        // Filter nodes based on filtered papers and node type visibility
        this.filteredNodes = this.allNodes.filter(node => {
            // Check node type visibility
            if (node.type === 'title' && !this.filters.showTitles) return false;
            if (node.type === 'journal' && !this.filters.showJournals) return false;
            if (node.type === 'topic' && !this.filters.showTopics) return false;

            // For authors, check if they should be shown based on their role in visible papers
            if (node.type === 'author') {
                // Determine if this author is a primary author on any papers in the current filter
                const isFirstAuthorInContext = node.firstAuthorPapers &&
                    node.firstAuthorPapers.some(pmid => filteredPMIDs.has(pmid));

                // Show if they're a primary author and showFirstAuthors is true
                // OR if they're a co-author and showAuthors is true
                if (isFirstAuthorInContext && !this.filters.showFirstAuthors) return false;
                if (!isFirstAuthorInContext && !this.filters.showAuthors) return false;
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
                if (d.type === 'paper-topic') return 140;
                return d.isFirstAuthor ? 50 : 80;
            }))
            .force('charge', d3.forceManyBody().strength(-600))
            .force('center', d3.forceCenter(this.width / 2, this.height / 2))
            .force('collision', d3.forceCollide().radius(d => {
                // Different sizes for different node types (rectangles are 200x40)
                if (d.type === 'title') return 110;
                if (d.type === 'journal') return 20;
                if (d.type === 'topic') return 30;
                return 15;
            }).strength(1));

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

        // Clear selection and highlighting
        this.selectedNode = null;
        if (this.nodeGroup) {
            this.nodeGroup.classed('highlighting-active', false);
        }

        // Update links
        const links = this.linkGroup
            .selectAll('line')
            .data(this.filteredLinks, d => `${d.source.id || d.source}-${d.target.id || d.target}`);

        links.exit().remove();

        const linksEnter = links.enter()
            .append('line')
            .attr('class', d => {
                let classes = `link ${d.isFirstAuthor ? 'first-author-link' : ''}`;
                if (d.type === 'paper-topic') {
                    classes += ` topic-link${d.lowConfidence ? ' low-confidence' : ''}`;
                }
                return classes;
            });

        const allLinks = linksEnter.merge(links);

        // Update nodes
        const nodes = this.nodeGroup
            .selectAll('g.node')
            .data(this.filteredNodes, d => d.id);

        nodes.exit().remove();

        const nodesEnter = nodes.enter()
            .append('g')
            .attr('class', d => {
                let classes = `node ${d.type}`;
                if (d.type === 'topic') classes += ` area-${d.area.code}`;
                if (this.isFirstAuthorInVisiblePapers(d)) {
                    classes += ' first-author';
                }
                if (d.type === 'author' && this.focusedAuthor && d.label === this.focusedAuthor) {
                    classes += ' focused-author';
                }
                return classes;
            })
            .call(this.drag());

        // Add shapes to new nodes - rectangles for titles, circles for others
        nodesEnter.each(function(d) {
            const node = d3.select(this);
            if (d.type === 'title') {
                // Add rectangle for title nodes
                node.append('rect')
                    .attr('width', 200)
                    .attr('height', 40)
                    .attr('x', -100)
                    .attr('y', -20)
                    .attr('rx', 5)
                    .attr('ry', 5);
            } else if (d.type === 'topic') {
                // Hexagon for research areas, coloured by area (A/B) via CSS
                const r = 22;
                const points = d3.range(6).map(i => {
                    const angle = Math.PI / 3 * i;
                    return [r * Math.cos(angle), r * Math.sin(angle)];
                });
                node.classed(`area-${d.area.code}`, true);
                node.append('path').attr('d', `M${points.join('L')}Z`);
                node.append('text')
                    .attr('class', 'topic-code')
                    .attr('text-anchor', 'middle')
                    .attr('dy', 4)
                    .text(d.code);
            } else {
                // Add circle for other nodes
                node.append('circle')
                    .attr('r', d.type === 'journal' ? 15 : 12);
            }
        });

        // Add labels to new nodes
        nodesEnter.each(function(d) {
            const node = d3.select(this);
            if (d.type === 'title') {
                // Add wrapped text inside rectangle for titles
                const text = node.append('text')
                    .attr('class', 'node-label title-label')
                    .attr('text-anchor', 'middle')
                    .attr('y', 0);

                // Wrap text into multiple lines
                const words = d.label.split(/\s+/);
                let line = [];
                let lineNumber = 0;
                const lineHeight = 13;
                const maxWidth = 185;
                const maxLines = 2;
                let truncated = false;

                let tspan = text.append('tspan')
                    .attr('x', 0)
                    .attr('dy', 0);

                for (let i = 0; i < words.length; i++) {
                    if (truncated) break;

                    const word = words[i];
                    line.push(word);
                    tspan.text(line.join(' '));

                    if (tspan.node().getComputedTextLength() > maxWidth) {
                        line.pop();
                        tspan.text(line.join(' '));

                        if (lineNumber < maxLines - 1) {
                            line = [word];
                            lineNumber++;
                            tspan = text.append('tspan')
                                .attr('x', 0)
                                .attr('dy', lineHeight)
                                .text(word);
                        } else {
                            // Truncate if too many lines
                            tspan.text(line.join(' ') + '...');
                            truncated = true;
                        }
                    }
                }

                // Center the text block vertically
                const totalHeight = (lineNumber + 1) * lineHeight;
                text.attr('y', -totalHeight / 2 + lineHeight / 2);
            } else {
                // Add text below for other nodes
                node.append('text')
                    .attr('class', 'node-label')
                    .attr('dy', d.type === 'journal' ? 23 : 20)
                    .attr('text-anchor', 'middle')
                    .text(d.type === 'topic' ? d.name : d.label);
            }
        });

        const allNodes = nodesEnter.merge(nodes);

        // Update node classes for existing nodes
        allNodes.attr('class', d => {
            let classes = `node ${d.type}`;
            if (d.type === 'topic') classes += ` area-${d.area.code}`;
            if (this.isFirstAuthorInVisiblePapers(d)) {
                classes += ' first-author';
            }
            // Add focused class if this author is selected via filter/search/click
            if (d.type === 'author' && this.focusedAuthor && d.label === this.focusedAuthor) {
                classes += ' focused-author';
            }
            return classes;
        });

        // Update circle radius for focused authors
        allNodes.select('circle').attr('r', d => {
            if (d.type === 'author' && this.focusedAuthor && d.label === this.focusedAuthor) {
                return 18; // Enlarged radius for focused author
            }
            if (d.type === 'journal') return 15;
            if (d.type === 'author') return 12;
            return 12; // Default
        });

        // Update label position for focused authors (text needs to be below larger circle)
        allNodes.select('text.node-label').attr('dy', d => {
            if (d.type === 'author' && this.focusedAuthor && d.label === this.focusedAuthor) {
                return 29; // Lower position for larger circle with extra spacing
            }
            if (d.type === 'journal') return 23;
            if (d.type === 'topic') return 36;
            if (d.type === 'author') return 20;
            return 20; // Default
        });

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
            // Clear focused author if clicking away from an author
            if (node.type === 'author') {
                this.focusedAuthor = null;
                this.updateGraph();
            }
        } else {
            this.selectedNode = node;
            this.highlightNode(node);
            this.showNodeInfo(node);
            // Set focused author if clicking on an author
            if (node.type === 'author') {
                this.focusedAuthor = node.label;
                this.updateGraph();
            }
        }
    }

    highlightNode(node) {
        // Get connected nodes and links
        const connectedNodeIds = new Set([node.id]);
        const connectedLinkIds = new Set();
        const firstAuthorIds = new Set(); // Track first authors of THIS specific paper

        this.filteredLinks.forEach(link => {
            const sourceId = typeof link.source === 'object' ? link.source.id : link.source;
            const targetId = typeof link.target === 'object' ? link.target.id : link.target;

            if (sourceId === node.id) {
                connectedNodeIds.add(targetId);
                connectedLinkIds.add(`${sourceId}-${targetId}`);
                // If this is a paper node and the link indicates first authorship
                if (node.type === 'title' && link.isFirstAuthor) {
                    firstAuthorIds.add(targetId);
                }
            } else if (targetId === node.id) {
                connectedNodeIds.add(sourceId);
                connectedLinkIds.add(`${sourceId}-${targetId}`);
                // If this is a paper node and the link indicates first authorship
                if (node.type === 'title' && link.isFirstAuthor) {
                    firstAuthorIds.add(sourceId);
                }
            }
        });

        // Add highlighting-active class to the node group
        this.nodeGroup.classed('highlighting-active', true);

        // Highlight/dim nodes and override first-author highlighting
        this.nodeGroup.selectAll('g.node')
            .classed('highlighted', d => d.id === node.id)
            .classed('dimmed', d => !connectedNodeIds.has(d.id))
            .classed('context-first-author', d => {
                // Only apply first-author styling to the actual first author of the selected paper
                if (node.type === 'title') {
                    return firstAuthorIds.has(d.id);
                }
                // For non-paper selections, use the default first-author detection
                return connectedNodeIds.has(d.id) && this.isFirstAuthorInVisiblePapers(d);
            });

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
        // Remove highlighting-active class from the node group
        this.nodeGroup.classed('highlighting-active', false);

        this.nodeGroup.selectAll('g.node')
            .classed('highlighted', false)
            .classed('dimmed', false)
            .classed('context-first-author', false);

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
            html += `<div class="info-row"><div class="info-label">Co-Authors:</div><div class="info-value">${data.Authors}</div></div>`;
            html += `<div class="info-row"><div class="info-label">Primary Author:</div><div class="info-value">${data.FirstAuthor}</div></div>`;
            html += `<div class="info-row"><div class="info-label">Journal:</div><div class="info-value">${data.Journal}</div></div>`;
            html += `<div class="info-row"><div class="info-label">Year:</div><div class="info-value">${data.PublicationYear}</div></div>`;
            html += `<div class="info-row"><div class="info-label">PMID:</div><div class="info-value">${data.PMID}</div></div>`;
            if (data.DOI) {
                html += `<div class="info-row"><div class="info-label">DOI:</div><div class="info-value">${data.DOI}</div></div>`;
            }
            const mapping = paperTopics[data.PMID];
            const topicCodes = getPaperTopics(data.PMID);
            const topicText = topicCodes.length
                ? topicCodes.map(c => `${c} ${subAreaByCode.get(c)?.name || ''}`).join('<br>')
                    + (mapping.confidence === 'low' ? ' <span class="draft-note">(uncertain)</span>' : '')
                : '<span class="draft-note">Unassigned</span>';
            html += `<div class="info-row"><div class="info-label">Research Area:</div><div class="info-value">${topicText}</div></div>`;
            html += '</div>';
        } else if (node.type === 'author') {
            // Get all papers by this author
            const papers = this.getConnectedPapers(node);
            const isPrimaryAuthor = this.isFirstAuthorInVisiblePapers(node);
            html = '<div class="info-table">';
            html += `<div class="info-row"><div class="info-label">Type:</div><div class="info-value">${isPrimaryAuthor ? 'Primary Author' : 'Co-Author'}</div></div>`;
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
        } else if (node.type === 'topic') {
            const papers = this.getConnectedPapers(node);
            html = '<div class="info-table">';
            html += `<div class="info-row"><div class="info-label">Type:</div><div class="info-value">Research Area</div></div>`;
            html += `<div class="info-row"><div class="info-label">Name:</div><div class="info-value">${node.code} ${node.name}</div></div>`;
            html += `<div class="info-row"><div class="info-label">Area:</div><div class="info-value">${node.area.code}) ${node.area.name}</div></div>`;
            if (node.children.length > 0) {
                html += `<div class="info-row"><div class="info-label">Topics:</div><div class="info-value"><ul class="info-list">`;
                node.children.forEach(child => {
                    html += `<li>${child.code} ${child.name}</li>`;
                });
                html += '</ul></div></div>';
            }
            html += `<div class="info-row"><div class="info-label">Publications:</div><div class="info-value">${papers.length}</div></div>`;
            if (papers.length > 0) {
                html += `<div class="info-row"><div class="info-label">Papers:</div><div class="info-value"><ul class="info-list">`;
                papers.forEach(paper => {
                    html += `<li>${paper.label}</li>`;
                });
                html += '</ul></div></div>';
            }
            html += `<div class="info-row"><div class="info-label">Source:</div><div class="info-value"><span class="draft-note">LBI research program mindmap (about 2012); paper assignment is a draft</span></div></div>`;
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
        // Tooltip removed for title nodes since full text is now visible in rectangles
        // Could add tooltips for other node types if needed in the future
    }

    hideTooltip() {
        this.tooltip.classed('visible', false);
    }

    handleSearchInput(query) {
        this.filters.searchQuery = query;
        const suggestions = d3.select('#search-suggestions');

        if (!query || query.length < 2) {
            suggestions.classed('visible', false);
            this.searchResults = [];
            this.updateGraph();
            return;
        }

        // Search for matching titles and authors
        const lowerQuery = query.toLowerCase();
        this.searchResults = [];

        // Search titles
        rawData.forEach(paper => {
            if (paper.Title.toLowerCase().includes(lowerQuery)) {
                this.searchResults.push({
                    type: 'title',
                    text: paper.Title,
                    data: paper
                });
            }
        });

        // Search authors (limit to avoid too many results)
        const matchingAuthors = new Set();
        rawData.forEach(paper => {
            const authors = paper.Authors?.split(',').map(a => a.trim().replace(/\.$/, '')) || [];
            authors.forEach(author => {
                if (author.toLowerCase().includes(lowerQuery) && !matchingAuthors.has(author)) {
                    matchingAuthors.add(author);
                    this.searchResults.push({
                        type: 'author',
                        text: author,
                        data: author
                    });
                }
            });
        });

        // Limit results
        this.searchResults = this.searchResults.slice(0, 10);

        // Display suggestions
        this.renderSearchSuggestions(query);
        this.updateGraph();
    }

    renderSearchSuggestions(query) {
        const suggestions = d3.select('#search-suggestions');
        suggestions.html('');

        if (this.searchResults.length === 0) {
            suggestions.html('<div class="search-suggestion-item">No results found</div>');
            suggestions.classed('visible', true);
            return;
        }

        this.searchResults.forEach((result, index) => {
            const item = suggestions.append('div')
                .attr('class', `search-suggestion-item ${index === this.selectedSuggestionIndex ? 'selected' : ''}`)
                .on('click', () => {
                    this.selectSearchResult(result);
                });

            const badge = item.append('span')
                .attr('class', `suggestion-type ${result.type}`)
                .text(result.type === 'title' ? 'Paper' : 'Author');

            const text = item.append('span')
                .attr('class', 'suggestion-text');

            // Highlight matching text
            const highlightedText = this.highlightText(result.text, query);
            text.html(highlightedText);
        });

        suggestions.classed('visible', true);
        this.selectedSuggestionIndex = -1;
    }

    highlightText(text, query) {
        const regex = new RegExp(`(${query})`, 'gi');
        return text.replace(regex, '<span class="highlight">$1</span>');
    }

    handleSearchKeydown(event) {
        const suggestions = d3.select('#search-suggestions');
        if (!suggestions.classed('visible') || this.searchResults.length === 0) return;

        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                this.selectedSuggestionIndex = Math.min(
                    this.selectedSuggestionIndex + 1,
                    this.searchResults.length - 1
                );
                this.renderSearchSuggestions(this.filters.searchQuery);
                break;

            case 'ArrowUp':
                event.preventDefault();
                this.selectedSuggestionIndex = Math.max(this.selectedSuggestionIndex - 1, -1);
                this.renderSearchSuggestions(this.filters.searchQuery);
                break;

            case 'Enter':
                event.preventDefault();
                if (this.selectedSuggestionIndex >= 0) {
                    this.selectSearchResult(this.searchResults[this.selectedSuggestionIndex]);
                }
                break;

            case 'Escape':
                event.preventDefault();
                suggestions.classed('visible', false);
                break;
        }
    }

    selectSearchResult(result) {
        const searchInput = d3.select('#search-input');
        const suggestions = d3.select('#search-suggestions');

        if (result.type === 'title') {
            // Set search query to filter by this title
            this.filters.searchQuery = result.data.Title;
            searchInput.property('value', result.data.Title);
            this.focusedAuthor = null;
        } else if (result.type === 'author') {
            // Set author filter
            this.filters.author = result.data;
            d3.select('#filter-author').property('value', result.data);
            this.filters.searchQuery = '';
            searchInput.property('value', '');
            this.focusedAuthor = result.data;
        }

        suggestions.classed('visible', false);
        this.updateGraph();
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const viz = new GraphVisualization();
});
