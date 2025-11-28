'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  PenTool,
  CheckCircle,
  Paintbrush,
  Star,
  Clock,
  Coins,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';
import type { Run, AgentLog } from '@/lib/supabase';

interface RunData {
  run: Run;
  logs: AgentLog[];
}

const agentConfig = {
  researcher: {
    icon: Search,
    label: 'Researcher',
    color: 'text-blue-500',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/20',
  },
  writer: {
    icon: PenTool,
    label: 'Writer',
    color: 'text-green-500',
    bgColor: 'bg-green-500/10',
    borderColor: 'border-green-500/20',
  },
  factChecker: {
    icon: CheckCircle,
    label: 'Fact Checker',
    color: 'text-amber-500',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/20',
  },
  stylePolisher: {
    icon: Paintbrush,
    label: 'Style Polisher',
    color: 'text-purple-500',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/20',
  },
  grader: {
    icon: Star,
    label: 'Grader',
    color: 'text-pink-500',
    bgColor: 'bg-pink-500/10',
    borderColor: 'border-pink-500/20',
  },
};

function AgentCard({ log, index }: { log: AgentLog; index: number }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const config = agentConfig[log.agent as keyof typeof agentConfig];
  const Icon = config?.icon || Search;

  const statusIcon = {
    success: <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />,
    retry: <AlertTriangle className="w-4 h-4 text-[var(--warning)]" />,
    failed: <XCircle className="w-4 h-4 text-[var(--error)]" />,
  };

  return (
    <div 
      className={`relative pl-8 pb-8 animate-slide-up`}
      style={{ animationDelay: `${index * 0.1}s` }}
    >
      {/* Timeline line */}
      <div className="absolute left-[11px] top-8 bottom-0 w-0.5 bg-[var(--border)]" />
      
      {/* Timeline dot */}
      <div className={`absolute left-0 top-0 w-6 h-6 rounded-full ${config?.bgColor || 'bg-gray-500/10'} border-2 ${config?.borderColor || 'border-gray-500/20'} flex items-center justify-center`}>
        <Icon className={`w-3 h-3 ${config?.color || 'text-gray-500'}`} />
      </div>

      {/* Card */}
      <div className={`ml-4 p-4 rounded-xl border border-[var(--border)] bg-[var(--card)] card-hover`}>
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <h3 className={`font-semibold ${config?.color || 'text-gray-500'}`}>
              {config?.label || log.agent}
            </h3>
            {statusIcon[log.status]}
          </div>
          <div className="flex items-center gap-3 text-xs text-[var(--muted-foreground)]">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {log.duration_ms}ms
            </span>
            <span className="flex items-center gap-1">
              <Coins className="w-3 h-3" />
              {log.tokens_used} tokens
            </span>
          </div>
        </div>

        {/* Metadata */}
        {log.metadata && Object.keys(log.metadata).length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {Object.entries(log.metadata).map(([key, value]) => (
              <span 
                key={key}
                className="px-2 py-1 rounded-md bg-[var(--muted)] text-xs text-[var(--muted-foreground)]"
              >
                {key}: {String(value)}
              </span>
            ))}
          </div>
        )}

        {/* Expandable output */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-1 text-sm text-[var(--primary)] hover:text-[var(--accent)] transition-colors"
        >
          {isExpanded ? (
            <>
              <ChevronUp className="w-4 h-4" />
              Hide Output
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4" />
              Show Output
            </>
          )}
        </button>

        {isExpanded && (
          <div className="mt-3 p-3 rounded-lg bg-[var(--muted)] overflow-x-auto">
            <pre className="text-xs text-[var(--foreground)] whitespace-pre-wrap font-mono">
              {log.output.length > 2000 
                ? log.output.substring(0, 2000) + '...' 
                : log.output}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}

function ScoreCard({ label, score, max = 10 }: { label: string; score: number; max?: number }) {
  const percentage = (score / max) * 100;
  const color = percentage >= 80 ? 'var(--success)' : percentage >= 60 ? 'var(--warning)' : 'var(--error)';
  
  return (
    <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card)]">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-[var(--muted-foreground)]">{label}</span>
        <span className="font-bold" style={{ color }}>{score}/{max}</span>
      </div>
      <div className="h-2 rounded-full bg-[var(--muted)] overflow-hidden">
        <div 
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default function TimelinePage() {
  const params = useParams();
  const runId = params.runId as string;
  
  const [data, setData] = useState<RunData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch(`/api/runs?runId=${runId}`);
        if (!response.ok) {
          throw new Error('Failed to fetch run data');
        }
        const result = await response.json();
        setData(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [runId]);

  const copyOutput = async () => {
    if (data?.run.final_output) {
      await navigator.clipboard.writeText(data.run.final_output);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-[var(--primary)] mx-auto mb-4" />
          <p className="text-[var(--muted-foreground)]">Loading run data...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-12 h-12 text-[var(--error)] mx-auto mb-4" />
          <p className="text-[var(--error)]">{error || 'Run not found'}</p>
          <Link href="/" className="mt-4 inline-flex items-center gap-2 text-[var(--primary)]">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const { run, logs } = data;
  const rubricScore = run.rubric_score as { accuracy: number; clarity: number; completeness: number; style: number } | null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <Link 
          href="/"
          className="inline-flex items-center gap-2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[var(--foreground)] mb-2">
              {run.prd_title}
            </h1>
            <div className="flex items-center gap-4 text-sm text-[var(--muted-foreground)]">
              <span>Run ID: {run.id.slice(0, 8)}...</span>
              <span>•</span>
              <span>{new Date(run.created_at).toLocaleString()}</span>
              <span>•</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                run.status === 'completed' 
                  ? 'bg-[var(--success)]/10 text-[var(--success)]' 
                  : run.status === 'failed'
                  ? 'bg-[var(--error)]/10 text-[var(--error)]'
                  : 'bg-[var(--warning)]/10 text-[var(--warning)]'
              }`}>
                {run.status}
              </span>
            </div>
          </div>
          
          <div className="text-right text-sm text-[var(--muted-foreground)]">
            <p>Total Tokens: <span className="font-semibold text-[var(--foreground)]">{run.total_tokens}</span></p>
            <p className="text-xs">~${((run.total_tokens / 1000) * 0.002).toFixed(4)} estimated cost</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Timeline */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-semibold mb-6 text-[var(--foreground)]">Pipeline Timeline</h2>
          <div className="relative">
            {logs.map((log, index) => (
              <AgentCard key={log.id} log={log} index={index} />
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Rubric Scores */}
          {rubricScore && (
            <div>
              <h2 className="text-xl font-semibold mb-4 text-[var(--foreground)]">Quality Scores</h2>
              <div className="space-y-3">
                <ScoreCard label="Accuracy" score={rubricScore.accuracy} />
                <ScoreCard label="Clarity" score={rubricScore.clarity} />
                <ScoreCard label="Completeness" score={rubricScore.completeness} />
                <ScoreCard label="Style" score={rubricScore.style} />
                <div className="p-4 rounded-xl gradient-bg text-white">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Overall</span>
                    <span className="text-2xl font-bold">
                      {((rubricScore.accuracy + rubricScore.clarity + rubricScore.completeness + rubricScore.style) / 4).toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quick Stats */}
          <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card)]">
            <h3 className="font-semibold mb-3 text-[var(--foreground)]">Quick Stats</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Agent Calls</span>
                <span className="font-medium">{logs.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Fact-Check Retries</span>
                <span className="font-medium">
                  {logs.filter(l => l.agent === 'factChecker').length - 1}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted-foreground)]">Total Duration</span>
                <span className="font-medium">
                  {(logs.reduce((acc, l) => acc + l.duration_ms, 0) / 1000).toFixed(1)}s
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Final Output */}
      {run.final_output && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-[var(--foreground)]">Final Blog Post</h2>
            <button
              onClick={copyOutput}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--muted)] hover:bg-[var(--border)] transition-colors text-sm"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[var(--success)]" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy
                </>
              )}
            </button>
          </div>
          <div className="p-6 rounded-xl border border-[var(--border)] bg-[var(--card)] prose max-w-none">
            <div dangerouslySetInnerHTML={{ 
              __html: run.final_output
                .replace(/^# (.*$)/gm, '<h1>$1</h1>')
                .replace(/^## (.*$)/gm, '<h2>$1</h2>')
                .replace(/^### (.*$)/gm, '<h3>$1</h3>')
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/^- (.*$)/gm, '<li>$1</li>')
                .replace(/\n\n/g, '</p><p>')
                .replace(/^(?!<[hlo])/gm, '<p>')
                .replace(/(?<![>])$/gm, '</p>')
            }} />
          </div>
        </div>
      )}
    </div>
  );
}

