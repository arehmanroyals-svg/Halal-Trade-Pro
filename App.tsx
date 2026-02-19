import React, { useState, useCallback, useEffect } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { searchStocks, analyzeStock, analyzeMarketOpportunities } from './services/geminiService';
import { fetchMarketNews } from './services/rssService';
import { StockMatch, StockAnalysis, Opportunity } from './types';
import AnalysisDashboard from './components/AnalysisDashboard';
import OpportunityList from './components/OpportunityList';

function App() {
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<StockMatch[]>([]);
  const [selectedStock, setSelectedStock] = useState<StockMatch | null>(null);
  const [analysis, setAnalysis] = useState<StockAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string>(''); // 'searching' | 'analyzing'
  const [error, setError] = useState<string | null>(null);
  
  // Market Scanner State
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [scanning, setScanning] = useState(false);

  // Initial Scan on Load
  useEffect(() => {
    const scanMarket = async () => {
      setScanning(true);
      try {
        const feedItems = await fetchMarketNews();
        if (feedItems.length > 0) {
          const scannerResults = await analyzeMarketOpportunities(feedItems);
          setOpportunities(scannerResults);
        }
      } catch (e) {
        console.error("Scanner failed", e);
      } finally {
        setScanning(false);
      }
    };
    
    scanMarket();
  }, []);

  const handleSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setLoadingStep('searching');
    setError(null);
    setMatches([]);
    setSelectedStock(null);
    setAnalysis(null);

    try {
      const results = await searchStocks(query);
      if (results.length === 0) {
        setError('No stocks found. Please try a different name or ticker.');
      } else {
        setMatches(results);
      }
    } catch (err) {
      setError('Failed to search stocks. Please try again.');
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  }, [query]);

  const handleSelectStock = useCallback(async (stock: StockMatch) => {
    setSelectedStock(stock);
    setLoading(true);
    setLoadingStep('analyzing');
    setError(null);

    try {
      const result = await analyzeStock(stock);
      setAnalysis(result);
    } catch (err) {
      setError('Analysis failed. The AI service might be busy or the stock data is unavailable.');
      setSelectedStock(null); // Reset selection on error so user can pick again
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  }, []);

  const handleSelectOpportunity = useCallback((opp: Opportunity) => {
    // Construct a StockMatch object from the Opportunity
    const stockMatch: StockMatch = {
      name: opp.name,
      ticker: opp.symbol,
      exchange: 'NSE', // Scanner is specific to Indian Markets (NSE)
      region: 'IN'
    };
    // Reuse the existing analysis flow
    handleSelectStock(stockMatch);
  }, [handleSelectStock]);

  const handleBack = useCallback(() => {
    setAnalysis(null);
    setSelectedStock(null);
    setMatches([]);
    setQuery('');
    setError(null);
  }, []);

  // View: Dashboard
  if (analysis) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 md:p-8">
        <AnalysisDashboard data={analysis} onBack={handleBack} />
      </div>
    );
  }

  // View: Landing / Search / Loading
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex flex-col items-center justify-start p-4 pt-20 md:pt-32">
      
      {/* Hero Section */}
      <div className="w-full max-w-2xl text-center mb-10">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
          Halal<span className="text-emerald-400">Trade</span> Analyst
        </h1>
        <p className="text-slate-300 text-lg max-w-xl mx-auto">
          Professional Shariah compliance screening and AI-powered financial analysis for US and Indian markets.
        </p>
      </div>

      {/* Search Input */}
      {!selectedStock && (
        <div className="w-full max-w-md relative z-10">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter symbol or company (e.g., AAPL, RELIANCE)"
              className="w-full h-14 pl-12 pr-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white/20 transition-all text-lg"
              disabled={loading}
            />
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <button 
              type="submit" 
              disabled={loading || !query.trim()}
              className="absolute right-2 top-2 bottom-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Analyze
            </button>
          </form>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="mt-8 flex flex-col items-center text-slate-300 animate-fade-in">
          <Loader2 className="w-10 h-10 animate-spin text-emerald-400 mb-4" />
          <p className="text-lg font-medium">
            {loadingStep === 'searching' ? 'Searching markets...' : `Analyzing ${selectedStock?.ticker}...`}
          </p>
          {loadingStep === 'analyzing' && (
            <p className="text-sm text-slate-500 mt-2">Checking fundamentals, Shariah compliance, and news...</p>
          )}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mt-8 bg-rose-500/10 border border-rose-500/50 text-rose-200 px-6 py-4 rounded-lg max-w-md text-center">
          {error}
        </div>
      )}

      {/* Stock Selection List */}
      {!loading && !analysis && matches.length > 0 && (
        <div className="mt-8 w-full max-w-xl bg-white rounded-2xl overflow-hidden shadow-2xl animate-fade-in-up">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Select a stock</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {matches.map((stock) => (
              <button
                key={`${stock.ticker}-${stock.exchange}`}
                onClick={() => handleSelectStock(stock)}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors text-left group"
              >
                <div>
                  <div className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">{stock.ticker}</div>
                  <div className="text-sm text-slate-500">{stock.name}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded inline-block">
                    {stock.exchange}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {stock.region === 'US' ? '🇺🇸 US' : '🇮🇳 IN'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* Live Market Scanner - Only show when not searching or viewing analysis */}
      {!selectedStock && !loading && matches.length === 0 && (
         <OpportunityList opportunities={opportunities} loading={scanning} onSelect={handleSelectOpportunity} />
      )}

      {/* Footer */}
      {!analysis && !loading && matches.length === 0 && (
         <div className="mt-20 text-slate-500 text-xs text-center max-w-md px-4 pb-6">
           Uses Gemini AI & Google Search grounding. Not financial advice. <br/>
           Data may be delayed or approximated.
         </div>
      )}
    </div>
  );
}

export default App;