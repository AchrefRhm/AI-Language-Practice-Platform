import { useState } from 'react';
import { MessageCircle, BookOpen, Target, TrendingUp, Settings as SettingsIcon, Sparkles, Plus } from 'lucide-react';
import ChatInterface from './ChatInterface';
import VocabularyTracker from './VocabularyTracker';
import DailyExercises from './DailyExercises';
import ProgressDashboard from './ProgressDashboard';
import Settings from './Settings';
import { useAuth } from '../contexts/AuthContext';

type Tab = 'chat' | 'vocabulary' | 'exercises' | 'progress' | 'settings';

export default function Dashboard() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('chat');
  const [conversationId, setConversationId] = useState<string | null>(null);

  const tabs = [
    { id: 'chat' as Tab, icon: MessageCircle, label: 'Practice' },
    { id: 'vocabulary' as Tab, icon: BookOpen, label: 'Vocabulary' },
    { id: 'exercises' as Tab, icon: Target, label: 'Exercises' },
    { id: 'progress' as Tab, icon: TrendingUp, label: 'Progress' },
    { id: 'settings' as Tab, icon: SettingsIcon, label: 'Settings' },
  ];

  function handleNewConversation(id: string) {
    setConversationId(id);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      <nav className="bg-white shadow-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-green-600 rounded-lg flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
                  LinguaAI
                </h1>
                <p className="text-xs text-gray-500">
                  Learning {profile?.target_language || 'Spanish'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-gray-700">{profile?.display_name}</p>
                <p className="text-xs text-gray-500">{profile?.proficiency_level}</p>
              </div>
              <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-green-100 rounded-full flex items-center justify-center">
                <span className="text-lg font-bold text-blue-600">
                  {profile?.display_name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex space-x-1 overflow-x-auto pb-2 hide-scrollbar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-blue-600 to-green-600 text-white shadow-lg transform scale-105'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'chat' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Conversation Practice</h2>
                <p className="text-gray-600">Practice speaking with your AI language partner</p>
              </div>
              {conversationId && (
                <button
                  onClick={() => setConversationId(null)}
                  className="flex items-center space-x-2 bg-white text-blue-600 border-2 border-blue-600 px-4 py-2 rounded-lg hover:bg-blue-50 transition-all transform hover:scale-105"
                >
                  <Plus className="w-5 h-5" />
                  <span>New Chat</span>
                </button>
              )}
            </div>
            <div className="h-[600px]">
              <ChatInterface
                conversationId={conversationId}
                onNewConversation={handleNewConversation}
              />
            </div>
          </div>
        )}

        {activeTab === 'vocabulary' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Vocabulary Tracker</h2>
              <p className="text-gray-600">Build and master your word collection</p>
            </div>
            <VocabularyTracker />
          </div>
        )}

        {activeTab === 'exercises' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Daily Exercises</h2>
              <p className="text-gray-600">Challenge yourself with daily practice questions</p>
            </div>
            <DailyExercises />
          </div>
        )}

        {activeTab === 'progress' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Your Progress</h2>
              <p className="text-gray-600">Track your learning journey and achievements</p>
            </div>
            <ProgressDashboard />
          </div>
        )}

        {activeTab === 'settings' && <Settings />}
      </main>

      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-gray-600">
            <p className="text-sm">
              Created with passion by <span className="font-semibold text-blue-600">Achref Rhouma</span>
            </p>
            <p className="text-xs mt-1">
              AI-powered language learning platform
            </p>
          </div>
        </div>
      </footer>

      <style>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
