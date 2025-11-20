export enum Sender {
  User = 'user',
  Bot = 'bot',
}

export interface Message {
  id: string;
  text: string;
  sender: Sender;
  timestamp: Date;
  groundingSources?: {
    title: string;
    uri: string;
  }[];
}

export interface StyleOption {
  id: string;
  name: string;
  description: string;
  promptSuffix: string;
  thumbnail: string;
}

export interface DesignState {
  originalImage: string | null; // Base64
  generatedImage: string | null; // Base64
  currentStyle: string | null;
  isGenerating: boolean;
}
