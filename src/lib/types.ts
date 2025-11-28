// Shared types for the application

export interface AgentResult {
  output: string;
  tokensUsed: number;
  durationMs: number;
  status: 'success' | 'failed' | 'retry';
  metadata?: Record<string, unknown>;
}

export interface ResearcherOutput {
  keyTopics: string[];
  backgroundInfo: string;
  facts: string[];
  suggestedStructure: string[];
}

export interface FactCheckResult {
  passed: boolean;
  issues: string[];
  suggestions: string[];
  confidence: number;
}

export interface RubricScore {
  accuracy: number;
  clarity: number;
  completeness: number;
  style: number;
}

export interface PipelineState {
  runId: string;
  prdTitle: string;
  prdContent: string;
  researchOutput?: string;
  draft?: string;
  factCheckResult?: FactCheckResult;
  factCheckAttempts: number;
  polishedOutput?: string;
  rubricScore?: RubricScore;
  status: 'pending' | 'researching' | 'writing' | 'fact-checking' | 'polishing' | 'grading' | 'completed' | 'failed';
  error?: string;
}

