import { GoogleGenAI, Type, Schema } from "@google/genai";
import { StockMatch, StockAnalysis, RssItem, Opportunity } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// gemini-3-flash-preview is recommended for text tasks and supports search grounding.
const modelName = "gemini-3-flash-preview";

// --- Search Stocks ---

export const searchStocks = async (query: string): Promise<StockMatch[]> => {
  const prompt = `
    Identify stocks matching "${query}" in US Markets (NYSE/NASDAQ) or Indian Markets (NSE/BSE).
    Return a JSON array of up to 5 matches.
    Each match should have: name, ticker, exchange, and region ('US' or 'IN').
  `;

  const schema: Schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        ticker: { type: Type.STRING },
        exchange: { type: Type.STRING },
        region: { type: Type.STRING, enum: ['US', 'IN'] },
      },
      required: ['name', 'ticker', 'exchange', 'region'],
    },
  };

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text) as StockMatch[];
  } catch (error) {
    console.error("Error searching stocks:", error);
    return [];
  }
};

// --- Analyze Stock ---

export const analyzeStock = async (stock: StockMatch): Promise<StockAnalysis> => {
  const prompt = `
    Perform a deep financial and Shariah (Halal) compliance analysis for: ${stock.name} (${stock.ticker}) on ${stock.exchange}.
    
    Use Google Search to find the latest real-time data for:
    1. Fundamentals (Revenue, Net Profit, Debt/Equity, Cash Flow).
    2. Sector trends.
    3. Recent News (last 90 days).
    4. Technical indicators (RSI, Moving Averages, Support/Resistance).
    5. Financial Ratios for Halal Screening (Interest-bearing debt vs Market Cap, Interest Income vs Revenue).

    Strictly apply these Halal Screening Rules:
    - Business Check: Exclude Alcohol, Gambling, Conventional Banking, Pork, Adult Entertainment.
    - Financial Ratio Check (Approx): Interest-bearing debt <= 33% of Market Cap/Assets. Interest income <= 5% of revenue.

    Return the result in the specified JSON schema.
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      company: { type: Type.STRING },
      ticker: { type: Type.STRING },
      exchange: { type: Type.STRING },
      sector: { type: Type.STRING },
      price: { type: Type.STRING, description: "Current price if available" },
      halalAnalysis: {
        type: Type.OBJECT,
        properties: {
          status: { type: Type.STRING, enum: ['Compliant', 'Non-Compliant', 'Borderline'] },
          reasoning: { type: Type.STRING },
          businessCheck: { type: Type.STRING },
          financialRatioCheck: { type: Type.STRING },
        },
        required: ['status', 'reasoning', 'businessCheck', 'financialRatioCheck'],
      },
      marketDirection: {
        type: Type.OBJECT,
        properties: {
          bias: { type: Type.STRING, enum: ['Positive', 'Negative', 'Neutral'] },
          confidence: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          rationale: { type: Type.STRING },
        },
        required: ['bias', 'confidence', 'rationale'],
      },
      fundamentals: {
        type: Type.OBJECT,
        properties: {
          revenueGrowth: { type: Type.STRING },
          netProfitTrend: { type: Type.STRING },
          debtToEquity: { type: Type.STRING },
          cashFlow: { type: Type.STRING },
        },
        required: ['revenueGrowth', 'netProfitTrend', 'debtToEquity', 'cashFlow'],
      },
      sectorAnalysis: { type: Type.STRING },
      newsSentiment: { type: Type.STRING, enum: ['Positive', 'Neutral', 'Negative'] },
      newsSummary: { type: Type.STRING },
      technicals: {
        type: Type.OBJECT,
        properties: {
          trend: { type: Type.STRING },
          rsi: { type: Type.STRING },
          movingAverages: { type: Type.STRING },
          supportResistance: { type: Type.STRING },
        },
        required: ['trend', 'rsi', 'movingAverages', 'supportResistance'],
      },
      finalRating: { type: Type.STRING, enum: ['Definite Positive', 'Likely Positive', 'Neutral', 'Negative'] },
      ratingSummary: { type: Type.STRING },
    },
    required: ['company', 'ticker', 'halalAnalysis', 'marketDirection', 'fundamentals', 'sectorAnalysis', 'newsSentiment', 'technicals', 'finalRating', 'ratingSummary'],
  };

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No analysis generated");
    
    // Basic cleanup just in case grounding adds text before JSON
    const jsonStr = text.substring(text.indexOf('{'), text.lastIndexOf('}') + 1);
    const analysis = JSON.parse(jsonStr) as StockAnalysis;

    // Extract sources from grounding metadata
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .map((chunk: any) => chunk.web)
      .filter((web: any) => web)
      .map((web: any) => ({ title: web.title, uri: web.uri }));

    // Deduplicate sources
    const uniqueSources = Array.from(new Map(sources.map((s:any) => [s.uri, s])).values()) as { title: string; uri: string }[];

    return { ...analysis, sources: uniqueSources };
  } catch (error) {
    console.error("Error analyzing stock:", error);
    throw error;
  }
};

// --- Analyze Market Opportunities (RSS) ---

export const analyzeMarketOpportunities = async (feedItems: RssItem[]): Promise<Opportunity[]> => {
  // Take top 50 items
  const recentItems = feedItems.slice(0, 50);
  
  const prompt = `
    You are an expert intraday trader for the Indian Stock Market (NSE).
    
    Here is a list of recent announcements/news from NSE:
    ${JSON.stringify(recentItems.map(item => ({ title: item.title, description: item.description, pubDate: item.pubDate })))}
    
    TASK:
    1. Scan for HIGH CONVICTION news that will definitely move the price (Gap Up) tomorrow.
    2. STRICT FILTER: Only return items that are "Definitely Bull". 
       - IGNORE "Watch" items.
       - IGNORE "Likely Bull" items.
       - IGNORE general meetings, routine filings, or unknown outcomes.
       - ONLY include: Splits, Bonuses, Huge Order Wins, Exceptional Results (Profit up > 50%), or Major Acquisitions.
    3. Extract the exact headline/event.
    4. PRESERVE the 'pubDate' from the input for each item.
    5. Perform a Halal check on the company business.

    Return the top matches in JSON format.
  `;

  const schema: Schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        symbol: { type: Type.STRING, description: "NSE Symbol inferred from title" },
        name: { type: Type.STRING, description: "Company Name" },
        signal: { type: Type.STRING, enum: ['Definitely Bull'] },
        triggerEvent: { type: Type.STRING, description: "The specific news headline (e.g. 'Board Bonus 1:1')" },
        pubDate: { type: Type.STRING, description: "The publication date/time of the news item" },
        reason: { type: Type.STRING, description: "Why is this news important?" },
        halalStatus: { type: Type.STRING, enum: ['Compliant', 'Non-Compliant', 'Borderline', 'Unknown'] },
      },
      required: ['symbol', 'name', 'signal', 'triggerEvent', 'pubDate', 'reason', 'halalStatus'],
    },
  };

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text) as Opportunity[];
  } catch (error) {
    console.error("Error analyzing opportunities:", error);
    return [];
  }
};