export interface StockMatch {
  name: string;
  ticker: string;
  exchange: string;
  region: 'US' | 'IN';
}

export type HalalStatus = 'Compliant' | 'Non-Compliant' | 'Borderline';
export type MarketBias = 'Positive' | 'Negative' | 'Neutral';
export type Rating = 'Definite Positive' | 'Likely Positive' | 'Neutral' | 'Negative';

export interface HalalAnalysis {
  status: HalalStatus;
  reasoning: string;
  businessCheck: string;
  financialRatioCheck: string;
}

export interface MarketDirection {
  bias: MarketBias;
  confidence: 'High' | 'Medium' | 'Low';
  rationale: string;
}

export interface FundamentalData {
  revenueGrowth: string;
  netProfitTrend: string;
  debtToEquity: string;
  cashFlow: string;
}

export interface TechnicalData {
  trend: string;
  rsi: string;
  movingAverages: string;
  supportResistance: string;
}

export interface StockAnalysis {
  company: string;
  ticker: string;
  exchange: string;
  sector: string;
  price?: string;
  halalAnalysis: HalalAnalysis;
  marketDirection: MarketDirection;
  fundamentals: FundamentalData;
  sectorAnalysis: string;
  newsSentiment: 'Positive' | 'Neutral' | 'Negative';
  newsSummary: string;
  technicals: TechnicalData;
  finalRating: Rating;
  ratingSummary: string;
  sources?: { title: string; uri: string }[];
}

export interface Opportunity {
  symbol: string;
  name: string;
  signal: 'Definitely Bull';
  triggerEvent: string;
  pubDate: string;
  reason: string;
  halalStatus: 'Compliant' | 'Non-Compliant' | 'Borderline' | 'Unknown';
}

export interface RssItem {
  title: string;
  description: string;
  link: string;
  pubDate: string;
  source: string;
}