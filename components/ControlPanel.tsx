import React, { useRef } from 'react';
import { DownloadIcon, UploadIcon, TrashIcon, PlayIcon, PauseIcon } from '../constants';

interface ControlPanelProps {
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onDownload: () => void;
  onKnowledgeFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onDatasetFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
  isGenerating: boolean;
  isPaused: boolean;
  progress: { current: number; total: number };
  fileName: string | null;
  additionalPrompt: string;
  onAdditionalPromptChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  isReadyToGenerate: boolean;
  targetCount: number;
  onTargetCountChange: (value: number) => void;
  batchSize: number;
  onBatchSizeChange: (value: number) => void;
  workerCount: number;
  onWorkerCountChange: (value: number) => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  onStart, onPause, onResume, onDownload, onKnowledgeFileChange, onDatasetFileChange, onClear,
  isGenerating, isPaused, progress, fileName, additionalPrompt,
  onAdditionalPromptChange, isReadyToGenerate, targetCount, onTargetCountChange,
  batchSize, onBatchSizeChange, workerCount, onWorkerCountChange
}) => {
  const knowledgeFileInputRef = useRef<HTMLInputElement>(null);
  const datasetFileInputRef = useRef<HTMLInputElement>(null);
  const baseButtonClasses = "w-full flex items-center justify-center px-4 py-3 text-sm font-semibold rounded-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 disabled:opacity-50 disabled:cursor-not-allowed";

  const completedCount = progress.current;
  const isFinished = completedCount >= progress.total && progress.total > 0;
  
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-slate-200">Controls</h2>
      
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-slate-300 mb-2 block">1. Setup</label>
          <div className="space-y-2">
            <input type="file" ref={knowledgeFileInputRef} onChange={onKnowledgeFileChange} accept=".txt" className="hidden" />
            <button onClick={() => knowledgeFileInputRef.current?.click()} disabled={isGenerating} className={`${baseButtonClasses} bg-slate-700 text-slate-200 hover:bg-slate-600 focus:ring-slate-500`}>
              <UploadIcon className="h-5 w-5 mr-2" />
              {fileName ? 'Change Knowledge...' : 'Upload Knowledge Base (.txt)'}
            </button>
            {fileName && <p className="text-xs text-slate-400 mt-2 truncate">Knowledge: {fileName}</p>}
            
            <input type="file" ref={datasetFileInputRef} onChange={onDatasetFileChange} accept=".jsonl" className="hidden" />
            <button onClick={() => datasetFileInputRef.current?.click()} disabled={isGenerating} className={`${baseButtonClasses} bg-slate-700/70 text-slate-300 hover:bg-slate-600/70 focus:ring-slate-500`}>
              <UploadIcon className="h-5 w-5 mr-2" />
              Upload Dataset (.jsonl)
            </button>
          </div>
        </div>
        
        <div>
            <label htmlFor="target-count" className="text-sm font-medium text-slate-300 mb-2 block">2. Set Target</label>
            <input
                type="number"
                id="target-count"
                value={targetCount}
                onChange={e => onTargetCountChange(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full p-2 bg-slate-900/70 border border-slate-700 rounded-md text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
                disabled={isGenerating && !isPaused}
            />
        </div>
        
        <div className="space-y-3">
          <label htmlFor="worker-count" className="text-sm font-medium text-slate-300 block">3. Configure Generation</label>
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Parallel Workers</span>
              <span>{workerCount}</span>
            </div>
            <input id="worker-count" type="range" min="1" max="32" value={workerCount} onChange={e => onWorkerCountChange(parseInt(e.target.value, 10))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer" disabled={isGenerating} />
          </div>
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Batch Size</span>
              <span>{batchSize}</span>
            </div>
            <input id="batch-size" type="range" min="1" max="10" value={batchSize} onChange={e => onBatchSizeChange(parseInt(e.target.value, 10))} className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer" disabled={isGenerating}/>
          </div>
        </div>

        <div>
            <label htmlFor="additional-prompt" className="text-sm font-medium text-slate-300 mb-2 block">4. Additional Prompt (Optional)</label>
            <textarea id="additional-prompt" value={additionalPrompt} onChange={onAdditionalPromptChange} placeholder="e.g., Answer in a concise and formal tone." className="w-full p-3 bg-slate-900/70 border border-slate-700 rounded-md text-sm min-h-[80px] resize-y" disabled={isGenerating} />
        </div>

        <div>
           <label className="text-sm font-medium text-slate-300 mb-2 block">5. Run</label>
            {!isGenerating && !isPaused && (
              <button onClick={onStart} disabled={!isReadyToGenerate} className={`${baseButtonClasses} bg-sky-500 text-white hover:bg-sky-600 focus:ring-sky-500`}>
                <PlayIcon className="h-5 w-5 mr-2" />
                Start Generation
              </button>
            )}
            {isGenerating && !isPaused && (
                <button onClick={onPause} className={`${baseButtonClasses} bg-amber-500 text-white hover:bg-amber-600 focus:ring-amber-500`}>
                    <PauseIcon className="h-5 w-5 mr-2" />
                    Pause
                </button>
            )}
            {isPaused && (
                <button onClick={onResume} className={`${baseButtonClasses} bg-sky-500 text-white hover:bg-sky-600 focus:ring-sky-500`}>
                    <PlayIcon className="h-5 w-5 mr-2" />
                    Resume
                </button>
            )}
        </div>
      </div>
      
      {(isGenerating || completedCount > 0) && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-slate-400">
            <span>{isFinished ? 'Completed' : isPaused ? 'Paused' : 'Generating...'}</span>
            <span>{completedCount} / {progress.total}</span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-2.5">
            <div className="bg-sky-500 h-2.5 rounded-full transition-all duration-300 ease-in-out" style={{ width: `${(progress.total > 0 ? completedCount / progress.total : 0) * 100}%` }}></div>
          </div>
        </div>
      )}
      
      <div className="pt-6 border-t border-slate-700/50 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <button onClick={onDownload} disabled={isGenerating || completedCount === 0} className={`${baseButtonClasses} bg-slate-700 text-slate-200 hover:bg-slate-600 focus:ring-slate-500`}>
            <DownloadIcon className="h-5 w-5 mr-2" />
            Download
          </button>
          <button onClick={onClear} disabled={isGenerating && !isPaused} className={`${baseButtonClasses} bg-red-600/80 text-white hover:bg-red-700 focus:ring-red-500`}>
              <TrashIcon className="h-5 w-5 mr-2" />
              Clear All
          </button>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;