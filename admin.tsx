import React, { useState, useEffect } from 'react';

interface ConceptStat {
  completions: number;
  avgScore: number;
  avgConfidence: number;
  avgAttempts: number;
  needHelpRate: number;
  avgTimeSeconds: number;
}

interface StudentProgress {
  email: string;
  conceptsCompleted: number;
  avgScore: number;
  avgConfidence: number;
  lastActive: string;
}

interface Analytics {
  totalStudents: number;
  totalCompletions: number;
  conceptStats: Record<string, ConceptStat>;
  studentProgress: Record<string, StudentProgress>;
  strugglingConcepts: string[];
}

const conceptNames: Record<string, string> = {
  'stardust-origin': 'You Are Stardust',
  'carbon-creation': 'How Stars Make Carbon',
  'carbon-structure': 'Meet the Carbon Atom',
  'electron-clouds': 'Electrons Are Weird',
  'schrodinger-shapes': 'Schrödinger Shapes',
  'carbon-orbitals': 'Carbon Orbitals',
  'hybridization': 'Hybridization',
  'octet-rule': 'Octet Rule',
  'electronegativity': 'Electronegativity',
  'bond-types': 'Bond Types',
  'vsepr-shapes': 'VSEPR Shapes',
  'water-structure': 'Water Structure'
};

export default function AdminDashboard() {
  const [adminKey, setAdminKey] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/analytics', {
        headers: { 'x-admin-key': adminKey }
      });
      if (!res.ok) throw new Error('Unauthorized');
      const data = await res.json();
      setAnalytics(data);
      setIsAuthenticated(true);
    } catch (e: any) {
      setError(e.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-6 max-w-md w-full">
          <h1 className="text-2xl font-bold mb-4">🔐 Admin Dashboard</h1>
          <p className="text-gray-600 mb-4">Enter your admin key to access analytics</p>
          {error && <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>}
          <input
            type="password"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            placeholder="Admin Key"
            className="w-full p-3 border rounded-lg mb-4"
          />
          <button
            onClick={fetchAnalytics}
            disabled={loading || !adminKey}
            className="w-full bg-purple-500 text-white font-bold py-3 rounded-lg disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Access Dashboard'}
          </button>
        </div>
      </div>
    );
  }

  if (!analytics) return <div className="p-4">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h1 className="text-2xl font-bold text-gray-900">📊 Ky'Orda Analytics Dashboard</h1>
          <p className="text-gray-600">UCSD Beta Test Monitoring</p>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow p-4">
            <div className="text-3xl font-bold text-purple-600">{analytics.totalStudents}</div>
            <div className="text-gray-600">Total Students</div>
          </div>
          <div className="bg-white rounded-xl shadow p-4">
            <div className="text-3xl font-bold text-blue-600">{analytics.totalCompletions}</div>
            <div className="text-gray-600">Concept Completions</div>
          </div>
          <div className="bg-white rounded-xl shadow p-4">
            <div className="text-3xl font-bold text-green-600">
              {analytics.totalStudents > 0 ? Math.round(analytics.totalCompletions / analytics.totalStudents) : 0}
            </div>
            <div className="text-gray-600">Avg Concepts/Student</div>
          </div>
          <div className="bg-white rounded-xl shadow p-4">
            <div className="text-3xl font-bold text-orange-600">{analytics.strugglingConcepts.length}</div>
            <div className="text-gray-600">Struggling Concepts</div>
          </div>
        </div>

        {/* Struggling Concepts Alert */}
        {analytics.strugglingConcepts.length > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
            <h2 className="font-bold text-orange-800 mb-2">⚠️ Concepts Needing Attention</h2>
            <div className="flex flex-wrap gap-2">
              {analytics.strugglingConcepts.map(id => (
                <span key={id} className="bg-orange-200 text-orange-800 px-3 py-1 rounded-full text-sm">
                  {conceptNames[id] || id}
                </span>
              ))}
            </div>
            <p className="text-orange-700 text-sm mt-2">
              These concepts have low scores ({`<`}70%), high help-needed rates ({`>`}30%), or low confidence ({`<`}3).
            </p>
          </div>
        )}

        {/* Concept Performance Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="p-4 border-b">
            <h2 className="text-lg font-bold">📚 Concept Performance</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-3 text-sm font-semibold text-gray-700">Concept</th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">Completions</th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">Avg Score</th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">Avg Confidence</th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">Need Help %</th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">Avg Time</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(analytics.conceptStats).map(([id, stat]) => (
                  <tr key={id} className={`border-t ${analytics.strugglingConcepts.includes(id) ? 'bg-orange-50' : ''}`}>
                    <td className="p-3">
                      <span className="font-medium">{conceptNames[id] || id}</span>
                      {analytics.strugglingConcepts.includes(id) && <span className="ml-2 text-orange-500">⚠️</span>}
                    </td>
                    <td className="p-3 text-center">{stat.completions}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-1 rounded ${stat.avgScore >= 0.8 ? 'bg-green-100 text-green-700' : stat.avgScore >= 0.6 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                        {Math.round(stat.avgScore * 100)}%
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-1 rounded ${stat.avgConfidence >= 4 ? 'bg-green-100 text-green-700' : stat.avgConfidence >= 3 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                        {stat.avgConfidence}/5
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-1 rounded ${stat.needHelpRate <= 0.2 ? 'bg-green-100 text-green-700' : stat.needHelpRate <= 0.4 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                        {Math.round(stat.needHelpRate * 100)}%
                      </span>
                    </td>
                    <td className="p-3 text-center text-gray-600">
                      {Math.round(stat.avgTimeSeconds / 60)}m {stat.avgTimeSeconds % 60}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Student Progress Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="p-4 border-b">
            <h2 className="text-lg font-bold">👨‍🎓 Student Progress</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-3 text-sm font-semibold text-gray-700">Student</th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">Concepts</th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">Avg Score</th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">Avg Confidence</th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">Last Active</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(analytics.studentProgress).map(([id, student]) => (
                  <tr key={id} className="border-t">
                    <td className="p-3 font-medium">{student.email}</td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center">
                        <div className="w-16 h-2 bg-gray-200 rounded-full mr-2">
                          <div 
                            className="h-full bg-purple-500 rounded-full" 
                            style={{ width: `${(student.conceptsCompleted / 12) * 100}%` }}
                          />
                        </div>
                        <span>{student.conceptsCompleted}/12</span>
                      </div>
                    </td>
                    <td className="p-3 text-center">{Math.round(student.avgScore * 100)}%</td>
                    <td className="p-3 text-center">{student.avgConfidence}/5</td>
                    <td className="p-3 text-center text-gray-600 text-sm">
                      {new Date(student.lastActive).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Refresh Button */}
        <div className="text-center">
          <button 
            onClick={fetchAnalytics}
            className="bg-purple-500 text-white px-6 py-2 rounded-lg hover:bg-purple-600"
          >
            🔄 Refresh Data
          </button>
        </div>
      </div>
    </div>
  );
}
