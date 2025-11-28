import { NextRequest, NextResponse } from 'next/server';
import { getUserRuns, getRun, getAgentLogs, createServerSupabaseClient } from '@/lib/supabase';

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const runId = searchParams.get('runId');

    if (runId) {
      // Get specific run with its logs
      const run = await getRun(runId);
      
      if (!run) {
        return NextResponse.json(
          { error: 'Run not found' },
          { status: 404 }
        );
      }

      // Verify this run belongs to the current user
      if (run.user_id !== user.id) {
        return NextResponse.json(
          { error: 'Unauthorized. This run does not belong to you.' },
          { status: 403 }
        );
      }

      const logs = await getAgentLogs(runId);

      return NextResponse.json({
        run,
        logs,
      });
    }

    // Get all runs for this user
    const runs = await getUserRuns(user.id);
    return NextResponse.json({ runs });

  } catch (error) {
    console.error('Runs API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
