import { NextResponse } from 'next/server';
import { runGeminiDiagnosisFollowUp, type DiagnosisChatTurn } from '@/lib/gemini-diagnosis';
import type { DiagnosisReport, Language } from '@/types/krishi';

interface DiagnosisChatRequestBody {
  report?: DiagnosisReport;
  question?: string;
  history?: DiagnosisChatTurn[];
  language?: Language;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as DiagnosisChatRequestBody;
    const question = (body.question ?? '').trim();

    if (!body.report || !question) {
      return NextResponse.json(
        { error: 'Diagnosis report context and question are required.' },
        { status: 400 }
      );
    }

    const language: Language = body.language === 'hi' ? 'hi' : 'en';
    const history = Array.isArray(body.history)
      ? body.history.filter(
          (t): t is DiagnosisChatTurn =>
            Boolean(t) &&
            (t.role === 'user' || t.role === 'assistant') &&
            typeof t.content === 'string' &&
            t.content.trim().length > 0
        )
      : [];

    const result = await runGeminiDiagnosisFollowUp({
      report: body.report,
      question,
      history,
      language,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error('POST /api/diagnosis/chat failed:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate follow-up advice.' },
      { status: 500 }
    );
  }
}
