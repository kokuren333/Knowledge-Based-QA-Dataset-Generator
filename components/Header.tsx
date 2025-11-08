import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700/50 sticky top-0 z-10">
      <div className="container mx-auto px-4 lg:px-6 py-4">
        <h1 className="text-2xl font-bold text-sky-400">Knowledge-Based QA Dataset Generator</h1>
        <p className="text-sm text-slate-400 mt-1">
          Generate QA datasets by answering diverse, general-topic questions from the unique perspective of your uploaded knowledge base.
        </p>
      </div>
    </header>
  );
};

export default Header;