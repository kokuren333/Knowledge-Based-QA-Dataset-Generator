import React, { useState, useCallback, useRef, useEffect } from 'react';
import type { QAPair } from './types';
import Header from './components/Header';
import ControlPanel from './components/ControlPanel';
import QAList from './components/QAList';
import { generateQAPairBatch } from './services/geminiService';

const App: React.FC = () => {
  const [qaPairs, setQaPairs] = useState<QAPair[]>([]);
  const [knowledgeBase, setKnowledgeBase] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [additionalPrompt, setAdditionalPrompt] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  
  // Generation State
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // Generation Config
  const [targetCount, setTargetCount] = useState(50);
  const [batchSize, setBatchSize] = useState(5);
  const [workerCount, setWorkerCount] = useState(4);

  const generationState = useRef({ activeWorkers: 0 });
  const qaPairsRef = useRef(qaPairs);
  useEffect(() => {
    qaPairsRef.current = qaPairs;
  }, [qaPairs]);

  const manageGeneration = useCallback(async () => {
    if (isPaused || !isGenerating) {
      if (generationState.current.activeWorkers === 0) setIsGenerating(false);
      return;
    }

    const totalPairs = qaPairsRef.current.length;
    const completedPairs = qaPairsRef.current.filter(p => p.status === 'completed').length;
    
    if (completedPairs >= targetCount) {
      setIsGenerating(false);
      return;
    }

    const canStart = workerCount - generationState.current.activeWorkers;
    const needed = targetCount - totalPairs;
    const batchesToStart = Math.min(canStart, Math.ceil(needed / batchSize));

    if (batchesToStart <= 0) {
      if(generationState.current.activeWorkers === 0 && totalPairs > 0 && totalPairs >= targetCount) {
          setIsGenerating(false);
      }
      return;
    }
    
    for (let i = 0; i < batchesToStart; i++) {
      generationState.current.activeWorkers++;
      
      (async () => {
        const currentBatchSize = Math.min(batchSize, targetCount - qaPairsRef.current.length);
        if (currentBatchSize <= 0) {
          generationState.current.activeWorkers--;
          return;
        }

        const placeholderIds: string[] = Array.from({ length: currentBatchSize }, () => crypto.randomUUID());
        setQaPairs(prev => [...prev, ...placeholderIds.map(id => ({ id, question: '', answer: '', status: 'generating' as const }))]);

        try {
          const newPairsData = await generateQAPairBatch(knowledgeBase!, additionalPrompt, currentBatchSize);
          setQaPairs(prev => prev.map(p => {
            const placeholderIndex = placeholderIds.indexOf(p.id);
            if (placeholderIndex > -1 && newPairsData[placeholderIndex]) {
              return { 
                ...p, 
                status: 'completed', 
                question: newPairsData[placeholderIndex].question,
                answer: newPairsData[placeholderIndex].answer,
              };
            }
            return p;
          }));
        } catch (err) {
          console.error("Generation batch failed, removing placeholders and retrying.", err);
          setQaPairs(prev => prev.filter(p => !placeholderIds.includes(p.id)));
        } finally {
          generationState.current.activeWorkers--;
        }
      })();
    }
  }, [workerCount, batchSize, targetCount, knowledgeBase, additionalPrompt, isGenerating, isPaused]);

  useEffect(() => {
    if (isGenerating && !isPaused) {
      manageGeneration();
    }
  }, [isGenerating, isPaused, qaPairs, manageGeneration]);

  const handleStart = () => {
    if (!knowledgeBase) {
      setError("Please upload a knowledge base file first.");
      return;
    }
    setError(null);
    generationState.current.activeWorkers = 0;
    setIsPaused(false);
    setIsGenerating(true);
  };

  const handlePause = () => {
    setIsPaused(true);
  };

  const handleResume = () => {
    setIsPaused(false);
    setIsGenerating(true);
  };
  
  const handleAnswerChange = useCallback((id: string, newAnswer: string) => {
    setQaPairs(prevPairs =>
      prevPairs.map(pair =>
        pair.id === id ? { ...pair, answer: newAnswer } : pair
      )
    );
  }, []);

  const handleDownload = useCallback(() => {
    const completedPairs = qaPairs.filter(p => p.status === 'completed');
    if (completedPairs.length === 0) {
      alert('No completed QA pairs to download.');
      return;
    }
    const shareGptContent = completedPairs.map(pair => JSON.stringify({
      conversations: [
        { from: 'user', value: pair.question },
        { from: 'gpt', value: pair.answer }
      ]
    })).join('\n');

    const blob = new Blob([shareGptContent], { type: 'application/jsonl' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qa_dataset_sharegpt.jsonl';
    document.body.appendChild(a);
a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [qaPairs]);

  const handleKnowledgeFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'text/plain') {
        setError('Invalid file type. Please upload a .txt file.');
        return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setKnowledgeBase(content);
      setError(null);
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleDatasetUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !file.name.endsWith('.jsonl')) {
        setError('Invalid file type. Please upload a .jsonl file.');
        return;
    }

    setIsGenerating(false);
    setIsPaused(true);

    const reader = new FileReader();
    reader.onload = (e) => {
        const content = e.target?.result as string;
        const lines = content.split('\n').filter(line => line.trim() !== '');
        const loadedPairs: QAPair[] = [];
        let failedLines = 0;

        lines.forEach(line => {
            try {
                const parsed = JSON.parse(line);
                if (
                    parsed.conversations &&
                    Array.isArray(parsed.conversations) &&
                    parsed.conversations.length >= 2 &&
                    parsed.conversations[0].from === 'user' &&
                    parsed.conversations[1].from === 'gpt'
                ) {
                    loadedPairs.push({
                        id: crypto.randomUUID(),
                        question: parsed.conversations[0].value,
                        answer: parsed.conversations[1].value,
                        status: 'completed'
                    });
                } else {
                    failedLines++;
                }
            } catch (err) {
                failedLines++;
            }
        });
        
        setQaPairs(loadedPairs);
        setTargetCount(prev => Math.max(prev, loadedPairs.length));
        setError(null);
        if (failedLines > 0) {
            alert(`${loadedPairs.length} pairs loaded successfully. ${failedLines} lines could not be parsed and were skipped.`);
        }
    };
    reader.readAsText(file);
    event.target.value = '';
  };
  
  const handleClear = useCallback(() => {
    if (window.confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
      setIsGenerating(false);
      setIsPaused(true);
      setQaPairs([]);
      setKnowledgeBase(null);
      setFileName(null);
      setAdditionalPrompt('');
      setError(null);
    }
  }, []);

  const completedCount = qaPairs.filter(p => p.status === 'completed').length;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="sticky top-6 bg-slate-800 p-6 rounded-lg shadow-lg">
            <ControlPanel
              onStart={handleStart}
              onPause={handlePause}
              onResume={handleResume}
              onDownload={handleDownload}
              onKnowledgeFileChange={handleKnowledgeFileUpload}
              onDatasetFileChange={handleDatasetUpload}
              onClear={handleClear}
              isGenerating={isGenerating}
              isPaused={isPaused}
              progress={{ current: completedCount, total: targetCount }}
              fileName={fileName}
              additionalPrompt={additionalPrompt}
              onAdditionalPromptChange={e => setAdditionalPrompt(e.target.value)}
              isReadyToGenerate={!!knowledgeBase}
              targetCount={targetCount}
              onTargetCountChange={setTargetCount}
              batchSize={batchSize}
              onBatchSizeChange={setBatchSize}
              workerCount={workerCount}
              onWorkerCountChange={setWorkerCount}
            />
            {error && <div className="mt-4 p-3 bg-red-500/20 text-red-300 border border-red-500/30 rounded-md text-sm">{error}</div>}
          </div>
        </aside>
        <section className="lg:col-span-8 xl:col-span-9">
          <QAList qaPairs={qaPairs} onAnswerChange={handleAnswerChange} />
        </section>
      </main>
    </div>
  );
};

export default App;