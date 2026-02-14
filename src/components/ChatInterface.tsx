import { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, Volume2, Lightbulb, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Message, GrammarCorrection } from '../lib/supabase';

interface ChatInterfaceProps {
  conversationId: string | null;
  onNewConversation: (id: string) => void;
}

export default function ChatInterface({ conversationId, onNewConversation }: ChatInterfaceProps) {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [selectedCorrection, setSelectedCorrection] = useState<GrammarCorrection | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (conversationId) {
      loadMessages();
    }
  }, [conversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = profile?.target_language === 'Spanish' ? 'es-ES' : 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsRecording(false);
      };

      recognitionRef.current.onerror = () => {
        setIsRecording(false);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };
    }
  }, [profile]);

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  async function loadMessages() {
    if (!conversationId) return;

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setMessages(data);
    }
  }

  async function createConversation() {
    if (!user) return null;

    const { data, error } = await supabase
      .from('conversations')
      .insert({
        user_id: user.id,
        title: 'New Conversation',
        language: profile?.target_language || 'Spanish',
      })
      .select()
      .single();

    if (error) throw error;
    return data.id;
  }

  function generateGrammarCorrections(text: string): GrammarCorrection[] {
    const corrections: GrammarCorrection[] = [];

    if (text.toLowerCase().includes('i goes')) {
      corrections.push({
        original: 'i goes',
        corrected: 'I go',
        explanation: 'Use "go" not "goes" with "I"',
        position: text.toLowerCase().indexOf('i goes')
      });
    }

    if (text.match(/\b(dont|doesnt|cant|wont)\b/i)) {
      const match = text.match(/\b(dont|doesnt|cant|wont)\b/i);
      if (match) {
        const corrections_map: Record<string, string> = {
          'dont': "don't",
          'doesnt': "doesn't",
          'cant': "can't",
          'wont': "won't"
        };
        corrections.push({
          original: match[0],
          corrected: corrections_map[match[0].toLowerCase()],
          explanation: 'Add apostrophe for contractions',
          position: match.index || 0
        });
      }
    }

    return corrections;
  }

  function generateAIResponse(userMessage: string): string {
    const responses = [
      `That's interesting! Can you tell me more about that in ${profile?.target_language || 'your target language'}?`,
      `Great! How would you describe that experience?`,
      `Excellent! Let's practice using those words in different contexts.`,
      `I understand. Can you try expressing that thought in a different way?`,
      `Very good! Now, let's work on expanding your vocabulary around this topic.`,
    ];

    return responses[Math.floor(Math.random() * responses.length)];
  }

  async function handleSend() {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setLoading(true);

    try {
      let currentConversationId = conversationId;

      if (!currentConversationId) {
        currentConversationId = await createConversation();
        if (currentConversationId) {
          onNewConversation(currentConversationId);
        }
      }

      if (!currentConversationId) return;

      const grammarCorrections = generateGrammarCorrections(userMessage);

      const { data: userMsg, error: userError } = await supabase
        .from('messages')
        .insert({
          conversation_id: currentConversationId,
          role: 'user',
          content: userMessage,
          grammar_corrections: grammarCorrections,
        })
        .select()
        .single();

      if (userError) throw userError;

      setMessages(prev => [...prev, userMsg]);

      await new Promise(resolve => setTimeout(resolve, 1000));

      const aiResponse = generateAIResponse(userMessage);

      const { data: aiMsg, error: aiError } = await supabase
        .from('messages')
        .insert({
          conversation_id: currentConversationId,
          role: 'assistant',
          content: aiResponse,
        })
        .select()
        .single();

      if (aiError) throw aiError;

      setMessages(prev => [...prev, aiMsg]);

      await supabase
        .from('progress_logs')
        .insert({
          user_id: user!.id,
          activity_type: 'conversation',
          points_earned: 10,
          metadata: { message_length: userMessage.length }
        });

    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setLoading(false);
    }
  }

  function toggleRecording() {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      recognitionRef.current.start();
      setIsRecording(true);
    }
  }

  function speakText(text: string) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = profile?.target_language === 'Spanish' ? 'es-ES' : 'en-US';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-lg overflow-hidden">
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <div className="text-center space-y-3">
              <Lightbulb className="w-16 h-16 mx-auto opacity-50" />
              <p className="text-lg">Start a conversation to practice!</p>
              <p className="text-sm">Try introducing yourself or talking about your day.</p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div key={message.id}>
              <div className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] space-y-2`}>
                  <div
                    className={`rounded-2xl px-5 py-3 ${
                      message.role === 'user'
                        ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white'
                        : 'bg-gray-100 text-gray-800'
                    } transform transition-all hover:scale-[1.02]`}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>

                  {message.role === 'assistant' && (
                    <button
                      onClick={() => speakText(message.content)}
                      className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-700 transition-colors ml-2"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>Listen</span>
                    </button>
                  )}

                  {message.role === 'user' && message.grammar_corrections && message.grammar_corrections.length > 0 && (
                    <div className="ml-2 space-y-1">
                      {message.grammar_corrections.map((correction, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedCorrection(correction)}
                          className="flex items-center space-x-2 text-sm text-orange-600 hover:text-orange-700 bg-orange-50 px-3 py-1 rounded-full transition-colors"
                        >
                          <Lightbulb className="w-3 h-3" />
                          <span>Grammar suggestion</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-gray-200 p-4 bg-gray-50">
        <div className="flex space-x-3">
          <button
            onClick={toggleRecording}
            className={`flex-shrink-0 p-3 rounded-full transition-all transform hover:scale-110 ${
              isRecording
                ? 'bg-red-500 text-white animate-pulse'
                : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
            }`}
          >
            {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder={isRecording ? 'Listening...' : 'Type your message...'}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            disabled={loading || isRecording}
          />

          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="flex-shrink-0 p-3 rounded-full bg-gradient-to-r from-blue-600 to-green-600 text-white hover:from-blue-700 hover:to-green-700 transition-all transform hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>

      {selectedCorrection && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-2xl transform animate-scale-in">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-gray-800">Grammar Correction</h3>
              <button
                onClick={() => setSelectedCorrection(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Original:</p>
                <p className="text-red-600 font-medium line-through">{selectedCorrection.original}</p>
              </div>

              <div>
                <p className="text-sm text-gray-600 mb-1">Corrected:</p>
                <p className="text-green-600 font-medium">{selectedCorrection.corrected}</p>
              </div>

              <div>
                <p className="text-sm text-gray-600 mb-1">Explanation:</p>
                <p className="text-gray-800">{selectedCorrection.explanation}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-scale-in {
          animation: scale-in 0.2s ease-out;
        }
      `}</style>
    </div>
  );
}
