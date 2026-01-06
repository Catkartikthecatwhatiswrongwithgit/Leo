
export type Emotion = 'neutral' | 'happy' | 'concerned' | 'thinking';

export interface Message {
  id: string;
  role: 'user' | 'leo';
  text: string;
  timestamp: number;
  sources?: { uri: string; title: string }[];
  isSearching?: boolean;
}

export interface LeoState {
  emotion: Emotion;
  isSpeaking: boolean;
  isThinking: boolean;
  voiceStyle: 'calm' | 'upbeat' | 'neutral';
}
