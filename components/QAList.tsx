import React from 'react';
import type { QAPair } from '../types';
import QAItem from './QAItem';
import { BrainCircuitIcon } from '../constants';

interface QAListProps {
  qaPairs: QAPair[];
  onAnswerChange: (id: string, newAnswer: string) => void;
}

const QAList: React.FC<QAListProps> = ({ qaPairs, onAnswerChange }) => {
  if (qaPairs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center text-slate-500 h-96 rounded-lg bg-slate-800/50 border-2 border-dashed border-slate-700">
        <BrainCircuitIcon className="h-12 w-12 mb-4" />
        <h3 className="text-lg font-semibold text-slate-400">Ready to Generate</h3>
        <p className="max-w-xs">Your generated question-answer pairs will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {qaPairs.map((pair, index) => (
        <QAItem
          key={pair.id}
          index={index}
          pair={pair}
          onAnswerChange={onAnswerChange}
        />
      ))}
    </div>
  );
};

export default QAList;