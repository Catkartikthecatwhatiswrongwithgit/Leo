
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Message, Emotion, LeoState } from './types';
import Avatar from './components/Avatar';
import ChatBox from './components/ChatBox';
import { chatWithLeo, generateLeoVoice, decodeBase64, decodeAudioData } from './services/geminiService';
import { Send, Settings, Sparkles, Terminal, Info, Globe, Shield } from 'lucide-react';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'leo',
      text: "Yo! I'm Leo. Look, I'm not some basic AI that's going to agree with everything you say. I'm here to talk, maybe debate a little, and help you out when I can. What's on your mind?",
      timestamp: Date.now()
    }
  ]);
  const [input, setInput] = useState('');
  const [leoState, setLeoState] = useState<LeoState>({
    emotion: 'neutral',
    isSpeaking: false,
    isThinking: false,
    voiceStyle: 'neutral'
  });
  const [showSettings, setShowSettings] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);

  // Initialize AudioContext early to reduce latency on first playback
  useEffect(() => {
    const initAudio = () => {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
    };
    window.addEventListener('click', initAudio, { once: true });
    window.addEventListener('touchstart', initAudio, { once: true });
  }, []);

  const handleSend = async (textOverride?: string) => {
    const textToSend = textOverride || input;
    if (!textToSend.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: textToSend,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLeoState(prev => ({ ...prev, isThinking: true, emotion: 'thinking' }));

    try {
      const history = messages
        .slice(-6) // Keep history short for speed
        .map(m => ({
          role: m.role === 'leo' ? 'model' : 'user',
          parts: [{ text: m.text }]
        }));

      const response = await chatWithLeo(textToSend, history);
      const leoText = response.text || "Wait, my brain just stalled. What was that?";
      
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const sources = groundingChunks?.map((chunk: any) => ({
        uri: chunk.web?.uri,
        title: chunk.web?.title
      })).filter((s: any) => s.uri) || [];

      const leoMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'leo',
        text: leoText,
        timestamp: Date.now(),
        sources: sources.length > 0 ? sources : undefined
      };

      setMessages(prev => [...prev, leoMessage]);
      setLeoState(prev => ({ ...prev, isThinking: false, emotion: 'happy' }));

      // Auto-speak the response immediately for a more "alive" feel
      // We don't await this so the UI updates instantly
      speakText(leoText);

    } catch (error) {
      console.error("Leo Chat Error:", error);
      setLeoState(prev => ({ ...prev, isThinking: false, emotion: 'concerned' }));
    }
  };

  const speakText = async (text: string) => {
    // If already speaking, we can choose to stop or skip. Let's just return for now.
    if (leoState.isSpeaking) return;

    try {
      setLeoState(prev => ({ ...prev, isSpeaking: true }));
      
      // Use Charon (Male)
      const base64Audio = await generateLeoVoice(text, 'Charon');
      if (!base64Audio) throw new Error("No audio generated");

      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }

      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const pcmData = decodeBase64(base64Audio);
      const audioBuffer = await decodeAudioData(pcmData, audioContextRef.current);
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => {
        setLeoState(prev => ({ ...prev, isSpeaking: false }));
      };
      source.start();
    } catch (error) {
      console.error("Leo Voice Error:", error);
      setLeoState(prev => ({ ...prev, isSpeaking: false }));
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#1C1C1C] text-[#D3D3D3] selection:bg-[#FF4C4C] selection:text-white">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-[#333] bg-[#1C1C1C] z-10 sticky top-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#8B0000] border border-[#FF4C4C] flex items-center justify-center shadow-[0_0_15px_rgba(255,76,76,0.3)]">
            <Terminal className="text-[#FF4C4C]" size={20} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">LEO</h1>
            <p className="text-[10px] text-[#FFB6C1] uppercase tracking-widest font-bold">Unfiltered & Real</p>
          </div>
        </div>
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 hover:bg-[#333] rounded-full transition-colors text-[#D3D3D3]"
        >
          <Settings size={20} />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* Avatar Sidebar */}
        <div className="flex flex-col items-center justify-center p-6 md:w-80 lg:w-96 border-b md:border-b-0 md:border-r border-[#333] bg-gradient-to-b from-[#1C1C1C] to-[#121212]">
          <Avatar 
            emotion={leoState.emotion} 
            isSpeaking={leoState.isSpeaking} 
            isThinking={leoState.isThinking}
          />
          <div className="mt-8 text-center max-w-xs px-4">
            <h2 className="text-xl font-bold text-white mb-2">Sup?</h2>
            <p className="text-xs text-gray-500 mb-6 italic">"Life is too short for boring conversations. Say something interesting."</p>
            <div className="grid grid-cols-2 gap-3 text-[10px] font-black tracking-tighter uppercase">
              <div className="bg-[#1C1C1C] border border-[#FF4C4C]/30 p-2 rounded flex items-center justify-center gap-2">
                <Shield size={10} className="text-[#FF4C4C]" /> 100% Honest
              </div>
              <div className="bg-[#1C1C1C] border border-[#FF4C4C]/30 p-2 rounded flex items-center justify-center gap-2">
                <Globe size={10} className="text-[#FF4C4C]" /> Live Web
              </div>
            </div>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col h-full bg-[#121212]">
          <ChatBox 
            messages={messages} 
            onSpeak={speakText} 
            onVerify={(t) => handleSend(`Check if that's actually true for me: "${t}"`)} 
          />
          
          {/* Quick Actions */}
          <div className="px-4 py-2 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-hide border-t border-[#222]">
            {['Tell me a hot take', 'Check world news', 'Change my mind about something', 'Recommend a game'].map((hint) => (
              <button
                key={hint}
                onClick={() => setInput(hint)}
                className="text-[10px] font-bold uppercase tracking-wider px-4 py-2 rounded-lg border border-[#333] bg-[#1C1C1C] hover:border-[#FF4C4C] hover:text-[#FF4C4C] transition-all whitespace-nowrap"
              >
                {hint}
              </button>
            ))}
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-[#333] bg-[#1C1C1C]">
            <form 
              onSubmit={(e) => { e.preventDefault(); handleSend(); }}
              className="relative flex items-center"
            >
              <input 
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Say something bold..."
                className="w-full bg-[#141414] border border-[#333] focus:border-[#FF4C4C] rounded-xl px-4 py-4 pr-14 text-sm outline-none transition-all placeholder:text-gray-700 shadow-inner"
              />
              <button 
                type="submit"
                disabled={!input.trim() || leoState.isThinking}
                className="absolute right-2 p-2 bg-[#8B0000] hover:bg-[#FF4C4C] text-white rounded-lg transition-all disabled:opacity-30 disabled:grayscale"
              >
                <Send size={20} />
              </button>
            </form>
          </div>
        </div>

        {/* Settings Sidebar */}
        {showSettings && (
          <div className="absolute inset-y-0 right-0 w-72 bg-[#1C1C1C] border-l border-[#333] z-20 shadow-2xl p-6 animate-in slide-in-from-right duration-300">
            <div className="flex justify-between items-center mb-8">
              <h3 className="font-bold text-lg text-white">Leo's Settings</h3>
              <button onClick={() => setShowSettings(false)} className="text-gray-500 hover:text-white">✕</button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="text-xs uppercase font-bold text-gray-500 mb-3 block">Male Voice</label>
                <div className="grid grid-cols-1 gap-2">
                  <button className="p-2 rounded border border-[#FF4C4C] bg-[#8B0000]/20 text-white text-xs font-bold">
                    Charon (Deep & Human)
                  </button>
                  <button className="p-2 rounded border border-[#333] text-gray-500 text-xs hover:border-gray-500 transition-colors">
                    Fenrir (Gravelly)
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs uppercase font-bold text-gray-500 mb-3 block">Visuals</label>
                <div className="flex items-center justify-between p-3 rounded border border-[#FF4C4C] bg-[#1C1C1C]">
                  <span className="text-sm">Avatar Enabled</span>
                  <div className="w-4 h-4 rounded-full bg-[#FF4C4C] shadow-[0_0_10px_#FF4C4C]"></div>
                </div>
              </div>

              <div className="pt-6 border-t border-[#333]">
                <p className="text-[10px] text-gray-600 leading-relaxed uppercase font-bold tracking-tighter">
                  Leo is a personality. He might argue with you, but it's all in good fun.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
