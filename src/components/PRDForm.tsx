'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Sparkles, 
  FileText, 
  Loader2, 
  ChevronRight,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';

const SAMPLE_PRD = `# Product Requirements Document: AI-Powered Task Manager

## Overview
We're building an AI-powered task management application that helps users organize their work more efficiently using intelligent prioritization and smart suggestions.

## Target Audience
- Busy professionals who juggle multiple projects
- Small teams looking for lightweight project management
- Freelancers managing client work

## Key Features

### 1. Smart Task Prioritization
The AI analyzes task descriptions, deadlines, and user patterns to automatically suggest priority levels. It considers factors like urgency, importance, and estimated effort.

### 2. Natural Language Task Creation
Users can type tasks in natural language like "Call John about the proposal tomorrow at 2pm" and the app automatically parses the date, time, and creates a structured task.

### 3. Intelligent Scheduling
Based on calendar availability and task priorities, the AI suggests optimal time blocks for focused work on specific tasks.

### 4. Progress Insights
Weekly AI-generated reports showing productivity patterns, completed work, and suggestions for improvement.

## Technical Requirements
- Mobile-first responsive design
- Real-time sync across devices
- Integration with Google Calendar and Outlook
- Data encryption at rest and in transit

## Success Metrics
- User task completion rate increase by 25%
- Average time to create a task under 10 seconds
- 80% user retention after 30 days`;

interface GenerateResponse {
  runId: string;
  status: string;
  finalOutput?: string;
  rubricScore?: {
    accuracy: number;
    clarity: number;
    completeness: number;
    style: number;
  };
  factCheckAttempts?: number;
  error?: string;
}

export function PRDForm() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');

  const loadSample = () => {
    setTitle('AI-Powered Task Manager');
    setContent(SAMPLE_PRD);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !content.trim()) {
      setError('Please fill in both the title and content');
      return;
    }

    setIsLoading(true);
    setError(null);
    setStatus('Starting pipeline...');

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prdTitle: title, prdContent: content }),
      });

      const data: GenerateResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate content');
      }

      setStatus('Complete! Redirecting...');
      
      // Navigate to the timeline page
      router.push(`/timeline/${data.runId}`);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setStatus('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title Input */}
        <div className="space-y-2">
          <label htmlFor="title" className="block text-sm font-medium text-[var(--foreground)]">
            Blog Title
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter a title for your blog post..."
            disabled={isLoading}
            className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all disabled:opacity-50"
          />
        </div>

        {/* Content Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="content" className="block text-sm font-medium text-[var(--foreground)]">
              PRD Content
            </label>
            <button
              type="button"
              onClick={loadSample}
              disabled={isLoading}
              className="text-sm text-[var(--primary)] hover:text-[var(--accent)] transition-colors flex items-center gap-1 disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
              Load Sample PRD
            </button>
          </div>
          <textarea
            id="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Paste your Product Requirements Document here...

Include details like:
• Product overview and goals
• Target audience
• Key features and requirements
• Technical specifications
• Success metrics"
            disabled={isLoading}
            rows={16}
            className="w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all resize-none disabled:opacity-50 font-mono text-sm"
          />
          <p className="text-xs text-[var(--muted-foreground)]">
            {content.length} characters • {content.split(/\s+/).filter(Boolean).length} words
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-[var(--error)]/10 border border-[var(--error)]/20 text-[var(--error)]">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Status Message */}
        {status && !error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-[var(--primary)]/10 border border-[var(--primary)]/20 text-[var(--primary)]">
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            )}
            <p className="text-sm">{status}</p>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !title.trim() || !content.trim()}
          className="w-full py-4 px-6 rounded-xl gradient-bg text-white font-semibold text-lg flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Generating Blog Post...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              Generate Blog Post
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>

        {/* Pipeline Info */}
        <div className="grid grid-cols-4 gap-4 pt-4">
          {[
            { step: '1', label: 'Research', desc: 'Gather facts' },
            { step: '2', label: 'Write', desc: 'Draft content' },
            { step: '3', label: 'Verify', desc: 'Fact-check' },
            { step: '4', label: 'Polish', desc: 'Refine style' },
          ].map((item, index) => (
            <div 
              key={item.step}
              className={`text-center p-3 rounded-lg border border-[var(--border)] bg-[var(--card)] ${
                isLoading ? 'animate-pulse' : ''
              }`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="w-8 h-8 rounded-full gradient-bg text-white font-bold flex items-center justify-center mx-auto mb-2 text-sm">
                {item.step}
              </div>
              <p className="font-medium text-sm text-[var(--foreground)]">{item.label}</p>
              <p className="text-xs text-[var(--muted-foreground)]">{item.desc}</p>
            </div>
          ))}
        </div>
      </form>
    </div>
  );
}

