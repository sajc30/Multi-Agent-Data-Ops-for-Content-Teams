import { chatCompletion } from '@/lib/openai';
import { AgentResult, ResearcherOutput } from '@/lib/types';
import { extractJSON } from '@/lib/utils';

const RESEARCHER_SYSTEM_PROMPT = `You are a meticulous research assistant specializing in gathering comprehensive background information for blog posts.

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

export async function runResearcher(prdContent: string): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    const messages = [
      { role: 'system' as const, content: RESEARCHER_SYSTEM_PROMPT },
      { 
        role: 'user' as const, 
        content: `Please research the following PRD and provide comprehensive background information for writing a blog post. Respond with ONLY the JSON object:\n\n${prdContent}` 
      },
    ];

    const { content, tokensUsed } = await chatCompletion(messages, {
      model: 'gpt-4o-mini',
      temperature: 0.5,
    });

    const durationMs = Date.now() - startTime;

    // Try to extract and validate JSON
    const jsonString = extractJSON(content);
    
    try {
      const parsed: ResearcherOutput = JSON.parse(jsonString);
      if (!parsed.keyTopics || !parsed.backgroundInfo || !parsed.facts || !parsed.suggestedStructure) {
        throw new Error('Invalid response structure');
      }
      // Return the cleaned JSON
      return {
        output: JSON.stringify(parsed, null, 2),
        tokensUsed,
        durationMs,
        status: 'success',
        metadata: { model: 'gpt-4o-mini' },
      };
    } catch {
      // If JSON parsing fails, still return the content
      return {
        output: content,
        tokensUsed,
        durationMs,
        status: 'success',
        metadata: { model: 'gpt-4o-mini', rawOutput: true },
      };
    }
  } catch (error) {
    const durationMs = Date.now() - startTime;
    return {
      output: `Error during research: ${error instanceof Error ? error.message : 'Unknown error'}`,
      tokensUsed: 0,
      durationMs,
      status: 'failed',
      metadata: { error: String(error) },
    };
  }
}
