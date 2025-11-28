import { NextRequest, NextResponse } from 'next/server';
import { runLangGraphPipeline } from '@/lib/langgraph-orchestrator';
import { createServerSupabaseClient } from '@/lib/supabase';

export const maxDuration = 300; // 5 minutes max for Vercel

export async function POST(request: NextRequest) {
  try {
    // Get the current user
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized. Please log in.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { prdTitle, prdContent } = body;

    if (!prdTitle || !prdContent) {
      return NextResponse.json(
        { error: 'Missing required fields: prdTitle and prdContent' },
        { status: 400 }
      );
    }

    // Run the LangGraph pipeline
    const result = await runLangGraphPipeline(prdTitle, prdContent, user.id);

    if (result.status === 'failed') {
      return NextResponse.json(
        { 
          error: result.error || 'Pipeline failed',
          runId: result.runId,
          status: result.status,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      runId: result.runId,
      status: result.status,
      finalOutput: result.polishedOutput,
      rubricScore: result.rubricScore,
      factCheckAttempts: result.factCheckAttempts,
      totalTokens: result.totalTokens,
      framework: 'langgraph', // Indicate which framework was used
    });

  } catch (error) {
    console.error('Generate API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
