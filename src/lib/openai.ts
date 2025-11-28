import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CompletionResult {
  content: string;
  tokensUsed: number;
}

export async function chatCompletion(
  messages: ChatMessage[],
  options: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
  } = {}
): Promise<CompletionResult> {
  const {
    model = 'gpt-4o-mini', // Cost-effective default
    temperature = 0.7,
    maxTokens = 4000,
  } = options;

  const response = await openai.chat.completions.create({
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
  });

  const content = response.choices[0]?.message?.content || '';
  const tokensUsed = response.usage?.total_tokens || 0;

  return { content, tokensUsed };
}

// Higher quality model for critical tasks
export async function chatCompletionHighQuality(
  messages: ChatMessage[]
): Promise<CompletionResult> {
  return chatCompletion(messages, {
    model: 'gpt-4o',
    temperature: 0.5,
    maxTokens: 6000,
  });
}

export default openai;

