import { groq } from '@ai-sdk/groq';
import { convertToModelMessages, streamText, type UIMessage } from 'ai';
import { NextResponse } from 'next/server';
import { createClient } from '../../../utils/supabase/server';
import { prisma } from '../../../lib/prisma'; // Importing your Prisma client
import { ensureDbUser } from '../../../lib/users';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// Cost control: only the recent conversation is sent to the model, and requests are size-capped
const MAX_HISTORY_MESSAGES = 20;
const MAX_REQUEST_CHARS = 20_000;

const json = (body: object, status: number) =>
  new NextResponse(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export async function POST(req: Request) {
  // 1. AUTHENTICATION GUARD: Ensure the user is logged in via Supabase
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return json({ error: 'Unauthorized: You must be logged in to use the AI Stylist.' }, 401);
  }

  // 2. VALIDATE BEFORE CHARGING: a malformed request must not cost a credit
  let messages: UIMessage[];
  try {
    const body = await req.json();
    messages = Array.isArray(body?.messages) ? body.messages : [];
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }
  if (messages.length === 0) return json({ error: 'Invalid request.' }, 400);
  messages = messages.slice(-MAX_HISTORY_MESSAGES);
  if (JSON.stringify(messages).length > MAX_REQUEST_CHARS) {
    return json({ error: 'Message too long. Please shorten it and try again.' }, 413);
  }

  // 3. Make sure the Prisma user row exists (it used to 404 for users created without one)
  await ensureDbUser(user);

  // 4. DEDUCT CREDIT ATOMICALLY: a conditional decrement can't overspend under parallel requests
  const charged = await prisma.user.updateMany({
    where: { id: user.id, isProUser: false, aiCredits: { gt: 0 } },
    data: { aiCredits: { decrement: 1 } },
  });
  let creditCharged = charged.count === 1;
  if (!creditCharged) {
    const profile = await prisma.user.findUnique({ where: { id: user.id }, select: { isProUser: true } });
    if (!profile) return json({ error: 'User record not found in database.' }, 404);
    if (!profile.isProUser) {
      return json({ error: 'RATE_LIMIT_EXCEEDED', message: 'You have used all your free AI tokens.' }, 403);
    }
  }

  const refund = async () => {
    if (!creditCharged) return;
    creditCharged = false;
    await prisma.user.update({ where: { id: user.id }, data: { aiCredits: { increment: 1 } } }).catch(() => undefined);
  };

  // 5. PROCESS CHAT: Safe to send request to Groq / LLaMA 3
  try {
    const result = streamText({
      model: groq('llama-3.3-70b-versatile'),
      system:
        'You are an edgy, highly helpful streetwear stylist for the luxury brand WearWhatever.in. Keep your responses concise, cool, direct, and focused on streetwear fashion, drops, and styling. Never use cringe corporate buzzwords.',
      messages: await convertToModelMessages(messages),
      // Model/provider failure mid-stream: give the credit back
      onError: async ({ error }) => {
        console.error('AI Stylist stream failed', error);
        await refund();
      },
    });

    return result.toUIMessageStreamResponse({
      originalMessages: messages,
    });
  } catch (error) {
    console.error('AI Stylist request failed', error);
    await refund();
    return json({ error: 'The AI Stylist is unavailable right now. Your credit was not used.' }, 503);
  }
}
