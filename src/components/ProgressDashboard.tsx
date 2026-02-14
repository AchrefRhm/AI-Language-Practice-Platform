import { useState, useEffect } from 'react';
import { TrendingUp, Target, Zap, Calendar, Award, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, ProgressLog } from '../lib/supabase';

export default function ProgressDashboard() {
  const { user, profile } = useAuth();
  const [logs, setLogs] = useState<ProgressLog[]>([]);
  const [stats, setStats] = useState({
    totalPoints: 0,
    thisWeekMinutes: 0,
    thisMonthActivities: 0,
    averageDaily: 0,
  });

  useEffect(() => {
    loadProgressData();
  }, []);

  async function loadProgressData() {
    if (!user) return;

    const { data, error } = await supabase
      .from('progress_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100);

    if (!error && data) {
      setLogs(data);
      calculateStats(data);
    }
  }

  function calculateStats(data: ProgressLog[]) {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const totalPoints = data.reduce((sum, log) => sum + log.points_earned, 0);

    const thisWeekLogs = data.filter(log => new Date(log.created_at) >= weekAgo);
    const thisWeekMinutes = thisWeekLogs.reduce((sum, log) => sum + (log.duration_seconds / 60), 0);

    const thisMonthActivities = data.filter(log => new Date(log.created_at) >= monthAgo).length;

    const averageDaily = Math.round(thisWeekMinutes / 7);

    setStats({
      totalPoints,
      thisWeekMinutes: Math.round(thisWeekMinutes),
      thisMonthActivities,
      averageDaily,
    });
  }

  function getActivityIcon(type: string) {
    switch (type) {
      case 'conversation':
        return '💬';
      case 'exercise':
        return '📝';
      case 'vocabulary':
        return '📚';
      default:
        return '✨';
    }
  }

  function formatDate(dateString: string) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Zap}
          label="Total Points"
          value={stats.totalPoints.toLocaleString()}
          color="from-yellow-500 to-orange-500"
          subtext="All time"
        />
        <StatCard
          icon={Clock}
          label="This Week"
          value={`${stats.thisWeekMinutes}m`}
          color="from-blue-500 to-blue-600"
          subtext="Practice time"
        />
        <StatCard
          icon={Target}
          label="Daily Average"
          value={`${stats.averageDaily}m`}
          color="from-green-500 to-green-600"
          subtext={`Goal: ${profile?.daily_goal || 15}m`}
        />
        <StatCard
          icon={Award}
          label="This Month"
          value={stats.thisMonthActivities}
          color="from-purple-500 to-pink-500"
          subtext="Activities"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800">Weekly Progress</h3>
            <TrendingUp className="w-6 h-6 text-green-600" />
          </div>

          <WeeklyChart logs={logs} />
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800">Streak Calendar</h3>
            <Calendar className="w-6 h-6 text-blue-600" />
          </div>

          <div className="space-y-4">
            <div className="text-center py-6 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg">
              <div className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
                {profile?.streak_days || 0}
              </div>
              <p className="text-gray-600 mt-2">Day Streak</p>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 28 }).map((_, i) => {
                const date = new Date();
                date.setDate(date.getDate() - (27 - i));
                const hasActivity = logs.some(log => {
                  const logDate = new Date(log.created_at).toDateString();
                  return logDate === date.toDateString();
                });

                return (
                  <div
                    key={i}
                    className={`aspect-square rounded ${
                      hasActivity
                        ? 'bg-gradient-to-br from-green-400 to-green-500'
                        : 'bg-gray-100'
                    } transform transition-all hover:scale-110`}
                    title={date.toDateString()}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-6">Recent Activity</h3>

        <div className="space-y-3 max-h-96 overflow-y-auto">
          {logs.slice(0, 20).map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-white rounded-lg border border-gray-100 hover:shadow-md transition-all"
            >
              <div className="flex items-center space-x-4">
                <div className="text-3xl">{getActivityIcon(log.activity_type)}</div>
                <div>
                  <p className="font-medium text-gray-800 capitalize">{log.activity_type}</p>
                  <p className="text-sm text-gray-500">{formatDate(log.created_at)}</p>
                </div>
              </div>

              <div className="text-right">
                <div className="flex items-center space-x-1 text-yellow-600">
                  <Zap className="w-4 h-4" />
                  <span className="font-bold">+{log.points_earned}</span>
                </div>
                {log.duration_seconds > 0 && (
                  <p className="text-sm text-gray-500">{Math.round(log.duration_seconds / 60)}m</p>
                )}
              </div>
            </div>
          ))}

          {logs.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <TrendingUp className="w-16 h-16 mx-auto mb-3 opacity-50" />
              <p className="text-lg">No activity yet</p>
              <p className="text-sm">Start practicing to see your progress!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, subtext }: any) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6 transform transition-all hover:scale-105">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-12 h-12 bg-gradient-to-br ${color} rounded-lg flex items-center justify-center`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
      <p className="text-sm text-gray-600 mb-1">{label}</p>
      <p className="text-3xl font-bold text-gray-800">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{subtext}</p>
    </div>
  );
}

function WeeklyChart({ logs }: { logs: ProgressLog[] }) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date().getDay();

  const weeklyData = days.map((_, dayIndex) => {
    const date = new Date();
    date.setDate(date.getDate() - (today - dayIndex));

    const dayLogs = logs.filter(log => {
      const logDate = new Date(log.created_at);
      return logDate.toDateString() === date.toDateString();
    });

    const minutes = dayLogs.reduce((sum, log) => sum + (log.duration_seconds / 60), 0);
    return Math.round(minutes);
  });

  const maxMinutes = Math.max(...weeklyData, 30);

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between h-48 space-x-2">
        {days.map((day, index) => {
          const minutes = weeklyData[index];
          const height = (minutes / maxMinutes) * 100;

          return (
            <div key={day} className="flex-1 flex flex-col items-center space-y-2">
              <div className="w-full flex items-end justify-center h-40">
                <div
                  className={`w-full rounded-t-lg transition-all duration-500 ${
                    minutes > 0
                      ? 'bg-gradient-to-t from-blue-500 to-green-500'
                      : 'bg-gray-200'
                  }`}
                  style={{ height: `${Math.max(height, 5)}%` }}
                />
              </div>
              <div className="text-center">
                <p className={`text-xs font-medium ${index === today ? 'text-blue-600' : 'text-gray-500'}`}>
                  {day}
                </p>
                <p className="text-xs text-gray-400">{minutes}m</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
