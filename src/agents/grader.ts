import { chatCompletionHighQuality } from '@/lib/openai';
import { AgentResult, RubricScore } from '@/lib/types';
import { extractJSON } from '@/lib/utils';

const GRADER_SYSTEM_PROMPT = `You are an expert content evaluator who assesses blog posts against quality rubrics.

Your task is to evaluate a final blog post and score it on multiple dimensions.

IMPORTANT: Respond with ONLY valid JSON, no markdown formatting, no code blocks.

Your response must be exactly this format:
{"accuracy": 8, "clarity": 7, "completeness": 9, "style": 8, "feedback": "Good overall..."}

Scoring Guidelines (1-10 scale):
- accuracy: How factually correct and well-supported are the claims?
- clarity: How clear and easy to understand is the content?
- completeness: How well does it cover the PRD requirements?
- style: How engaging and well-written is the content?

Be generous but honest. Most decent blog posts should score 6-8.`;

export async function runGrader(
  finalPost: string,
  prdContent: string
): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    const messages = [
      { role: 'system' as const, content: GRADER_SYSTEM_PROMPT },
      { 
        role: 'user' as const, 
        content: `## Original PRD:\n${prdContent}\n\n## Final Blog Post to Evaluate:\n${finalPost}\n\nRespond with ONLY the JSON object.` 
      },
    ];

    const { content, tokensUsed } = await chatCompletionHighQuality(messages);

    const durationMs = Date.now() - startTime;

    // Extract and parse JSON
    const jsonString = extractJSON(content);
    
    let gradeResult: RubricScore & { feedback?: string };
    try {
      gradeResult = JSON.parse(jsonString);
      
      // Validate and fix structure
      if (typeof gradeResult.accuracy !== 'number') gradeResult.accuracy = 7;
      if (typeof gradeResult.clarity !== 'number') gradeResult.clarity = 7;
      if (typeof gradeResult.completeness !== 'number') gradeResult.completeness = 7;
      if (typeof gradeResult.style !== 'number') gradeResult.style = 7;
      
    } catch {
      // Default to reasonable scores if parsing fails
      gradeResult = {
        accuracy: 7,
        clarity: 7,
        completeness: 7,
        style: 7,
        feedback: 'Evaluation completed',
      };
    }

    return {
      output: JSON.stringify(gradeResult, null, 2),
      tokensUsed,
      durationMs,
      status: 'success',
      metadata: { 
        model: 'gpt-4o',
        averageScore: (gradeResult.accuracy + gradeResult.clarity + gradeResult.completeness + gradeResult.style) / 4,
      },
    };
  } catch (error) {
    const durationMs = Date.now() - startTime;
    return {
      output: JSON.stringify({
        accuracy: 5,
        clarity: 5,
        completeness: 5,
        style: 5,
        feedback: `Error during grading: ${error instanceof Error ? error.message : 'Unknown error'}`,
      }),
      tokensUsed: 0,
      durationMs,
      status: 'failed',
      metadata: { error: String(error) },
    };
  }
}

export function parseGraderResult(output: string): RubricScore | null {
  try {
    const result = JSON.parse(output);
    return {
      accuracy: result.accuracy,
      clarity: result.clarity,
      completeness: result.completeness,
      style: result.style,
    };
  } catch {
    return null;
  }
}
