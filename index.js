#!/usr/bin/env node

import Parser from 'rss-parser';

const parser = new Parser();

// Simple command line argument parsing
const args = process.argv.slice(2);
let topic = null;
let searchQuery = null;
let limit = 10;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--topic' || args[i] === '-t') {
    topic = args[i + 1]?.toUpperCase();
    i++;
  } else if (args[i] === '--search' || args[i] === '-s') {
    searchQuery = args[i + 1];
    i++;
  } else if (args[i] === '--limit' || args[i] === '-l') {
    const val = parseInt(args[i + 1], 10);
    if (!isNaN(val)) {
      limit = val;
    }
    i++;
  } else if (args[i] === '--help' || args[i] === '-h') {
    printHelp();
    process.exit(0);
  }
}

function printHelp() {
  console.log(`
Google News CLI Tool
Usage:
  node index.js [options]

Options:
  -t, --topic <topic>   Get headlines for a specific topic (e.g., WORLD, NATION, BUSINESS, TECHNOLOGY, ENTERTAINMENT, SPORTS, SCIENCE, HEALTH)
  -s, --search <query>  Search for specific keywords
  -l, --limit <number>  Limit the number of headlines printed (default: 10)
  -h, --help            Show this help menu
`);
}

async function fetchNews() {
  let url = 'https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en';

  if (searchQuery) {
    url = `https://news.google.com/rss/search?q=${encodeURIComponent(searchQuery)}&hl=en-US&gl=US&ceid=US:en`;
  } else if (topic) {
    url = `https://news.google.com/rss/headlines/section/topic/${topic}?hl=en-US&gl=US&ceid=US:en`;
  }

  console.log(`Fetching from: ${url}\n`);

  try {
    const feed = await parser.parseURL(url);
    
    if (!feed.items || feed.items.length === 0) {
      console.log('No news articles found.');
      return;
    }

    const itemsToPrint = feed.items.slice(0, limit);
    
    itemsToPrint.forEach((item, index) => {
      console.log(`\x1b[36m[${index + 1}] ${item.title}\x1b[0m`);
      console.log(`    \x1b[90mSource:\x1b[0m ${item.creator || item.author || 'Google News'}`);
      console.log(`    \x1b[90mPublished:\x1b[0m ${item.pubDate}`);
      console.log(`    \x1b[90mLink:\x1b[0m ${item.link}`);
      console.log();
    });
  } catch (error) {
    console.error(`\x1b[31mError fetching or parsing feed:\x1b[0m`, error.message);
  }
}

fetchNews();
