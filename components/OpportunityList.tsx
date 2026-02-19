import React from 'react';
import { Opportunity } from '../types';
import { TrendingUp, AlertTriangle, CheckCircle, XCircle, Loader2, Moon, Zap, Clock } from 'lucide-react';

interface Props {
  opportunities: Opportunity[];
  loading: boolean;
  onSelect: (opportunity: Opportunity) => void;
}

const OpportunityList: React.FC<Props> = ({ opportunities, loading, onSelect }) => {
  if (loading) {
    return (
      <div className="w-full max-w-4xl mt-12 bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-8 text-center animate-pulse">
        <Loader2 className="w-8 h-8 text-emerald-400 mx-auto animate-spin mb-3" />
        <p className="text-slate-300">Scanning live NSE feeds for high-conviction signals...</p>
      </div>
    );
  }

  // If loading is done but no opportunities found, show the "Quiet Market" state
  if (!loading && opportunities.length === 0) {
    return (
      <div className="w-full max-w-4xl mt-12 animate-fade-in-up">
         <div className="flex items-center mb-6 opacity-50">
          <div className="bg-slate-500/10 p-2 rounded-lg mr-3">
            <TrendingUp className="w-6 h-6 text-slate-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-300">Live Market Scanner</h2>
            <p className="text-sm text-slate-500">Real-time NSE announcements</p>
          </div>
        </div>

        <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-8 text-center flex flex-col items-center">
          <Moon className="w-12 h-12 text-slate-600 mb-4" />
          <h3 className="text-xl font-semibold text-slate-300 mb-2">No "Strong Buy" Signals Found</h3>
          <p className="text-slate-400 max-w-md">
            The market is quiet. No high-conviction events (Splits, Bonus, Major Orders) were detected in the latest NSE feed. 
            The AI is strictly filtering for "Definitely Bull" opportunities only.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mt-12 animate-fade-in-up">
      <div className="flex items-center mb-6">
        <div className="bg-emerald-500/10 p-2 rounded-lg mr-3">
          <TrendingUp className="w-6 h-6 text-emerald-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Live Market Scanner</h2>
          <p className="text-sm text-slate-400">High-conviction NSE opportunities</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {opportunities.map((opp, idx) => (
          <div 
            key={idx} 
            onClick={() => onSelect(opp)}
            className="bg-slate-800/50 backdrop-blur-md border border-slate-700 hover:border-emerald-500/50 hover:bg-slate-800/80 hover:scale-[1.02] cursor-pointer transition-all duration-200 rounded-xl p-5 flex flex-col h-full group"
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-bold text-white text-lg group-hover:text-emerald-400 transition-colors">{opp.symbol}</h3>
                <p className="text-xs text-slate-400 truncate max-w-[150px]">{opp.name}</p>
              </div>
              <div className="px-2 py-1 rounded text-xs font-bold border bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                🚀 STRONG BUY
              </div>
            </div>

            {/* Trigger Event Section */}
            <div className="mb-3 bg-slate-700/30 p-2 rounded border border-slate-600/50 group-hover:border-slate-500/50 transition-colors">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center text-xs text-slate-400">
                  <Zap className="w-3 h-3 mr-1 text-yellow-400" />
                  <span className="uppercase tracking-wide font-semibold">Trigger Event</span>
                </div>
              </div>
              
              <p className="text-sm text-white font-medium leading-tight mb-2">
                {opp.triggerEvent}
              </p>

              <div className="flex items-center text-[10px] text-slate-400 border-t border-slate-600/30 pt-1">
                <Clock className="w-3 h-3 mr-1" />
                <span>{new Date(opp.pubDate).toLocaleString()}</span>
              </div>
            </div>

            <p className="text-sm text-slate-300 mb-4 flex-grow leading-relaxed">
              {opp.reason}
            </p>

            <div className="pt-3 border-t border-slate-700/50 flex items-center justify-between text-xs">
              <span className="text-slate-500">Compliance Status:</span>
              <div className="flex items-center font-medium">
                {opp.halalStatus === 'Compliant' && (
                  <><CheckCircle className="w-3 h-3 text-emerald-400 mr-1" /> <span className="text-emerald-400">Halal</span></>
                )}
                {opp.halalStatus === 'Non-Compliant' && (
                  <><XCircle className="w-3 h-3 text-rose-400 mr-1" /> <span className="text-rose-400">Haram</span></>
                )}
                {(opp.halalStatus === 'Borderline' || opp.halalStatus === 'Unknown') && (
                  <><AlertTriangle className="w-3 h-3 text-amber-400 mr-1" /> <span className="text-amber-400">{opp.halalStatus}</span></>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OpportunityList;