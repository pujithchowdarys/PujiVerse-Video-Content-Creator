
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { AudioPlayable } from '../types';

interface AudioPlayerWithDownloadProps {
  label: string;
  filename: string;
  audioUrl?: string; // For standard audio files (e.g., MP3)
  audioData?: { audioBuffer: AudioBuffer, blob: Blob }; // For raw PCM from Gemini TTS
}

const AudioPlayerWithDownload: React.FC<AudioPlayerWithDownloadProps> = ({
  label,
  filename,
  audioUrl,
  audioData,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioSourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  // Clean up existing audio source node if component re-renders or unmounts
  useEffect(() => {
    return () => {
      if (audioSourceNodeRef.current) {
        audioSourceNodeRef.current.stop();
        audioSourceNodeRef.current.disconnect();
        audioSourceNodeRef.current = null;
      }
    };
  }, []);

  const getAudioContext = useCallback(() => {
    // We create a new AudioContext each time to ensure it's unblocked by browser policies
    // (e.g., must be created/resumed on user interaction) and to manage its lifecycle.
    // FIX: Use standard AudioContext
    const AudioContext = window.AudioContext;
    if (!AudioContext) {
      alert("Web Audio API is not supported in this browser.");
      return null;
    }
    const ctx = new AudioContext();
    ctx.resume(); // Ensure context is running
    return ctx;
  }, []);


  const handlePlayPause = useCallback(async () => {
    if (audioUrl && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    } else if (audioData) {
      const ctx = getAudioContext();
      if (!ctx) return;

      if (isPlaying && audioSourceNodeRef.current) {
        audioSourceNodeRef.current.stop();
        audioSourceNodeRef.current.disconnect();
        audioSourceNodeRef.current = null;
        setIsPlaying(false);
      } else {
        // Stop any currently playing audio from this component
        if (audioSourceNodeRef.current) {
          audioSourceNodeRef.current.stop();
          audioSourceNodeRef.current.disconnect();
          audioSourceNodeRef.current = null;
        }

        const source = ctx.createBufferSource();
        source.buffer = audioData.audioBuffer;
        source.connect(ctx.destination);
        source.start(0);
        source.onended = () => {
          setIsPlaying(false);
          audioSourceNodeRef.current = null;
        };
        audioSourceNodeRef.current = source;
        setIsPlaying(true);
      }
    }
  }, [isPlaying, audioUrl, audioData, getAudioContext]);

  const handleDownload = useCallback(() => {
    let href: string;
    let mimeType: string;

    if (audioData) {
      // For raw PCM, we generated a WAV blob
      href = URL.createObjectURL(audioData.blob);
      mimeType = 'audio/wav';
    } else if (audioUrl) {
      // For standard audio URLs
      href = audioUrl;
      mimeType = 'audio/mpeg'; // Assuming MP3 for generic background music
    } else {
      console.error("No audio data or URL to download.");
      return;
    }

    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(href); // Clean up the object URL
  }, [audioUrl, audioData, filename]);

  const canPlay = (audioUrl || audioData);

  // Manage audio ref for standard audioUrl
  useEffect(() => {
    if (audioRef.current && audioUrl) {
      audioRef.current.onplay = () => setIsPlaying(true);
      audioRef.current.onpause = () => setIsPlaying(false);
      audioRef.current.onended = () => setIsPlaying(false);
      audioRef.current.onerror = (e) => console.error("Audio playback error:", e);
    }
  }, [audioUrl]);

  return (
    <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm border border-gray-200">
      <span className="font-medium text-gray-700">{label}</span>
      <div className="flex items-center space-x-3">
        {canPlay && (
          <button
            onClick={handlePlayPause}
            className="p-2 rounded-full bg-indigo-500 text-white hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            disabled={!canPlay}
          >
            {isPlaying ? (
              <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        )}

        {canPlay && (
          <button
            onClick={handleDownload}
            className="p-2 rounded-full bg-green-500 text-white hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            disabled={!canPlay}
          >
            <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 11.586V3a1 1 0 112 0v8.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        )}
        {/* Hidden audio element for standard URLs if audioUrl is provided */}
        {audioUrl && (
          <audio ref={audioRef} src={audioUrl} className="hidden" onEnded={() => setIsPlaying(false)} />
        )}
      </div>
    </div>
  );
};

export default AudioPlayerWithDownload;
