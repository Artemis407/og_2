/**
 * Unified conversation + calling contracts and mock data.
 *
 * One conversation model spans SMS, email, voice calls, AI interactions and
 * human notes so the inbox and contact timeline share a single shape.
 */

export type ConversationChannel = "sms" | "email" | "voice" | "ai" | "note";

export type ConversationMessage = {
  id: string;
  channel: ConversationChannel;
  direction: "inbound" | "outbound" | "internal";
  preview: string;
  at: string;
  author: string;
};

export type Conversation = {
  id: string;
  contact: string;
  channel: ConversationChannel;
  lastMessage: string;
  at: string;
  unread: boolean;
  assignee: string;
  messages: ConversationMessage[];
};

export type CallRecord = {
  id: string;
  contact: string;
  agent: string;
  campaign: string;
  direction: "inbound" | "outbound";
  duration: string;
  disposition: string;
  recording: boolean;
  at: string;
};

const CONTACTS = ["Jennifer Davis", "Michael Brown", "Robert Wilson", "Amanda Martinez", "Karen Whitfield", "Daniel Cho"];
const CHANNELS: ConversationChannel[] = ["sms", "email", "voice", "ai", "note"];

export class MockConversationsService {
  async listConversations(): Promise<Conversation[]> {
    return CONTACTS.map((contact, i) => ({
      id: `conv-${i + 1}`,
      contact,
      channel: CHANNELS[i % CHANNELS.length],
      lastMessage: [
        "Sounds good — Thursday at 10 works.",
        "Can you resend the design package?",
        "Call completed · 04:12 · Appointment set",
        "Artemis qualified this lead (score 87).",
        "Homeowner wants travertine decking.",
      ][i % 5],
      at: `${1 + i}m ago`,
      unread: i < 3,
      assignee: i % 2 === 0 ? "Agent Echo" : "D. Remington",
      messages: [
        { id: `m-${i}-1`, channel: "sms", direction: "outbound", preview: "Confirming your consultation.", at: "3:02 PM", author: "Agent Echo" },
        { id: `m-${i}-2`, channel: "sms", direction: "inbound", preview: "Thursday at 10 works.", at: "3:06 PM", author: contact },
        { id: `m-${i}-3`, channel: "note", direction: "internal", preview: "Wants saltwater system.", at: "3:08 PM", author: "D. Remington" },
      ],
    }));
  }

  async listCalls(): Promise<CallRecord[]> {
    return CONTACTS.map((contact, i) => ({
      id: `call-${i + 1}`,
      contact,
      agent: ["Orion", "Nova", "Echo", "Sage"][i % 4],
      campaign: ["Pool Remodel — FL", "New Build — TX"][i % 2],
      direction: i % 3 === 0 ? "inbound" : "outbound",
      duration: ["04:12", "02:38", "01:57", "03:45", "00:31", "02:33"][i % 6],
      disposition: ["Appointment", "Interested", "Follow Up", "Not Interested"][i % 4],
      recording: i % 4 !== 3,
      at: `${2 + i}:1${i} PM`,
    }));
  }
}

export const conversationsService = new MockConversationsService();
