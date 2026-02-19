import { RssItem } from "../types";

const FEEDS = [
  { url: 'https://nsearchives.nseindia.com/content/RSS/Board_Meetings.xml', name: 'Board Meetings' },
  { url: 'https://nsearchives.nseindia.com/content/RSS/Online_announcements.xml', name: 'Announcements' },
  { url: 'https://nsearchives.nseindia.com/content/RSS/Corporate_action.xml', name: 'Corporate Actions' },
  { url: 'https://nsearchives.nseindia.com/content/RSS/Financial_Results.xml', name: 'Financial Results' },
  { url: 'https://nsearchives.nseindia.com/content/RSS/Insider_Trading.xml', name: 'Insider Trading' }
];

// Mimic real browser headers to avoid getting blocked
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.5',
  'Cache-Control': 'no-cache',
  'Pragma': 'no-cache',
  'Upgrade-Insecure-Requests': '1'
};

interface FetchStrategy {
  name: string;
  fetch: (url: string) => Promise<RssItem[]>;
}

// Helper to clean text and strip HTML tags (common in NSE descriptions)
const cleanText = (str: string | null) => {
  if (!str) return "";
  let clean = str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
  
  // Strip HTML tags using regex
  clean = clean.replace(/<[^>]*>/g, ' ');
  
  // Normalize whitespace
  return clean.replace(/\s+/g, ' ').trim();
};

const createXmlProxyStrategy = (proxyName: string, proxyUrlGen: (url: string) => string): FetchStrategy => ({
  name: proxyName,
  fetch: async (url: string) => {
    // Add cache buster and mimic browser params
    const timestamp = Date.now();
    const targetUrl = proxyUrlGen(`${url}?t=${timestamp}`);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout per proxy

    try {
      const response = await fetch(targetUrl, {
        signal: controller.signal,
        headers: {
            ...BROWSER_HEADERS,
            'X-Requested-With': 'XMLHttpRequest' // Often helps with proxies
        }
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) throw new Error(`Status ${response.status}`);
      
      const text = await response.text();
      
      // Validation: Check if we actually got XML
      if (!text.trim().startsWith('<') || text.toLowerCase().includes('access denied')) {
        throw new Error('Invalid response or blocked');
      }

      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(text, "text/xml");
      
      if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
        throw new Error('XML Parse Error');
      }

      const items = Array.from(xmlDoc.querySelectorAll("item"));
      
      return items.map(item => {
          const getVal = (tag: string) => {
              const el = item.querySelector(tag);
              return el ? cleanText(el.textContent) : "";
          };

          return {
              title: getVal("title"),
              description: getVal("description"),
              link: getVal("link"),
              pubDate: getVal("pubDate"),
              source: 'RSS'
          };
      }).filter(i => i.title);

    } catch (e) {
      clearTimeout(timeoutId);
      throw e;
    }
  }
});

// Strategy priority: CodeTabs is preferred for its reliability and handling of query params for cache busting.
const STRATEGIES = [
  createXmlProxyStrategy('CodeTabs', (u) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`),
  createXmlProxyStrategy('CorsProxy', (u) => `https://corsproxy.io/?${encodeURIComponent(u)}`),
  createXmlProxyStrategy('AllOrigins', (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`)
];

export const fetchMarketNews = async (): Promise<RssItem[]> => {
  const allItems: RssItem[] = [];

  // Execute all feed fetches in parallel
  await Promise.all(FEEDS.map(async (feed) => {
    // For each feed, try strategies sequentially until one works
    let success = false;
    for (const strategy of STRATEGIES) {
      if (success) break;
      try {
        const items = await strategy.fetch(feed.url);
        if (items.length > 0) {
          // Tag source and add to collection
          items.forEach(i => i.source = feed.name);
          allItems.push(...items);
          success = true;
        }
      } catch (e) {
        // console.warn(`[${feed.name}] Failed with ${strategy.name}`);
      }
    }
    if (!success) {
      console.warn(`[${feed.name}] All strategies failed.`);
    }
  }));

  // Deduplicate items based on unique link or title+date
  const seen = new Set();
  const uniqueItems = allItems.filter(item => {
    const key = item.link || (item.title + item.pubDate);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Sort by date (newest first)
  return uniqueItems.sort((a, b) => {
    const dateA = new Date(a.pubDate).getTime();
    const dateB = new Date(b.pubDate).getTime();
    // Put invalid dates at the bottom
    if (isNaN(dateA)) return 1;
    if (isNaN(dateB)) return -1;
    return dateB - dateA;
  });
};