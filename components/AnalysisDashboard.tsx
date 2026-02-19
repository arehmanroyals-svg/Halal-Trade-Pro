import React from 'react';
import { StockAnalysis, HalalStatus, MarketBias } from '../types';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Activity,
  DollarSign,
  Globe,
  Newspaper,
  BookOpen,
  Link as LinkIcon
} from 'lucide-react';

interface Props {
  data: StockAnalysis;
  onBack: () => void;
}

const HalalBadge = ({ status }: { status: HalalStatus }) => {
  const styles = {
    'Compliant': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'Non-Compliant': 'bg-rose-100 text-rose-800 border-rose-200',
    'Borderline': 'bg-amber-100 text-amber-800 border-amber-200',
  };

  const icons = {
    'Compliant': <CheckCircle className="w-5 h-5 mr-2" />,
    'Non-Compliant': <XCircle className="w-5 h-5 mr-2" />,
    'Borderline': <AlertTriangle className="w-5 h-5 mr-2" />,
  };

  return (
    <div className={`flex items-center px-4 py-3 rounded-lg border ${styles[status]} font-medium`}>
      {icons[status]}
      <span>{status === 'Compliant' ? 'Halal Compliant' : status}</span>
    </div>
  );
};

const MarketBiasBadge = ({ bias, confidence }: { bias: MarketBias, confidence: string }) => {
  const colors = {
    'Positive': 'text-emerald-600',
    'Negative': 'text-rose-600',
    'Neutral': 'text-gray-600',
  };

  const icons = {
    'Positive': <TrendingUp className="w-6 h-6 mr-2" />,
    'Negative': <TrendingDown className="w-6 h-6 mr-2" />,
    'Neutral': <Minus className="w-6 h-6 mr-2" />,
  };

  return (
    <div className="flex flex-col">
      <div className={`flex items-center text-lg font-bold ${colors[bias]}`}>
        {icons[bias]}
        {bias}
      </div>
      <span className="text-xs text-slate-500 uppercase tracking-wide font-semibold mt-1">
        Confidence: {confidence}
      </span>
    </div>
  );
};

const SectionCard = ({ title, icon, children, className = '' }: { title: string, icon: React.ReactNode, children?: React.ReactNode, className?: string }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-slate-200 p-6 ${className}`}>
    <div className="flex items-center mb-4 text-slate-800">
      <div className="p-2 bg-slate-100 rounded-lg mr-3 text-slate-600">
        {icon}
      </div>
      <h3 className="text-lg font-bold">{title}</h3>
    </div>
    {children}
  </div>
);

const AnalysisDashboard: React.FC<Props> = ({ data, onBack }) => {
  return (
    <div className="max-w-5xl mx-auto pb-20">
      {/* Header */}
      <div className="mb-8">
        <button 
          onClick={onBack}
          className="text-sm text-slate-500 hover:text-slate-800 mb-4 flex items-center transition-colors"
        >
          ← Search another stock
        </button>
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{data.company}</h1>
            <div className="flex items-center mt-2 text-slate-500 space-x-3">
              <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-sm text-slate-700">{data.ticker}</span>
              <span>•</span>
              <span>{data.exchange}</span>
              <span>•</span>
              <span>{data.sector}</span>
              {data.price && (
                 <>
                   <span>•</span>
                   <span className="font-semibold text-slate-900">{data.price}</span>
                 </>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-sm text-slate-500 mb-1">Final Rating</span>
            <span className={`text-xl font-bold px-3 py-1 rounded-full border ${
              data.finalRating.includes('Positive') ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
              data.finalRating.includes('Negative') ? 'bg-rose-50 text-rose-700 border-rose-200' :
              'bg-gray-50 text-gray-700 border-gray-200'
            }`}>
              {data.finalRating}
            </span>
          </div>
        </div>
      </div>

      {/* Top Cards: Halal & Market Bias */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Shariah Compliance</h3>
          <HalalBadge status={data.halalAnalysis.status} />
          <p className="mt-4 text-slate-600 text-sm leading-relaxed border-t border-slate-100 pt-3">
            {data.halalAnalysis.reasoning}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
            <div className="bg-slate-50 p-2 rounded">
              <span className="block text-slate-500 mb-1">Business</span>
              <span className="font-medium text-slate-800">{data.halalAnalysis.businessCheck}</span>
            </div>
            <div className="bg-slate-50 p-2 rounded">
              <span className="block text-slate-500 mb-1">Financial Ratio</span>
              <span className="font-medium text-slate-800">{data.halalAnalysis.financialRatioCheck}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Next Day Bias</h3>
          <MarketBiasBadge bias={data.marketDirection.bias} confidence={data.marketDirection.confidence} />
          <p className="mt-4 text-slate-600 text-sm leading-relaxed border-t border-slate-100 pt-3">
            {data.marketDirection.rationale}
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Fundamentals */}
        <SectionCard title="Fundamental Analysis" icon={<DollarSign className="w-5 h-5"/>}>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-xs text-slate-500">Revenue Growth</div>
                <div className="font-semibold text-slate-800">{data.fundamentals.revenueGrowth}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-xs text-slate-500">Net Profit Trend</div>
                <div className="font-semibold text-slate-800">{data.fundamentals.netProfitTrend}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-xs text-slate-500">Debt-to-Equity</div>
                <div className="font-semibold text-slate-800">{data.fundamentals.debtToEquity}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <div className="text-xs text-slate-500">Cash Flow</div>
                <div className="font-semibold text-slate-800">{data.fundamentals.cashFlow}</div>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Technicals */}
        <SectionCard title="Technical Indicators" icon={<Activity className="w-5 h-5"/>}>
          <ul className="space-y-3 text-sm text-slate-700">
            <li className="flex justify-between border-b border-slate-100 pb-2 last:border-0">
              <span className="text-slate-500">Trend (Short-term)</span>
              <span className="font-medium">{data.technicals.trend}</span>
            </li>
            <li className="flex justify-between border-b border-slate-100 pb-2 last:border-0">
              <span className="text-slate-500">RSI Status</span>
              <span className="font-medium">{data.technicals.rsi}</span>
            </li>
            <li className="flex justify-between border-b border-slate-100 pb-2 last:border-0">
              <span className="text-slate-500">Moving Avgs (20/50)</span>
              <span className="font-medium text-right max-w-[60%]">{data.technicals.movingAverages}</span>
            </li>
            <li className="flex justify-between border-b border-slate-100 pb-2 last:border-0">
              <span className="text-slate-500">Key Levels</span>
              <span className="font-medium text-right max-w-[60%]">{data.technicals.supportResistance}</span>
            </li>
          </ul>
        </SectionCard>

        {/* News & Sector */}
        <SectionCard title="News & Sector Context" icon={<Newspaper className="w-5 h-5"/>} className="md:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h4 className="font-semibold text-slate-800 mb-2 flex items-center">
                <Globe className="w-4 h-4 mr-2 text-slate-400"/> Sector Outlook
              </h4>
              <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                {data.sectorAnalysis}
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-800 mb-2 flex items-center">
                <span className={`w-2 h-2 rounded-full mr-2 ${
                  data.newsSentiment === 'Positive' ? 'bg-emerald-500' :
                  data.newsSentiment === 'Negative' ? 'bg-rose-500' : 'bg-gray-500'
                }`}></span>
                News Sentiment: {data.newsSentiment}
              </h4>
              <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                {data.newsSummary}
              </p>
            </div>
          </div>
        </SectionCard>

         {/* Summary */}
         <SectionCard title="Analysis Summary" icon={<BookOpen className="w-5 h-5"/>} className="md:col-span-2 bg-slate-50 border-slate-300">
           <p className="text-slate-800 leading-relaxed">
             {data.ratingSummary}
           </p>
        </SectionCard>

        {/* Sources */}
        {data.sources && data.sources.length > 0 && (
          <div className="md:col-span-2 mt-4 pt-4 border-t border-slate-200">
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center">
              <LinkIcon className="w-3 h-3 mr-1" /> Sources
            </h4>
            <div className="flex flex-wrap gap-2">
              {data.sources.map((source, index) => (
                <a 
                  key={index} 
                  href={source.uri} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded border border-emerald-100 transition-colors truncate max-w-xs block"
                  title={source.title}
                >
                  {source.title || new URL(source.uri).hostname}
                </a>
              ))}
            </div>
          </div>
        )}

      </div>
      
      <div className="mt-8 text-center text-xs text-slate-400">
        <p>Disclaimer: This analysis is generated by AI for informational purposes only. It does not constitute financial or religious advice. Please consult a qualified advisor.</p>
      </div>
    </div>
  );
};

export default AnalysisDashboard;