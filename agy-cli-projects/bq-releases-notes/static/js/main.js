// Global App State
let releaseNotes = [];
let activeFilter = 'all';
let searchQuery = '';

// DOM Elements
const feedContainer = document.getElementById('feed-container');
const loadingContainer = document.getElementById('loading-container');
const noResults = document.getElementById('no-results');
const refreshBtn = document.getElementById('refresh-btn');
const refreshIcon = refreshBtn.querySelector('.icon-refresh');
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search');
const filterTabs = document.querySelectorAll('.filter-tab');

// Stats Elements
const statTotal = document.getElementById('stat-total');
const statFeatures = document.getElementById('stat-features');
const statAnnouncements = document.getElementById('stat-announcements');
const statIssues = document.getElementById('stat-issues');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCounter = document.getElementById('char-counter');
const closeModalBtn = document.getElementById('close-modal');
const cancelTweetBtn = document.getElementById('cancel-tweet');
const submitTweetBtn = document.getElementById('submit-tweet');

// Initialize Lucide Icons on Load
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    fetchReleases();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Refresh button
    refreshBtn.addEventListener('click', fetchReleases);

    // Search bar input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
        applyFiltersAndRender();
    });

    // Clear search button
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        applyFiltersAndRender();
        searchInput.focus();
    });

    // Filter tabs
    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            activeFilter = tab.dataset.filter;
            applyFiltersAndRender();
        });
    });

    // Stats cards quick filters
    document.querySelectorAll('.stat-card').forEach(card => {
        card.addEventListener('click', () => {
            const targetStat = card.dataset.stat;
            // Find filter tab that matches
            const matchingTab = Array.from(filterTabs).find(tab => tab.dataset.filter === targetStat);
            if (matchingTab) {
                matchingTab.click();
            }
        });
    });

    // Close Modal Events
    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) closeTweetModal();
    });

    // Live Tweet character counting & validation
    tweetTextarea.addEventListener('input', updateCharCount);

    // Tweet Submission
    submitTweetBtn.addEventListener('click', submitTweet);
}

// Fetch Releases from Backend API
async function fetchReleases() {
    // UI Loading State
    refreshBtn.disabled = true;
    refreshIcon.classList.add('spinning');
    feedContainer.style.display = 'none';
    loadingContainer.style.display = 'flex';
    noResults.style.display = 'none';

    try {
        const response = await fetch('/api/releases');
        if (!response.ok) throw new Error('Network response was not ok');
        releaseNotes = await response.json();
        
        // Update stats dashboard
        calculateStats(releaseNotes);
        
        // Filter & Render
        applyFiltersAndRender();
    } catch (error) {
        console.error('Error fetching release notes:', error);
        feedContainer.innerHTML = `
            <div class="no-results-card">
                <i data-lucide="alert-triangle" style="color: var(--accent-red); width: 4rem; height: 4rem;"></i>
                <h2>Failed to load release notes</h2>
                <p>There was a connection issue fetching updates from the server. Please try again later.</p>
            </div>
        `;
        feedContainer.style.display = 'grid';
        lucide.createIcons();
    } finally {
        // UI Complete State
        refreshBtn.disabled = false;
        refreshIcon.classList.remove('spinning');
        loadingContainer.style.display = 'none';
    }
}

// Calculate Statistics
function calculateStats(notes) {
    const total = notes.length;
    const features = notes.filter(n => n.type === 'Feature').length;
    const announcements = notes.filter(n => n.type === 'Announcement').length;
    const issues = notes.filter(n => n.type === 'Issue' || n.type === 'Breaking').length;

    statTotal.textContent = total;
    statFeatures.textContent = features;
    statAnnouncements.textContent = announcements;
    statIssues.textContent = issues;
}

// Filter and Render Logic
function applyFiltersAndRender() {
    let filtered = [...releaseNotes];

    // Filter by type
    if (activeFilter !== 'all') {
        filtered = filtered.filter(note => note.type === activeFilter);
    }

    // Filter by Search Query
    if (searchQuery) {
        filtered = filtered.filter(note => 
            note.type.toLowerCase().includes(searchQuery) ||
            note.date.toLowerCase().includes(searchQuery) ||
            note.text.toLowerCase().includes(searchQuery)
        );
    }

    renderReleaseNotes(filtered);
}

// Render Release Notes Grid
function renderReleaseNotes(notes) {
    feedContainer.innerHTML = '';
    
    if (notes.length === 0) {
        feedContainer.style.display = 'none';
        noResults.style.display = 'flex';
        return;
    }

    noResults.style.display = 'none';
    feedContainer.style.display = 'grid';

    notes.forEach(note => {
        const card = document.createElement('div');
        card.className = `release-card type-${note.type.toLowerCase()}`;
        
        const typeClass = note.type.toLowerCase();
        
        card.innerHTML = `
            <div class="card-header">
                <div class="card-meta-left">
                    <span class="date-badge">
                        <i data-lucide="calendar" style="width: 1rem; height: 1rem;"></i>
                        ${note.date}
                    </span>
                    <span class="category-tag ${typeClass}">${note.type}</span>
                </div>
                <div class="card-meta-right">
                    <a href="${note.link}" target="_blank" class="card-action-icon" title="View Source Google Release Notes" rel="noopener noreferrer">
                        <i data-lucide="external-link" style="width: 1.1rem; height: 1.1rem;"></i>
                    </a>
                    <button class="card-action-icon tweet-btn-card" title="Tweet about this update">
                        <i data-lucide="twitter" style="width: 1.1rem; height: 1.1rem;"></i>
                    </button>
                </div>
            </div>
            
            <div class="card-content">
                ${note.content}
            </div>
            
            <div class="card-footer">
                <button class="card-tweet-trigger">
                    <i data-lucide="send" style="width: 0.95rem; height: 0.95rem;"></i>
                    <span>Share on X</span>
                </button>
            </div>
        `;

        // Add event listeners to Tweet buttons on the card
        const tweetBtn = card.querySelector('.tweet-btn-card');
        const shareBtn = card.querySelector('.card-tweet-trigger');
        
        const triggerTweetComposer = () => openTweetModal(note);
        tweetBtn.addEventListener('click', triggerTweetComposer);
        shareBtn.addEventListener('click', triggerTweetComposer);

        feedContainer.appendChild(card);
    });

    // Re-initialize Lucide icons for the newly rendered cards
    lucide.createIcons();
}

// Tweet Modal Composer Logic
function openTweetModal(note) {
    // Generate clean text snippet from the plain text release note
    let snippet = note.text;
    
    // Construct tweet content with template
    const header = `📢 BigQuery ${note.type} (${note.date}): `;
    const footer = `\n\nRead more: ${note.link} #BigQuery #GoogleCloud`;
    
    // Character limit budget
    const maxTextLength = 280 - header.length - footer.length;
    
    if (snippet.length > maxTextLength) {
        snippet = snippet.substring(0, maxTextLength - 3) + '...';
    }
    
    const defaultTweetContent = `${header}${snippet}${footer}`;
    
    tweetTextarea.value = defaultTweetContent;
    tweetModal.style.display = 'flex';
    updateCharCount();
    tweetTextarea.focus();
}

function closeTweetModal() {
    tweetModal.style.display = 'none';
}

function updateCharCount() {
    const len = tweetTextarea.value.length;
    charCounter.textContent = `${len} / 280`;

    // Visual indicators
    if (len > 280) {
        charCounter.className = 'char-counter danger';
        submitTweetBtn.disabled = true;
    } else if (len > 260) {
        charCounter.className = 'char-counter warning';
        submitTweetBtn.disabled = false;
    } else {
        charCounter.className = 'char-counter';
        submitTweetBtn.disabled = false;
    }
}

function submitTweet() {
    const tweetContent = tweetTextarea.value;
    if (tweetContent.length > 280) return;

    const xIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetContent)}`;
    window.open(xIntentUrl, '_blank', 'noopener,noreferrer');
    closeTweetModal();
}
