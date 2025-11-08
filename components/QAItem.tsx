import React from 'react';
import type { QAPair } from '../types';

interface QAItemProps {
  index: number;
  pair: QAPair;
  onAnswerChange: (id: string, newAnswer: string) => void;
}

const QAItem: React.FC<QAItemProps> = ({ index, pair, onAnswerChange }) => {
  const isGenerating = pair.status === 'generating';

  const getBorderColor = () => {
    if (isGenerating) return 'border-sky-600/50 animate-pulse';
    return 'border-slate-700/50 hover:border-slate-600';
  }

  return (
    <div className={`bg-slate-800 p-5 rounded-lg shadow-md border transition-all duration-300 ${getBorderColor()}`}>
      <div className="flex items-start">
        <span className="text-sm font-mono text-sky-400/80 mr-4 pt-1">{index + 1}.</span>
        <div className="flex-1 space-y-3">
          {isGenerating ? (
             <div className="w-full h-6 bg-slate-700 rounded-md animate-pulse"></div>
          ) : (
            <p className="text-slate-300 leading-relaxed">{pair.question}</p>
          )}
          
          <textarea
            value={pair.answer}
            onChange={(e) => onAnswerChange(pair.id, e.target.value)}
            placeholder={isGenerating ? "Generating..." : "Answer"}
            className="w-full p-3 bg-slate-900/70 border border-slate-700 rounded-md text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all duration-200 min-h-[120px] resize-y"
            readOnly={isGenerating}
          />
        </div>
      </div>
    </div>
  );
};

export default React.memo(QAItem);