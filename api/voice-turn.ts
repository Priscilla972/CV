import { handleVoiceTurn, type VoiceTurnInput } from "../lib/priscillaVoiceServer";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as VoiceTurnInput;
    const result = await handleVoiceTurn(body);
    return Response.json(result, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to process voice turn on the server.";
    return Response.json({ error: message }, { status: 500 });
  }
}
