
import React, { useState, useCallback } from 'react';
import CategorySelector from './CategorySelector';

interface ScriptGeneratorFormProps {
  onGenerate: (topic: string, category: string) => void;
  loading: boolean;
}

const ScriptGeneratorForm: React.FC<ScriptGeneratorFormProps> = ({ onGenerate, loading }) => {
  const [topic, setTopic] = useState<string>('');
  const [category, setCategory] = useState<string>('');

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (topic && category) {
      onGenerate(topic, category);
    } else {
      alert('Please enter a topic and select a category.');
    }
  }, [topic, category, onGenerate]);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="topic" className="block text-sm font-medium text-gray-700 mb-1">
          Video Topic
        </label>
        <input
          type="text"
          id="topic"
          name="topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., 'The Future of AI in Education'"
          required
          disabled={loading}
          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
        />
      </div>

      <CategorySelector
        selectedCategory={category}
        onCategoryChange={setCategory}
        disabled={loading}
      />

      <button
        type="submit"
        disabled={loading || !topic || !category}
        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? (
          <div className="flex items-center">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Generating...
          </div>
        ) : (
          'Generate Script & Voiceover'
        )}
      </button>
    </form>
  );
};

export default ScriptGeneratorForm;
