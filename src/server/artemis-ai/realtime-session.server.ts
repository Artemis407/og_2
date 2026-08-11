export type RealtimeSessionSpec = Record<string, unknown>;

export async function exchangeRealtimeOffer(apiKey:string, offer:string, session:RealtimeSessionSpec){
  const form=new FormData(); form.set("sdp",offer); form.set("session",JSON.stringify(session));
  const upstream=await fetch("https://api.openai.com/v1/realtime/calls",{method:"POST",headers:{authorization:`Bearer ${apiKey}`},body:form,signal:AbortSignal.timeout(15_000)});
  const answer=await upstream.text();
  if(!upstream.ok) throw new Error(`Artemis Voice session failed (${upstream.status})`);
  return answer;
}
