import { chatCompletion } from '@/lib/openai';
import { AgentResult } from '@/lib/types';

/**
 * Strips markdown code blocks from text (e.g., ```markdown ... ```)
 */
function stripMarkdownCodeBlocks(text: string): string {
  let cleaned = text.trim();
  
  // Check if it starts with ```markdown or ```
  const codeBlockMatch = cleaned.match(/^```(?:markdown)?\n?([\s\S]*?)\n?```$/);
  if (codeBlockMatch && codeBlockMatch[1]) {
    cleaned = codeBlockMatch[1].trim();
  }
  
  // Also handle case where it just starts with ``` and language tag
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```[a-z]*\n?/i, '');
    cleaned = cleaned.replace(/\n?```\s*$/, '');
  }
  
  return cleaned.trim();
}

const STYLE_POLISHER_SYSTEM_PROMPT = `You are an expert editor who specializes in polishing content for publication.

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

export async function runStylePolisher(draft: string): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    const messages = [
      { role: 'system' as const, content: STYLE_POLISHER_SYSTEM_PROMPT },
      { 
        role: 'user' as const, 
        content: `Please polish the following blog post for publication:\n\n${draft}` 
      },
    ];

    const { content: rawContent, tokensUsed } = await chatCompletion(messages, {
      model: 'gpt-4o-mini',
      temperature: 0.6,
      maxTokens: 4000,
    });

    // Strip any markdown code blocks that might wrap the output
    const content = stripMarkdownCodeBlocks(rawContent);
    const durationMs = Date.now() - startTime;

    return {
      output: content,
      tokensUsed,
      durationMs,
      status: 'success',
      metadata: { 
        model: 'gpt-4o-mini',
        wordCount: content.split(/\s+/).length,
      },
    };
  } catch (error) {
    const durationMs = Date.now() - startTime;
    return {
      output: `Error during polishing: ${error instanceof Error ? error.message : 'Unknown error'}`,
      tokensUsed: 0,
      durationMs,
      status: 'failed',
      metadata: { error: String(error) },
    };
  }
}

