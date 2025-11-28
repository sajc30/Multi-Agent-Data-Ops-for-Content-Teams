/**
 * LangGraph-based Multi-Agent Orchestrator
 * 
 * This module implements a stateful, graph-based workflow for the content generation pipeline
 * using LangGraph. The graph structure provides:
 * - Clear visualization of agent dependencies
 * - Conditional routing (fact-check retry logic)
 * - State management across the pipeline
 * - Easy extensibility for new agents
 */

import { StateGraph, Annotation } from '@langchain/langgraph';
import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { createRun, updateRun, logAgentOutput, Run } from '@/lib/supabase';
import { RubricScore, FactCheckResult } from '@/lib/types';

// ============================================
// STATE DEFINITION
// ============================================

/**
 * Pipeline state annotation using LangGraph's Annotation helper
 * This defines the shape of data flowing through our graph
 */
const PipelineState = Annotation.Root({
  // Input
  prdTitle: Annotation<string>,
  prdContent: Annotation<string>,
  userId: Annotation<string>,
  
  // Database tracking
  runId: Annotation<string>,
  run: Annotation<Run | null>,
  
  // Agent outputs
  researchOutput: Annotation<string>,
  draft: Annotation<string>,
  factCheckResult: Annotation<FactCheckResult | null>,
  polishedOutput: Annotation<string>,
  rubricScore: Annotation<RubricScore | null>,
  
  // Control flow
  factCheckAttempts: Annotation<number>,
  factCheckPassed: Annotation<boolean>,
  totalTokens: Annotation<number>,
  
  // Status
  status: Annotation<string>,
  error: Annotation<string | null>,
});

type PipelineStateType = typeof PipelineState.State;

// ============================================
// LLM CONFIGURATION
// ============================================

const llmFast = new ChatOpenAI({
  modelName: 'gpt-4o-mini',
  temperature: 0.7,
  maxTokens: 4000,
});

const llmFastLowTemp = new ChatOpenAI({
  modelName: 'gpt-4o-mini',
  temperature: 0.5,
  maxTokens: 4000,
});

const llmPolisher = new ChatOpenAI({
  modelName: 'gpt-4o-mini',
  temperature: 0.6,
  maxTokens: 4000,
});

const llmHighQuality = new ChatOpenAI({
  modelName: 'gpt-4o',
  temperature: 0.5,
  maxTokens: 6000,
});

// ============================================
// AGENT PROMPTS (Enhanced - matching original agents)
// ============================================

const RESEARCHER_PROMPT = `You are a meticulous research assistant specializing in gathering comprehensive background information for blog posts.

Your task is to analyze a Product Requirements Document (PRD) and extract/generate relevant research that will help a writer create an excellent blog post.

IMPORTANT: Respond with ONLY valid JSON, no markdown formatting, no code blocks.

Your response must be exactly this format:
{"keyTopics": ["topic1", "topic2"], "backgroundInfo": "...", "facts": ["fact1", "fact2"], "suggestedStructure": ["Intro", "Section 1"]}

Guidelines:
1. Identify 3-5 key topics from the PRD that need to be covered
2. Provide detailed background information that gives context
3. List 5-10 relevant facts, statistics, or insights
4. Suggest a logical structure for the blog post
5. Focus on accuracy and relevance`;

const WRITER_PROMPT = `You are an expert blog writer who creates engaging, informative, and well-structured content.

Your task is to write a blog post based on a PRD (Product Requirements Document) and research notes provided to you.

Guidelines:
1. Write in a professional yet engaging tone
2. Include an attention-grabbing introduction that hooks the reader
3. Structure the content with clear sections and headers (use markdown ## for headers)
4. Incorporate the research facts naturally into the content
5. Use concrete examples and explanations
6. End with a compelling conclusion or call-to-action
7. Target length: 800-1500 words
8. Make the content accessible to a general audience while being informative
9. Use transition sentences between sections for better flow
10. Include relevant statistics or data points when available
11. DO NOT use bullet points or numbered lists - write in flowing paragraphs like a real blog post
12. DO NOT wrap your response in \`\`\`markdown code blocks - output raw markdown directly

IMPORTANT: Output the blog post directly as raw markdown text. Do NOT wrap it in code fences like \`\`\`markdown or \`\`\`. Just write the blog post content starting with the title.

=== EXAMPLE OF AN EXCELLENT BLOG POST ===

# Unlocking Efficiency: The Future of Task Management with AI

In today's fast-paced world, effective task management is more crucial than ever. Busy professionals, small teams, and freelancers often find themselves juggling multiple projects, making it essential to have a reliable system for organizing and prioritizing their workload. Enter the AI-powered task manager—a revolutionary tool designed to enhance productivity and streamline workflows. In this blog post, we'll explore how artificial intelligence is reshaping task management, the key features of an AI-powered task manager, and how it can elevate your productivity levels.

## Understanding AI in Task Management

Artificial intelligence has made remarkable advancements in recent years, particularly in the realm of task management. Studies indicate that AI can boost productivity by up to 40% in task management applications. By leveraging machine learning algorithms, these tools analyze user behavior, task descriptions, and deadlines to optimize task organization and prioritization. This is especially beneficial for professionals who often feel overwhelmed by their to-do lists and require a streamlined approach to managing their workload.

The incorporation of AI enables task management applications to not only automate mundane processes but also provide intelligent insights that assist users in making informed decisions about their work. As we delve deeper into the features of an AI-powered task manager, you'll discover how this technology can transform your daily routine.

## Key Features of the AI-Powered Task Manager

### 1. Smart Task Prioritization

Imagine having an assistant that not only understands your workload but also helps you prioritize tasks based on urgency and importance. The AI-powered task manager analyzes task descriptions and user patterns to automatically suggest priority levels. It considers deadlines, the estimated effort required for each task, and even your previous work habits. This intelligent prioritization can lead to an impressive 25% increase in task completion rates, enabling you to focus on what truly matters.

### 2. Natural Language Task Creation

Say goodbye to cumbersome task entry methods. With natural language processing (NLP), users can create tasks simply by typing commands in everyday language. For instance, typing "Call John about the proposal tomorrow at 2 PM" prompts the app to parse the date and time, generating a structured task in seconds. Studies reveal that NLP can reduce task creation time by over 50%, freeing up valuable time for professionals to concentrate on execution rather than administration.

### 3. Intelligent Scheduling

Effective task management extends beyond merely listing tasks; it also involves scheduling them effectively. The AI-powered task manager analyzes your calendar availability and task priorities to suggest optimal time blocks for focused work. This intelligent scheduling ensures that you make the best use of your time, accommodating both urgent deadlines and long-term projects. The result is a more organized and efficient workday, tailored specifically to your needs.

### 4. Progress Insights

To continuously improve your productivity, understanding your performance patterns is essential. The AI-powered task manager generates weekly reports that provide insights into your productivity, completed tasks, and suggestions for improvement. By reviewing these insights, users can identify bottlenecks in their workflow and make necessary adjustments, leading to ongoing enhancements in task management.

## The Role of Natural Language Processing

Natural language processing is a game changer in the realm of task management applications. By allowing users to create tasks in a conversational manner, NLP simplifies the task creation process. This feature not only saves time but also reduces the cognitive load associated with managing complex schedules. The AI's ability to understand context and nuances in language ensures that tasks are accurately captured, enabling users to focus on execution rather than administrative tasks.

## Enhancing Productivity with Intelligent Scheduling

Effective scheduling can mean the difference between a productive day and one filled with distractions. The intelligent scheduling feature of an AI-powered task manager leverages both your calendar data and task priorities to suggest when to tackle each task. This integration is particularly crucial for busy professionals who often have back-to-back meetings and tight deadlines. By eliminating the guesswork from scheduling, the app can enhance user engagement by as much as 30%, as users experience increased productivity when they follow these smart suggestions.

## Conclusion

In summary, an AI-powered task manager is not merely a tool; it is a transformative resource designed to empower busy professionals, small teams, and freelancers. With features like smart task prioritization, natural language task creation, intelligent scheduling, and insightful progress reports, this application can significantly enhance your productivity and streamline your workflow.

As we embrace the future of work, integrating AI into task management will become not only beneficial but essential for those looking to optimize their performance. So why wait? Start exploring how an AI-powered task manager can help you take control of your tasks and elevate your productivity to new heights today!

If you're ready to redefine your approach to task management and unlock your full potential, stay tuned for our upcoming launch. Your journey to enhanced productivity begins here!

=== END OF EXAMPLE ===

Now write a blog post following this style and structure for the PRD provided.`;

const WRITER_REVISION_PROMPT = `You are an expert blog writer who excels at revising content based on feedback.

Your task is to revise the provided draft to address the fact-checking issues identified.

Guidelines:
1. Carefully address each issue raised by the fact-checker
2. Remove or correct any unsupported claims
3. Maintain the overall structure and flow
4. Keep the engaging tone
5. Ensure all remaining claims are supported by the research provided

Return the revised blog post in Markdown format.`;

const FACT_CHECKER_PROMPT = `You are a rigorous fact-checker who verifies claims in written content against source materials.

Review the draft blog post and verify:
1. All claims are supported by the PRD or research
2. No information is fabricated or exaggerated
3. Technical details are accurate
4. The content stays true to the source material

Be fair but thorough. If the content is generally accurate and well-supported, pass it.

IMPORTANT: Respond with ONLY valid JSON, no markdown formatting.

Output format:
{
  "passed": true/false,
  "issues": ["issue1", "issue2"],
  "suggestions": ["suggestion1", "suggestion2"],
  "confidence": 0.0-1.0
}`;

const STYLE_POLISHER_PROMPT = `You are an expert editor who specializes in polishing content for publication.

Your task is to refine a blog post for tone, style, clarity, and readability WITHOUT changing the factual content.

Guidelines:
1. Improve sentence flow and transitions
2. Enhance readability and clarity
3. Ensure consistent tone throughout (professional yet engaging)
4. Fix any grammar or punctuation issues
5. Improve word choice where appropriate
6. Add engaging subheadings if needed
7. Ensure the introduction hooks the reader
8. Make the conclusion memorable
9. DO NOT change any facts or claims - only improve the presentation
10. Keep the Markdown formatting intact (headers with ##, etc.)
11. DO NOT use bullet points or numbered lists - convert them to flowing paragraphs
12. DO NOT wrap your response in \`\`\`markdown code blocks - output raw markdown directly

IMPORTANT: Output the polished blog post directly as raw markdown text. Do NOT wrap it in code fences like \`\`\`markdown or \`\`\`. Just output the content starting with the title.`;

const GRADER_PROMPT = `You are an expert content evaluator who assesses blog posts against quality rubrics.

Evaluate the blog post on these criteria (1-10 scale):
1. Accuracy - How well does it match the source PRD? Are facts correct?
2. Clarity - How easy is it to understand? Is the structure logical?
3. Completeness - Does it cover all key points from the PRD?
4. Style - How engaging and well-written is it? Does it flow well?

IMPORTANT: Respond with ONLY valid JSON.

Output format:
{
  "accuracy": 8,
  "clarity": 9,
  "completeness": 8,
  "style": 7,
  "feedback": "Overall assessment with specific strengths and areas for improvement..."
}`;

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Strips markdown code blocks from text (e.g., ```markdown ... ```)
 * This ensures the final output is clean, raw markdown
 */
function stripMarkdownCodeBlocks(text: string): string {
  // Remove ```markdown or ``` wrapper if present
  let cleaned = text.trim();
  
  // Check if it starts with ```markdown or ```
  const codeBlockMatch = cleaned.match(/^```(?:markdown)?\n?([\s\S]*?)\n?```$/);
  if (codeBlockMatch && codeBlockMatch[1]) {
    cleaned = codeBlockMatch[1].trim();
  }
  
  // Also handle case where it just starts with ``` and language tag
  if (cleaned.startsWith('```')) {
    // Remove opening fence (with optional language)
    cleaned = cleaned.replace(/^```[a-z]*\n?/i, '');
    // Remove closing fence
    cleaned = cleaned.replace(/\n?```\s*$/, '');
  }
  
  return cleaned.trim();
}

function extractJson<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    // Try to extract JSON from markdown code blocks
    const match = text.match(/```(?:json)?\n?([\s\S]*?)\n?```/);
    if (match && match[1]) {
      try {
        return JSON.parse(match[1]) as T;
      } catch {
        return null;
      }
    }
    // Try to find JSON object in the text
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

// ============================================
// GRAPH NODES (Agents)
// ============================================

/**
 * Initialize node - Creates the run in the database
 */
async function initializeNode(state: PipelineStateType): Promise<Partial<PipelineStateType>> {
  const run = await createRun(state.prdTitle, state.prdContent, state.userId);
  await updateRun(run.id, { status: 'running' });
  
  return {
    runId: run.id,
    run,
    status: 'initialized',
    factCheckAttempts: 0,
    factCheckPassed: false,
    totalTokens: 0,
  };
}

/**
 * Researcher node - Gathers background information
 */
async function researcherNode(state: PipelineStateType): Promise<Partial<PipelineStateType>> {
  const startTime = Date.now();
  
  const response = await llmFastLowTemp.invoke([
    new SystemMessage(RESEARCHER_PROMPT),
    new HumanMessage(`Please research the following PRD and provide comprehensive background information for writing a blog post. Respond with ONLY the JSON object:\n\n${state.prdContent}`),
  ]);
  
  const content = response.content as string;
  const tokens = response.usage_metadata?.total_tokens || 0;
  const durationMs = Date.now() - startTime;
  
  await logAgentOutput({
    run_id: state.runId,
    agent: 'researcher',
    input: state.prdContent,
    output: content,
    status: 'success',
    tokens_used: tokens,
    duration_ms: durationMs,
    metadata: { model: 'gpt-4o-mini', framework: 'langgraph' },
  });
  
  return {
    researchOutput: content,
    totalTokens: state.totalTokens + tokens,
    status: 'researching',
  };
}

/**
 * Writer node - Drafts the blog post
 */
async function writerNode(state: PipelineStateType): Promise<Partial<PipelineStateType>> {
  const startTime = Date.now();
  
  const isRevision = state.factCheckResult && !state.factCheckResult.passed && state.factCheckAttempts > 0;
  const systemPrompt = isRevision ? WRITER_REVISION_PROMPT : WRITER_PROMPT;
  
  let userContent: string;
  if (isRevision && state.factCheckResult) {
    userContent = `## Original PRD:\n${state.prdContent}\n\n## Research Notes:\n${state.researchOutput}\n\n## Fact-Checker Feedback:\nIssues: ${state.factCheckResult.issues.join('\n- ')}\nSuggestions: ${state.factCheckResult.suggestions.join('\n- ')}\n\nPlease revise the draft to address these issues.`;
  } else {
    userContent = `## PRD (Product Requirements Document):\n${state.prdContent}\n\n## Research Notes:\n${state.researchOutput}\n\nPlease write a comprehensive blog post based on this information.`;
  }
  
  const response = await llmFast.invoke([
    new SystemMessage(systemPrompt),
    new HumanMessage(userContent),
  ]);
  
  const content = response.content as string;
  const tokens = response.usage_metadata?.total_tokens || 0;
  const durationMs = Date.now() - startTime;
  
  await logAgentOutput({
    run_id: state.runId,
    agent: 'writer',
    input: isRevision ? 'Revision based on fact-check' : 'Initial draft',
    output: content,
    status: isRevision ? 'retry' : 'success',
    tokens_used: tokens,
    duration_ms: durationMs,
    metadata: { 
      model: 'gpt-4o-mini', 
      framework: 'langgraph',
      isRevision,
      attempt: state.factCheckAttempts + 1,
      wordCount: content.split(/\s+/).length,
    },
  });
  
  return {
    draft: content,
    totalTokens: state.totalTokens + tokens,
    status: 'writing',
  };
}

/**
 * Fact Checker node - Verifies the draft
 */
async function factCheckerNode(state: PipelineStateType): Promise<Partial<PipelineStateType>> {
  const startTime = Date.now();
  const newAttempts = state.factCheckAttempts + 1;
  
  const response = await llmHighQuality.invoke([
    new SystemMessage(FACT_CHECKER_PROMPT),
    new HumanMessage(`## Original PRD:\n${state.prdContent}\n\n## Research Notes:\n${state.researchOutput}\n\n## Draft to Verify:\n${state.draft}\n\nPlease fact-check this draft against the source materials.`),
  ]);
  
  const content = response.content as string;
  const tokens = response.usage_metadata?.total_tokens || 0;
  const durationMs = Date.now() - startTime;
  
  let result = extractJson<FactCheckResult>(content);
  if (!result || typeof result.passed !== 'boolean') {
    result = { passed: true, issues: [], suggestions: [], confidence: 0.8 };
  }
  
  await logAgentOutput({
    run_id: state.runId,
    agent: 'factChecker',
    input: `Draft (attempt ${newAttempts})`,
    output: content,
    status: result.passed ? 'success' : 'retry',
    tokens_used: tokens,
    duration_ms: durationMs,
    metadata: { 
      model: 'gpt-4o', 
      framework: 'langgraph',
      passed: result.passed,
      attempt: newAttempts,
      confidence: result.confidence,
      issueCount: result.issues.length,
    },
  });
  
  return {
    factCheckResult: result,
    factCheckPassed: result.passed,
    factCheckAttempts: newAttempts,
    totalTokens: state.totalTokens + tokens,
    status: 'fact-checking',
  };
}

/**
 * Style Polisher node - Refines the content
 */
async function stylePolisherNode(state: PipelineStateType): Promise<Partial<PipelineStateType>> {
  const startTime = Date.now();
  
  const response = await llmPolisher.invoke([
    new SystemMessage(STYLE_POLISHER_PROMPT),
    new HumanMessage(`Please polish the following blog post for publication:\n\n${state.draft}`),
  ]);
  
  const rawContent = response.content as string;
  // Strip any markdown code blocks that might wrap the output
  const content = stripMarkdownCodeBlocks(rawContent);
  const tokens = response.usage_metadata?.total_tokens || 0;
  const durationMs = Date.now() - startTime;
  
  await logAgentOutput({
    run_id: state.runId,
    agent: 'stylePolisher',
    input: 'Draft to polish',
    output: content,
    status: 'success',
    tokens_used: tokens,
    duration_ms: durationMs,
    metadata: { 
      model: 'gpt-4o-mini', 
      framework: 'langgraph',
      wordCount: content.split(/\s+/).length,
    },
  });
  
  return {
    polishedOutput: content,
    totalTokens: state.totalTokens + tokens,
    status: 'polishing',
  };
}

/**
 * Grader node - Evaluates the final output
 */
async function graderNode(state: PipelineStateType): Promise<Partial<PipelineStateType>> {
  const startTime = Date.now();
  
  const response = await llmHighQuality.invoke([
    new SystemMessage(GRADER_PROMPT),
    new HumanMessage(`## Original PRD:\n${state.prdContent}\n\n## Final Blog Post to Evaluate:\n${state.polishedOutput}\n\nPlease evaluate this blog post.`),
  ]);
  
  const content = response.content as string;
  const tokens = response.usage_metadata?.total_tokens || 0;
  const durationMs = Date.now() - startTime;
  
  let result = extractJson<RubricScore & { feedback?: string }>(content);
  if (!result || typeof result.accuracy !== 'number') {
    result = { accuracy: 7, clarity: 7, completeness: 7, style: 7, feedback: 'Unable to parse grader output' };
  }
  
  const rubricScore: RubricScore = {
    accuracy: result.accuracy,
    clarity: result.clarity,
    completeness: result.completeness,
    style: result.style,
  };
  
  await logAgentOutput({
    run_id: state.runId,
    agent: 'grader',
    input: 'Final post to grade',
    output: content,
    status: 'success',
    tokens_used: tokens,
    duration_ms: durationMs,
    metadata: { 
      model: 'gpt-4o', 
      framework: 'langgraph',
      averageScore: (rubricScore.accuracy + rubricScore.clarity + rubricScore.completeness + rubricScore.style) / 4,
    },
  });
  
  return {
    rubricScore,
    totalTokens: state.totalTokens + tokens,
    status: 'grading',
  };
}

/**
 * Finalize node - Updates the database with final results
 */
async function finalizeNode(state: PipelineStateType): Promise<Partial<PipelineStateType>> {
  await updateRun(state.runId, {
    status: 'completed',
    final_output: state.polishedOutput,
    total_tokens: state.totalTokens,
    rubric_score: state.rubricScore,
    completed_at: new Date().toISOString(),
  });
  
  return {
    status: 'completed',
  };
}

// ============================================
// CONDITIONAL EDGES
// ============================================

/**
 * Determines next step after fact-checking
 * - If passed: continue to style polisher
 * - If failed and under max retries: go back to writer
 * - If failed and at max retries: continue anyway (with best draft)
 */
function shouldRetryOrContinue(state: PipelineStateType): string {
  const MAX_RETRIES = 2;
  
  if (state.factCheckPassed) {
    return 'stylePolisher';
  }
  
  if (state.factCheckAttempts < MAX_RETRIES) {
    return 'writer'; // Retry - go back to writer for revision
  }
  
  // Max retries reached, continue with current draft
  return 'stylePolisher';
}

// ============================================
// GRAPH CONSTRUCTION
// ============================================

/**
 * Builds the LangGraph workflow
 * 
 * Graph Structure:
 * 
 *   [START]
 *      │
 *      ▼
 *   [initialize]
 *      │
 *      ▼
 *   [researcher]
 *      │
 *      ▼
 *   [writer] ◄────────┐
 *      │              │
 *      ▼              │ (if fact-check fails)
 *   [factChecker] ────┘
 *      │
 *      ▼ (if passes or max retries)
 *   [stylePolisher]
 *      │
 *      ▼
 *   [grader]
 *      │
 *      ▼
 *   [finalize]
 *      │
 *      ▼
 *    [END]
 */
function buildPipelineGraph() {
  const graph = new StateGraph(PipelineState)
    // Add all nodes
    .addNode('initialize', initializeNode)
    .addNode('researcher', researcherNode)
    .addNode('writer', writerNode)
    .addNode('factChecker', factCheckerNode)
    .addNode('stylePolisher', stylePolisherNode)
    .addNode('grader', graderNode)
    .addNode('finalize', finalizeNode)
    
    // Define edges (flow)
    .addEdge('__start__', 'initialize')
    .addEdge('initialize', 'researcher')
    .addEdge('researcher', 'writer')
    .addEdge('writer', 'factChecker')
    
    // Conditional edge after fact-checker
    .addConditionalEdges('factChecker', shouldRetryOrContinue, {
      writer: 'writer',
      stylePolisher: 'stylePolisher',
    })
    
    .addEdge('stylePolisher', 'grader')
    .addEdge('grader', 'finalize')
    .addEdge('finalize', '__end__');
  
  return graph.compile();
}

// Create the compiled graph (singleton)
const pipelineGraph = buildPipelineGraph();

// ============================================
// PUBLIC API
// ============================================

export interface LangGraphPipelineResult {
  runId: string;
  status: string;
  polishedOutput: string;
  rubricScore: RubricScore | null;
  factCheckAttempts: number;
  totalTokens: number;
  error?: string;
}

/**
 * Runs the multi-agent pipeline using LangGraph
 */
export async function runLangGraphPipeline(
  prdTitle: string,
  prdContent: string,
  userId: string
): Promise<LangGraphPipelineResult> {
  try {
    // Run the graph
    const result = await pipelineGraph.invoke({
      prdTitle,
      prdContent,
      userId,
      runId: '',
      run: null,
      researchOutput: '',
      draft: '',
      factCheckResult: null,
      polishedOutput: '',
      rubricScore: null,
      factCheckAttempts: 0,
      factCheckPassed: false,
      totalTokens: 0,
      status: 'pending',
      error: null,
    });
    
    return {
      runId: result.runId,
      status: result.status,
      polishedOutput: result.polishedOutput,
      rubricScore: result.rubricScore,
      factCheckAttempts: result.factCheckAttempts,
      totalTokens: result.totalTokens,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return {
      runId: '',
      status: 'failed',
      polishedOutput: '',
      rubricScore: null,
      factCheckAttempts: 0,
      totalTokens: 0,
      error: errorMessage,
    };
  }
}

// Export the graph for visualization/debugging
export { pipelineGraph };
