
import React, { useState, useCallback, useEffect, useRef } from 'react';
import Header from './components/Header';
import ScriptGeneratorForm from './components/ScriptGeneratorForm';
import ScriptDisplay from './components/ScriptDisplay';
import AudioPlayerWithDownload from './components/AudioPlayerWithDownload';
import { ScriptContent } from './types';
import { generateScript, generateVoiceover } from './services/geminiService';
import { BACKGROUND_MUSIC_URL } from './constants';

function App() {
  const [topic, setTopic] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [script, setScript] = useState<ScriptContent | null>(null);
  const [voiceoverAudioData, setVoiceoverAudioData] = useState<{ audioBuffer: AudioBuffer, blob: Blob } | null>(null);
  const [backgroundMusicUrl, setBackgroundMusicUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Ref to hold the API key selection state, for Veo models, but good practice for any API key usage.
  const hasApiKeySelected = useRef(false);

  // Function to ensure API key is selected, as per Veo model guidelines (applying generally)
  const ensureApiKey = useCallback(async () => {
    if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
      const selected = await window.aistudio.hasSelectedApiKey();
      if (!selected) {
        if (typeof window.aistudio.openSelectKey === 'function') {
          await window.aistudio.openSelectKey();
          // Assume success after openSelectKey is called, due to race condition.
          hasApiKeySelected.current = true;
          return true;
        } else {
          setError("API key selection not available. Please ensure your environment supports it.");
          return false;
        }
      }
      hasApiKeySelected.current = true;
      return true;
    }
    // If aistudio is not available, assume API_KEY is set via environment variable
    // for this general case.
    if (!process.env.API_KEY) {
      setError("API_KEY environment variable is not set. Please configure it.");
      return false;
    }
    hasApiKeySelected.current = true;
    return true;
  }, []);

  const handleGenerate = useCallback(async (newTopic: string, newCategory: string) => {
    setLoading(true);
    setError(null);
    setScript(null);
    setVoiceoverAudioData(null);
    setBackgroundMusicUrl('');
    setTopic(newTopic);
    setSelectedCategory(newCategory);

    try {
      const isKeyReady = await ensureApiKey();
      if (!isKeyReady) {
        setLoading(false);
        return;
      }

      // 1. Generate Script
      const generatedScript = await generateScript(newTopic, newCategory);
      setScript(generatedScript);

      // 2. Generate Voiceover
      // Concatenate script parts for voiceover
      const scriptTextForVoiceover = `${generatedScript.intro}\n\n${generatedScript.body.join('\n\n')}\n\n${generatedScript.outro}`;
      const voiceoverResult = await generateVoiceover(scriptTextForVoiceover);
      setVoiceoverAudioData(voiceoverResult);

      // 3. Set Background Music (placeholder for now)
      setBackgroundMusicUrl(BACKGROUND_MUSIC_URL);

    } catch (err: any) {
      console.error("Generation failed:", err);
      if (err.message.includes("Requested entity was not found.")) {
        setError("API key issue: 'Requested entity was not found.'. Please re-select your API key.");
        hasApiKeySelected.current = false; // Reset key selection state
        if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
          await window.aistudio.openSelectKey(); // Prompt user to re-select
        }
      } else {
        setError(err.message || "An unexpected error occurred during generation.");
      }
    } finally {
      setLoading(false);
    }
  }, [ensureApiKey]);

  return (
    <div className="flex flex-col min-h-screen items-center justify-start py-8">
      <Header />

      <div className="w-full max-w-2xl px-4 md:px-0">
        <ScriptGeneratorForm onGenerate={handleGenerate} loading={loading} />

        {error && (
          <div className="mt-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-md text-sm" role="alert">
            <p className="font-bold">Error:</p>
            <p>{error}</p>
            {error.includes("API key issue") && (
              <p className="mt-2 text-xs">
                Please visit <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="underline text-blue-700 hover:text-blue-900">ai.google.dev/gemini-api/docs/billing</a> for more information on API key and billing.
              </p>
            )}
          </div>
        )}

        {loading && (
          <div className="mt-8 text-center text-indigo-700 text-lg flex flex-col items-center">
            <svg className="animate-bounce h-12 w-12 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            <p className="mt-3 font-semibold">Generating your YouTube content...</p>
            <p className="text-sm text-gray-500">This might take a moment as we craft the script and voiceover.</p>
          </div>
        )}

        {script && (
          <div className="mt-8">
            <ScriptDisplay script={script} />
            <div className="mt-6 space-y-4">
              <AudioPlayerWithDownload
                label="Voiceover Audio"
                filename={`${script.title.replace(/[^a-zA-Z0-9]/g, '_')}_voiceover.wav`}
                audioData={voiceoverAudioData}
              />
              <AudioPlayerWithDownload
                label="Background Music"
                filename="background_music.mp3"
                audioUrl={backgroundMusicUrl}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
