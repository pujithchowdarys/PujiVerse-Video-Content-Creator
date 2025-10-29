
import React, { useCallback } from 'react';
import { ScriptContent } from '../types';

interface ScriptDisplayProps {
  script: ScriptContent;
}

const ScriptDisplay: React.FC<ScriptDisplayProps> = ({ script }) => {
  const downloadScript = useCallback(() => {
    const scriptText = `
Title: ${script.title}

Introduction:
${script.intro}

Body:
${script.body.map(p => `- ${p}`).join('\n')}

Conclusion:
${script.outro}
    `.trim();
    const blob = new Blob([scriptText], { type: 'text/plain;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = `${script.title.replace(/[^a-zA-Z0-9]/g, '_')}_script.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(href);
  }, [script]);

  return (
    <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 shadow-inner mt-8">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">Generated Script</h2>
      <button
        onClick={downloadScript}
        className="mb-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
      >
        <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v3.586L7.707 9.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 10.586V7z" clipRule="evenodd" />
        </svg>
        Download Script
      </button>

      <h3 className="text-xl font-semibold text-gray-700 mb-2">{script.title}</h3>
      <p className="text-gray-600 mb-4 whitespace-pre-wrap">{script.intro}</p>

      {script.body.map((paragraph, index) => (
        <p key={index} className="text-gray-600 mb-2 whitespace-pre-wrap">{paragraph}</p>
      ))}

      <p className="text-gray-600 font-medium whitespace-pre-wrap mt-4">{script.outro}</p>
    </div>
  );
};

export default ScriptDisplay;
