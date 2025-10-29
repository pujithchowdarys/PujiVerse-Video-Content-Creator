
export interface ScriptContent {
  title: string;
  intro: string;
  body: string[];
  outro: string;
}

export interface AudioPlayable {
  arrayBuffer: ArrayBuffer;
  duration: number;
}
