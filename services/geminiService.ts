
import { GoogleGenAI, Modality, Type, GenerateContentResponse } from "@google/genai";
import { ScriptContent, AudioPlayable } from '../types';

// Utility functions for audio decoding (from Gemini API guidance)
function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Utility to create a WAV blob from AudioBuffer for download
function createWavBlob(audioBuffer: AudioBuffer): Blob {
    const numOfChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16; // Bits per sample

    let offset = 0;
    const dataLength = audioBuffer.length * numOfChannels * (bitDepth / 8);
    const buffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(buffer);

    // RIFF identifier 'RIFF'
    writeString(view, offset, 'RIFF'); offset += 4;
    // file length
    view.setUint32(offset, 36 + dataLength, true); offset += 4;
    // RIFF type 'WAVE'
    writeString(view, offset, 'WAVE'); offset += 4;

    // format chunk identifier 'fmt '
    writeString(view, offset, 'fmt '); offset += 4;
    // format chunk length
    view.setUint32(offset, 16, true); offset += 4;
    // sample format (1 == PCM)
    view.setUint16(offset, format, true); offset += 2;
    // number of channels
    view.setUint16(offset, numOfChannels, true); offset += 2;
    // sample rate
    view.setUint32(offset, sampleRate, true); offset += 4;
    // byte rate (sample rate * block align)
    view.setUint32(offset, sampleRate * numOfChannels * (bitDepth / 8), true); offset += 4;
    // block align (num channels * bytes per sample)
    view.setUint16(offset, numOfChannels * (bitDepth / 8), true); offset += 2;
    // bits per sample
    view.setUint16(offset, bitDepth, true); offset += 2;

    // data chunk identifier 'data'
    writeString(view, offset, 'data'); offset += 4;
    // data chunk length
    view.setUint32(offset, dataLength, true); offset += 4;

    // write the PCM samples
    const channels = [];
    for (let i = 0; i < numOfChannels; i++) {
        channels.push(audioBuffer.getChannelData(i));
    }

    let sampleIndex = 0;
    while (sampleIndex < audioBuffer.length) {
        for (let i = 0; i < numOfChannels; i++) {
            let sample = Math.max(-1, Math.min(1, channels[i][sampleIndex]));
            sample = (sample < 0 ? sample * 0x8000 : sample * 0x7FFF); // Convert to 16-bit signed int
            view.setInt16(offset, sample, true);
            offset += 2;
        }
        sampleIndex++;
    }

    return new Blob([buffer], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, s: string) {
    for (let i = 0; i < s.length; i++) {
        view.setUint8(offset + i, s.charCodeAt(i));
    }
}

let audioContext: AudioContext | null = null;
const getAudioContext = () => {
  if (!audioContext) {
    // FIX: Use standard AudioContext
    audioContext = new AudioContext({ sampleRate: 24000 });
  }
  return audioContext;
};

export const generateScript = async (topic: string, category: string): Promise<ScriptContent> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Generate a detailed YouTube video script for the topic "${topic}" within the category "${category}".
  The script should be structured as a JSON object with the following fields:
  {
    "title": "A compelling video title",
    "intro": "A concise and engaging introduction.",
    "body": [
      "First main point or scene description.",
      "Second main point or scene description.",
      "Third main point or scene description."
    ],
    "outro": "A clear call to action or concluding remarks."
  }
  Ensure the script is engaging and suitable for a YouTube audience. The body should contain at least 3 distinct paragraphs or sections.`;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-pro', // Using a pro model for complex text tasks
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "The video title" },
            intro: { type: Type.STRING, description: "Introduction to the video" },
            body: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Main body paragraphs/sections of the script",
            },
            outro: { type: Type.STRING, description: "Conclusion and call to action" },
          },
          required: ["title", "intro", "body", "outro"],
          propertyOrdering: ["title", "intro", "body", "outro"],
        },
        temperature: 0.9,
        topP: 0.95,
        topK: 64,
      },
    });

    const jsonString = response.text.trim();
    // Validate if it's a JSON string and parse
    try {
      const script = JSON.parse(jsonString) as ScriptContent;
      if (!script.title || !script.intro || !Array.isArray(script.body) || !script.outro) {
        throw new Error("Invalid script structure returned from API.");
      }
      return script;
    } catch (parseError) {
      console.error("Failed to parse JSON script:", jsonString, parseError);
      throw new Error(`Invalid JSON response from model. Raw output: ${jsonString}`);
    }

  } catch (error) {
    console.error("Error generating script:", error);
    throw new Error(`Failed to generate script: ${(error as Error).message}`);
  }
};

export const generateVoiceover = async (scriptText: string): Promise<{ audioBuffer: AudioBuffer, blob: Blob }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const ctx = getAudioContext();

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: scriptText }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // A friendly voice
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      throw new Error("No audio data received from voiceover generation.");
    }

    const audioBytes = decode(base64Audio);
    const audioBuffer = await decodeAudioData(
      audioBytes,
      ctx,
      24000, // Sample rate as per Gemini TTS output
      1,     // Mono channel as per Gemini TTS output
    );

    const wavBlob = createWavBlob(audioBuffer);

    return { audioBuffer, blob: wavBlob };

  } catch (error) {
    console.error("Error generating voiceover:", error);
    throw new Error(`Failed to generate voiceover: ${(error as Error).message}`);
  }
};

export { decodeAudioData, createWavBlob, decode }; // Export for potential external use or testing
