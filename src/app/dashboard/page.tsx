'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Coins,
  TrendingUp,
  Activity,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import type { Run } from '@/lib/supabase';

interface DashboardData {
  runs: Run[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch('/api/runs');
        const result = await response.json();
        setData(result);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-[var(--primary)] mx-auto mb-4" />
          <p className="text-[var(--muted-foreground)]">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const runs = data?.runs || [];
  const completedRuns = runs.filter(r => r.status === 'completed');
  const failedRuns = runs.filter(r => r.status === 'failed');
  const totalTokens = runs.reduce((acc, r) => acc + r.total_tokens, 0);

  // Calculate average scores
  const runsWithScores = completedRuns.filter(r => r.rubric_score);
  const avgScores = runsWithScores.length > 0 ? {
    accuracy: runsWithScores.reduce((acc, r) => acc + ((r.rubric_score as { accuracy: number })?.accuracy || 0), 0) / runsWithScores.length,
    clarity: runsWithScores.reduce((acc, r) => acc + ((r.rubric_score as { clarity: number })?.clarity || 0), 0) / runsWithScores.length,
    completeness: runsWithScores.reduce((acc, r) => acc + ((r.rubric_score as { completeness: number })?.completeness || 0), 0) / runsWithScores.length,
    style: runsWithScores.reduce((acc, r) => acc + ((r.rubric_score as { style: number })?.style || 0), 0) / runsWithScores.length,
  } : null;

  // Chart data
  const scoreChartData = avgScores ? [
    { name: 'Accuracy', score: avgScores.accuracy },
    { name: 'Clarity', score: avgScores.clarity },
    { name: 'Completeness', score: avgScores.completeness },
    { name: 'Style', score: avgScores.style },
  ] : [];

  const statusChartData = [
    { name: 'Completed', value: completedRuns.length, color: 'var(--success)' },
    { name: 'Failed', value: failedRuns.length, color: 'var(--error)' },
    { name: 'Other', value: runs.length - completedRuns.length - failedRuns.length, color: 'var(--warning)' },
  ].filter(d => d.value > 0);

  // Runs over time (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date.toISOString().split('T')[0];
  });

  const runsOverTime = last7Days.map(date => ({
    date: date.slice(5), // MM-DD format
    runs: runs.filter(r => r.created_at.split('T')[0] === date).length,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[var(--foreground)] mb-2">Dashboard</h1>
        <p className="text-[var(--muted-foreground)]">
          Monitor your content generation pipeline performance
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          {
            icon: FileText,
            label: 'Total Runs',
            value: runs.length,
            color: 'text-blue-500',
            bgColor: 'bg-blue-500/10',
          },
          {
            icon: CheckCircle2,
            label: 'Completed',
            value: completedRuns.length,
            color: 'text-green-500',
            bgColor: 'bg-green-500/10',
          },
          {
            icon: Coins,
            label: 'Total Tokens',
            value: totalTokens.toLocaleString(),
            color: 'text-amber-500',
            bgColor: 'bg-amber-500/10',
          },
          {
            icon: TrendingUp,
            label: 'Avg Score',
            value: avgScores 
              ? ((avgScores.accuracy + avgScores.clarity + avgScores.completeness + avgScores.style) / 4).toFixed(1)
              : 'N/A',
            color: 'text-purple-500',
            bgColor: 'bg-purple-500/10',
          },
        ].map((stat, index) => (
          <div 
            key={stat.label}
            className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card)] animate-slide-up"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className={`w-10 h-10 rounded-lg ${stat.bgColor} flex items-center justify-center mb-3`}>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
            <p className="text-2xl font-bold text-[var(--foreground)]">{stat.value}</p>
            <p className="text-sm text-[var(--muted-foreground)]">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Quality Scores Chart */}
        <div className="p-6 rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <h2 className="text-lg font-semibold mb-4 text-[var(--foreground)] flex items-center gap-2">
            <Activity className="w-5 h-5 text-[var(--primary)]" />
            Average Quality Scores
          </h2>
          {scoreChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={scoreChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--muted-foreground)' }} />
                <YAxis domain={[0, 10]} tick={{ fill: 'var(--muted-foreground)' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--card)', 
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="score" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-[var(--muted-foreground)]">
              No data yet. Generate some content first!
            </div>
          )}
        </div>

        {/* Runs Over Time */}
        <div className="p-6 rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <h2 className="text-lg font-semibold mb-4 text-[var(--foreground)] flex items-center gap-2">
            <Clock className="w-5 h-5 text-[var(--primary)]" />
            Runs (Last 7 Days)
          </h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={runsOverTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--muted-foreground)' }} />
              <YAxis tick={{ fill: 'var(--muted-foreground)' }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'var(--card)', 
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                }}
              />
              <Line 
                type="monotone" 
                dataKey="runs" 
                stroke="var(--primary)" 
                strokeWidth={2}
                dot={{ fill: 'var(--primary)' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Status Distribution */}
        <div className="p-6 rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <h2 className="text-lg font-semibold mb-4 text-[var(--foreground)]">Run Status Distribution</h2>
          {statusChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={statusChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-[var(--muted-foreground)]">
              No runs yet
            </div>
          )}
          <div className="flex justify-center gap-4 mt-2">
            {statusChartData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                <span className="text-[var(--muted-foreground)]">{entry.name}: {entry.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Estimated Cost */}
        <div className="p-6 rounded-xl border border-[var(--border)] bg-[var(--card)]">
          <h2 className="text-lg font-semibold mb-4 text-[var(--foreground)]">Cost Estimation</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-[var(--muted-foreground)]">Total Tokens Used</span>
              <span className="font-semibold">{totalTokens.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[var(--muted-foreground)]">Estimated Cost (GPT-4o-mini)</span>
              <span className="font-semibold text-[var(--success)]">
                ${((totalTokens / 1000) * 0.00015).toFixed(4)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[var(--muted-foreground)]">Estimated Cost (GPT-4o)</span>
              <span className="font-semibold text-[var(--warning)]">
                ${((totalTokens / 1000) * 0.005).toFixed(4)}
              </span>
            </div>
            <div className="pt-4 border-t border-[var(--border)]">
              <p className="text-xs text-[var(--muted-foreground)]">
                * Estimates based on current OpenAI pricing. Actual costs may vary.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Runs Table */}
      <div className="p-6 rounded-xl border border-[var(--border)] bg-[var(--card)]">
        <h2 className="text-lg font-semibold mb-4 text-[var(--foreground)]">Recent Runs</h2>
        {runs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  <th className="text-left py-3 px-4 text-sm font-medium text-[var(--muted-foreground)]">Title</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-[var(--muted-foreground)]">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-[var(--muted-foreground)]">Score</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-[var(--muted-foreground)]">Tokens</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-[var(--muted-foreground)]">Created</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-[var(--muted-foreground)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {runs.slice(0, 10).map((run) => {
                  const score = run.rubric_score as { accuracy: number; clarity: number; completeness: number; style: number } | null;
                  const avgScore = score 
                    ? ((score.accuracy + score.clarity + score.completeness + score.style) / 4).toFixed(1)
                    : '-';
                  
                  return (
                    <tr key={run.id} className="border-b border-[var(--border)] hover:bg-[var(--muted)]/50">
                      <td className="py-3 px-4">
                        <span className="font-medium text-[var(--foreground)]">
                          {run.prd_title.length > 40 ? run.prd_title.slice(0, 40) + '...' : run.prd_title}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          run.status === 'completed' 
                            ? 'bg-[var(--success)]/10 text-[var(--success)]' 
                            : run.status === 'failed'
                            ? 'bg-[var(--error)]/10 text-[var(--error)]'
                            : 'bg-[var(--warning)]/10 text-[var(--warning)]'
                        }`}>
                          {run.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[var(--foreground)]">{avgScore}</td>
                      <td className="py-3 px-4 text-[var(--muted-foreground)]">{run.total_tokens.toLocaleString()}</td>
                      <td className="py-3 px-4 text-[var(--muted-foreground)] text-sm">
                        {new Date(run.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link 
                          href={`/timeline/${run.id}`}
                          className="inline-flex items-center gap-1 text-[var(--primary)] hover:text-[var(--accent)] transition-colors text-sm"
                        >
                          View
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-[var(--muted-foreground)]">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No runs yet. Generate your first blog post!</p>
            <Link 
              href="/"
              className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg gradient-bg text-white"
            >
              Get Started
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

