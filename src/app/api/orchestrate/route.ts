import { NextRequest, NextResponse } from 'next/server';
import {
  OrchestratorRequest,
  runAgenticOrchestrator,
} from '@/lib/agents/orchestrator';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as OrchestratorRequest;
    const result = await runAgenticOrchestrator(body);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Orchestration failed' },
      { status: 500 }
    );
  }
}
