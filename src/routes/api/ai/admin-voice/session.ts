import { createFileRoute } from "@tanstack/react-router";
import { isArtemisRealtimeVoice } from "@/lib/artemis-ai/voice-config";

export const Route=createFileRoute("/api/ai/admin-voice/session")({server:{handlers:{POST:async({request})=>{
 try{
  if(!request.headers.get("content-type")?.includes("application/sdp")) return Response.json({error:"Expected WebRTC SDP"},{status:415});
  const offer=await request.text(); if(!offer||offer.length>65536) return Response.json({error:"Invalid WebRTC offer"},{status:400});
  const {readArtemisUserSession,hasArtemisPermission}=await import("@/server/auth/session.server"); const person=await readArtemisUserSession();
  const {readAdminSession}=await import("@/server/vicidial/admin-session.server"); const admin=await readAdminSession();
  if(!hasArtemisPermission(person,"command_center.access")&&!admin) return Response.json({error:"Authenticated administrator required"},{status:401});
  const {readArtemisAiConfig}=await import("@/server/artemis-ai/config.server"); const config=readArtemisAiConfig();
  const {readVoiceStyleConfig}=await import("@/server/artemis-ai/voice-style.server"); const style=readVoiceStyleConfig();
  if(!config.aiEnabled||!config.apiKey) return Response.json({error:"Artemis Voice is unavailable"},{status:503});
  const requested=request.headers.get("x-artemis-voice")?.trim()||config.voice; const voice=isArtemisRealtimeVoice(requested)?requested:"marin";
  const session={type:"realtime",model:config.voiceModel,instructions:[
   "You are the Command Center AI, Artemis's distinct administrative intelligence. You share Artemis's approved personality and terminology, but never claim to be the Cockpit call agent and never access Cockpit private conversations or transient call state.",
   style.instructions,
   "Prioritize read-oriented business analysis. Never send messages, place calls, change CRM or infrastructure, delete data, or perform administrative mutations without an authenticated Artemis approval workflow and tool confirmation.",
   `Authenticated administrator: ${JSON.stringify(person?{id:person.userId,displayName:person.displayName,role:person.role}:{id:admin!.user,displayName:admin!.fullName||admin!.user,userLevel:admin!.userLevel})}`,
  ].join("\n"),audio:{input:{transcription:{model:config.models.transcription,language:"en"},turn_detection:{type:"semantic_vad",eagerness:"medium",create_response:true,interrupt_response:true}},output:{voice}},tools:[
   {type:"function",name:"resolve_email_recipient",description:"Resolve an email recipient without guessing an ambiguous identity.",parameters:{type:"object",additionalProperties:false,properties:{query:{type:"string"},crmContext:{type:"object",additionalProperties:true}},required:["query"]}},
   {type:"function",name:"draft_customer_email",description:"Create an email draft for review. This never sends; ask for explicit confirmation afterward.",parameters:{type:"object",additionalProperties:false,properties:{instruction:{type:"string"},recipient:{type:"object",additionalProperties:false,properties:{email:{type:"string"},name:{type:"string"}},required:["email"]},crmContext:{type:"object",additionalProperties:true}},required:["instruction","recipient"]}},
   {type:"function",name:"send_email",description:"Send a saved draft only after explicit user confirmation, using its one-time confirmation token.",parameters:{type:"object",additionalProperties:false,properties:{draftId:{type:"string"},confirmationToken:{type:"string"}},required:["draftId","confirmationToken"]}},
   {type:"function",name:"open_email_composer",description:"Open the canonical Artemis email composer without sending.",parameters:{type:"object",additionalProperties:false,properties:{},required:[]}},
  ],tool_choice:"auto"};
  const {exchangeRealtimeOffer}=await import("@/server/artemis-ai/realtime-session.server"); const answer=await exchangeRealtimeOffer(config.apiKey,offer,session);
  return new Response(answer,{headers:{"content-type":"application/sdp","cache-control":"no-store, private","x-artemis-agent-id":"command_center_ai","x-artemis-voice-style":config.voiceStyle,"x-artemis-output-gain":String(config.voiceOutputGain)}});
 }catch(error){const message=error instanceof Error?error.message:"Voice session unavailable";return Response.json({error:message},{status:/authenticated administrator/i.test(message)?401:503})}
}}}});
