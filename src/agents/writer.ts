import { chatCompletion } from '@/lib/openai';
import { AgentResult } from '@/lib/types';

const WRITER_SYSTEM_PROMPT = `You are an expert blog writer who creates engaging, informative, and well-structured content.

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

export async function runWriter(
  prdContent: string, 
  researchOutput: string,
  revisionFeedback?: string
): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    const isRevision = !!revisionFeedback;
    
    const systemPrompt = isRevision ? WRITER_REVISION_PROMPT : WRITER_SYSTEM_PROMPT;
    
    let userContent: string;
    if (isRevision) {
      userContent = `## Original PRD:\n${prdContent}\n\n## Research Notes:\n${researchOutput}\n\n## Fact-Checker Feedback:\n${revisionFeedback}\n\nPlease revise the draft to address these issues.`;
    } else {
      userContent = `## PRD (Product Requirements Document):\n${prdContent}\n\n## Research Notes:\n${researchOutput}\n\nPlease write a comprehensive blog post based on this information.`;
    }

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: userContent },
    ];

    const { content, tokensUsed } = await chatCompletion(messages, {
      model: 'gpt-4o-mini',
      temperature: 0.7,
      maxTokens: 4000,
    });

    const durationMs = Date.now() - startTime;

    return {
      output: content,
      tokensUsed,
      durationMs,
      status: 'success',
      metadata: { 
        model: 'gpt-4o-mini',
        isRevision,
        wordCount: content.split(/\s+/).length,
      },
    };
  } catch (error) {
    const durationMs = Date.now() - startTime;
    return {
      output: `Error during writing: ${error instanceof Error ? error.message : 'Unknown error'}`,
      tokensUsed: 0,
      durationMs,
      status: 'failed',
      metadata: { error: String(error) },
    };
  }
}

