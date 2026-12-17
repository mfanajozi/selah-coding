"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "./Icon";
import { useAuth } from "./AuthProvider";
import { useProgress } from "./ProgressProvider";
import { apiFetch } from "@/lib/api";
import type { ChatMessage, Contact } from "@/lib/learnerTypes";
import { ROLE_SHORT_LABELS } from "@/lib/roles";

interface Selection {
  learnerId: string;
  contactId: string;
}

export function MessagesView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { profile } = useProgress();

  const requestedLearnerId = searchParams.get("learnerId");
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [selected, setSelected] = useState<Selection | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const isParent = profile?.role === "parent";

  const loadContacts = useCallback(async () => {
    try {
      const data = await apiFetch<{ contacts: Contact[] }>(
        "/api/messages/contacts"
      );
      setContacts(data.contacts);
      setError(null);

      setSelected((current) => {
        if (
          current &&
          data.contacts.some(
            (contact) =>
              contact.learnerId === current.learnerId &&
              contact.contactId === current.contactId
          )
        ) {
          return current;
        }
        const requested = requestedLearnerId
          ? data.contacts.find(
              (contact) => contact.learnerId === requestedLearnerId
            )
          : null;
        const first = requested ?? data.contacts[0];
        return first
          ? { learnerId: first.learnerId, contactId: first.contactId }
          : null;
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your contacts."
      );
    } finally {
      setLoading(false);
    }
  }, [requestedLearnerId]);

  useEffect(() => {
    void loadContacts();
  }, [loadContacts]);

  const loadThread = useCallback(async () => {
    if (!selected) return;
    try {
      const data = await apiFetch<{ messages: ChatMessage[] }>(
        `/api/messages?learnerId=${encodeURIComponent(
          selected.learnerId
        )}&contactId=${encodeURIComponent(selected.contactId)}`
      );
      setMessages(data.messages);
      setError(null);

      setContacts((current) =>
        current
          ? current.map((contact) =>
              contact.learnerId === selected.learnerId &&
              contact.contactId === selected.contactId
                ? { ...contact, unreadCount: 0 }
                : contact
            )
          : current
      );

      await apiFetch("/api/messages/read", {
        method: "POST",
        body: JSON.stringify(selected),
      }).catch(() => undefined);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load this conversation."
      );
    } finally {
      setThreadLoading(false);
    }
  }, [selected]);

  useEffect(() => {
    if (!selected) {
      setMessages([]);
      return;
    }
    setThreadLoading(true);
    void loadThread();
    const timer = window.setInterval(() => {
      void loadThread();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [selected, loadThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected || !body.trim()) return;
    setSending(true);
    setError(null);
    try {
      await apiFetch("/api/messages", {
        method: "POST",
        body: JSON.stringify({
          learnerId: selected.learnerId,
          recipientId: selected.contactId,
          body: body.trim(),
        }),
      });
      setBody("");
      await loadThread();
      await loadContacts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the message.");
    } finally {
      setSending(false);
    }
  };

  const grouped = useMemo(() => {
    const map = new Map<
      string,
      { learnerName: string; contacts: Contact[] }
    >();
    for (const contact of contacts ?? []) {
      const entry = map.get(contact.learnerId) ?? {
        learnerName: contact.learnerName,
        contacts: [],
      };
      entry.contacts.push(contact);
      map.set(contact.learnerId, entry);
    }
    return Array.from(map.entries());
  }, [contacts]);

  const selectedContact =
    contacts?.find(
      (contact) =>
        contact.learnerId === selected?.learnerId &&
        contact.contactId === selected?.contactId
    ) ?? null;

  return (
    <div className="app">
      <div className="hero" style={{ paddingBottom: 0 }}>
        <h1>Messages</h1>
        <p>
          {isParent
            ? "Message the facilitator assigned to your child. Conversations are kept per child so nothing gets mixed up."
            : "Message the parents or guardians of the learners assigned to you. Conversations are kept per learner."}
        </p>
      </div>

      {error ? <p className="authalert error">{error}</p> : null}

      {loading && !contacts ? (
        <div className="card" style={{ marginTop: 16 }}>
          <p style={{ color: "var(--ink-soft)" }}>Loading contacts...</p>
        </div>
      ) : contacts && contacts.length === 0 ? (
        <div className="card" style={{ marginTop: 16 }}>
          <h2>No contacts yet</h2>
          <p style={{ color: "var(--ink-soft)" }}>
            {isParent
              ? "Your children are not linked to a facilitator yet. Please ask the LMS administrator to link a facilitator to your child."
              : "You are not linked to any parents yet. The LMS administrator can link learners to you and their parents to those learners."}
          </p>
        </div>
      ) : (
        <div className="msgwrap">
          <aside className="msglist card">
            <div className="msglisthead">
              <h2>Conversations</h2>
              <button
                className="iconbtn"
                onClick={() => void loadContacts()}
                title="Refresh contacts"
              >
                <Icon name="refresh" size={20} />
              </button>
            </div>
            {grouped.map(([learnerId, group]) => (
              <div key={learnerId} className="msggroup">
                <div className="msggrouplabel">{group.learnerName}</div>
                {group.contacts.map((contact) => {
                  const active =
                    selected?.learnerId === contact.learnerId &&
                    selected?.contactId === contact.contactId;
                  return (
                    <button
                      key={`${contact.learnerId}:${contact.contactId}`}
                      className={`msgcontact ${active ? "active" : ""}`}
                      onClick={() =>
                        setSelected({
                          learnerId: contact.learnerId,
                          contactId: contact.contactId,
                        })
                      }
                    >
                      <span className="msgavatar">
                        {contact.contactName.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="msgcontactbody">
                        <span className="msgcontacttop">
                          <b>{contact.contactName}</b>
                          {contact.unreadCount ? (
                            <span className="unread">{contact.unreadCount}</span>
                          ) : null}
                        </span>
                        <span className="msgrole">
                          {ROLE_SHORT_LABELS[contact.contactRole]}
                        </span>
                        <span className="msgpreview">
                          {contact.lastMessage || "Start a conversation"}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </aside>

          <section className="msgpane card">
            {selected && selectedContact ? (
              <>
                <header className="msgpanehead">
                  <div>
                    <h2 style={{ marginBottom: 2 }}>
                      {selectedContact.contactName}
                    </h2>
                    <p style={{ margin: 0, color: "var(--ink-soft)" }}>
                      {ROLE_SHORT_LABELS[selectedContact.contactRole]} for{" "}
                      <b>{selectedContact.learnerName}</b>
                    </p>
                  </div>
                  <span className="chip">{selectedContact.contactEmail}</span>
                </header>

                <div className="msgthread">
                  {threadLoading && messages.length === 0 ? (
                    <p style={{ color: "var(--ink-soft)" }}>
                      Loading conversation...
                    </p>
                  ) : messages.length === 0 ? (
                    <p style={{ color: "var(--ink-soft)" }}>
                      No messages yet. Say hello and introduce yourself.
                    </p>
                  ) : (
                    messages.map((message) => {
                      const mine = message.senderId === user?.id;
                      return (
                        <div
                          key={message.id}
                          className={`msgbubble ${mine ? "mine" : ""}`}
                        >
                          <div className="msgbubbletext">{message.body}</div>
                          <div className="msgbubbletime">
                            {new Date(message.createdAt).toLocaleString()}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form className="msgform" onSubmit={send}>
                  <textarea
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    placeholder="Write a message..."
                    rows={2}
                    maxLength={2000}
                  />
                  <button
                    className="bigbtn green"
                    type="submit"
                    disabled={sending || !body.trim()}
                  >
                    <Icon name="send" size={20} /> {sending ? "Sending..." : "Send"}
                  </button>
                </form>
              </>
            ) : (
              <div className="msgempty">
                <Icon name="message" size={80} />
                <h2>Select a conversation</h2>
                <p style={{ color: "var(--ink-soft)" }}>
                  Choose a learner and contact on the left to start messaging.
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      <div className="footer-nav">
        <button className="iconbtn" onClick={() => router.push("/")}>
          <Icon name="back" size={22} />
          <span className="lbl">Home</span>
        </button>
      </div>
    </div>
  );
}
