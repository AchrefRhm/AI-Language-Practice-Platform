import { useState, useEffect } from 'react';
import { Plus, Trash2, BookOpen, TrendingUp, Star, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, VocabularyWord } from '../lib/supabase';

export default function VocabularyTracker() {
  const { user, profile } = useAuth();
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [newWord, setNewWord] = useState({
    word: '',
    translation: '',
    context: '',
  });

  useEffect(() => {
    loadVocabulary();
  }, []);

  async function loadVocabulary() {
    if (!user) return;

    const { data, error } = await supabase
      .from('vocabulary')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setWords(data);
    }
  }

  async function addWord() {
    if (!user || !newWord.word.trim() || !newWord.translation.trim()) return;

    const { error } = await supabase
      .from('vocabulary')
      .insert({
        user_id: user.id,
        word: newWord.word,
        translation: newWord.translation,
        context: newWord.context,
        language: profile?.target_language || 'Spanish',
      });

    if (!error) {
      loadVocabulary();
      setNewWord({ word: '', translation: '', context: '' });
      setShowAddModal(false);
    }
  }

  async function deleteWord(id: string) {
    const { error } = await supabase
      .from('vocabulary')
      .delete()
      .eq('id', id);

    if (!error) {
      setWords(words.filter(w => w.id !== id));
    }
  }

  async function updateMastery(id: string, newLevel: number) {
    const { error } = await supabase
      .from('vocabulary')
      .update({
        mastery_level: newLevel,
        times_reviewed: supabase.sql`times_reviewed + 1`,
        last_reviewed: new Date().toISOString(),
      })
      .eq('id', id);

    if (!error) {
      loadVocabulary();
    }
  }

  const filteredWords = words.filter(word =>
    word.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
    word.translation.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: words.length,
    mastered: words.filter(w => w.mastery_level >= 4).length,
    learning: words.filter(w => w.mastery_level >= 1 && w.mastery_level < 4).length,
    new: words.filter(w => w.mastery_level === 0).length,
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon={BookOpen} label="Total Words" value={stats.total} color="blue" />
        <StatCard icon={Star} label="Mastered" value={stats.mastered} color="green" />
        <StatCard icon={TrendingUp} label="Learning" value={stats.learning} color="orange" />
        <StatCard icon={Plus} label="New" value={stats.new} color="gray" />
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h2 className="text-2xl font-bold text-gray-800">My Vocabulary</h2>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-green-600 text-white px-4 py-2 rounded-lg hover:from-blue-700 hover:to-green-700 transition-all transform hover:scale-105"
          >
            <Plus className="w-5 h-5" />
            <span>Add Word</span>
          </button>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search vocabulary..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
        </div>

        <div className="space-y-3 max-h-[500px] overflow-y-auto">
          {filteredWords.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <BookOpen className="w-16 h-16 mx-auto mb-3 opacity-50" />
              <p className="text-lg">No vocabulary words yet</p>
              <p className="text-sm">Start building your vocabulary by adding words!</p>
            </div>
          ) : (
            filteredWords.map((word) => (
              <div
                key={word.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all transform hover:scale-[1.01] bg-gradient-to-r from-white to-gray-50"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-xl font-bold text-gray-800">{word.word}</h3>
                      <span className="text-gray-400">→</span>
                      <p className="text-lg text-gray-600">{word.translation}</p>
                    </div>

                    {word.context && (
                      <p className="text-sm text-gray-500 italic mb-3">"{word.context}"</p>
                    )}

                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-500">Mastery:</span>
                      <div className="flex space-x-1">
                        {[1, 2, 3, 4, 5].map((level) => (
                          <button
                            key={level}
                            onClick={() => updateMastery(word.id, level)}
                            className={`w-6 h-6 rounded transition-all transform hover:scale-110 ${
                              level <= word.mastery_level
                                ? 'bg-gradient-to-r from-yellow-400 to-orange-400'
                                : 'bg-gray-200 hover:bg-gray-300'
                            }`}
                          >
                            <Star
                              className={`w-4 h-4 mx-auto ${
                                level <= word.mastery_level ? 'text-white fill-white' : 'text-gray-400'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <span className="text-xs text-gray-500 ml-2">
                        Reviewed {word.times_reviewed} times
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => deleteWord(word.id)}
                    className="text-red-400 hover:text-red-600 transition-colors p-2"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-2xl transform animate-scale-in">
            <h3 className="text-2xl font-bold text-gray-800 mb-4">Add New Word</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Word ({profile?.target_language || 'Target Language'})
                </label>
                <input
                  type="text"
                  value={newWord.word}
                  onChange={(e) => setNewWord({ ...newWord, word: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Hola"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Translation ({profile?.native_language || 'Native Language'})
                </label>
                <input
                  type="text"
                  value={newWord.translation}
                  onChange={(e) => setNewWord({ ...newWord, translation: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Hello"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Context (Optional)
                </label>
                <textarea
                  value={newWord.context}
                  onChange={(e) => setNewWord({ ...newWord, context: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Example sentence..."
                  rows={3}
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={addWord}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-green-600 text-white rounded-lg hover:from-blue-700 hover:to-green-700 transition-all"
                >
                  Add Word
                </button>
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

function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    orange: 'from-orange-500 to-orange-600',
    gray: 'from-gray-500 to-gray-600',
  }[color];

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 transform transition-all hover:scale-105">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{label}</p>
          <p className="text-3xl font-bold text-gray-800">{value}</p>
        </div>
        <div className={`w-12 h-12 bg-gradient-to-br ${colorClasses} rounded-lg flex items-center justify-center`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}
