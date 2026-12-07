'use client';

import { useState, useEffect, useCallback } from 'react';
import { getConversations, getChatThread, ChatConversation, ChatMessage } from '@/lib/actions/chat';

function startVisiblePolling(fn: () => void, intervalMs: number) {
  fn();
  const interval = setInterval(() => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    fn();
  }, intervalMs);

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') fn();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  return () => {
    clearInterval(interval);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  };
}

export function useConversationList(firebaseUid: string | undefined | null) {
  const [convoState, setConvoState] = useState<{
    uid: string | null;
    conversations: ChatConversation[];
  }>({ uid: null, conversations: [] });

  useEffect(() => {
    if (!firebaseUid) return;

    let cancelled = false;
    const fetchConvos = async () => {
      try {
        const data = await getConversations(firebaseUid);
        if (!cancelled) {
          setConvoState({ uid: firebaseUid, conversations: data });
        }
      } catch (err) {
        console.error("Failed to fetch conversations", err);
        if (!cancelled) {
          setConvoState((prev) =>
            prev.uid === firebaseUid ? prev : { uid: firebaseUid, conversations: [] }
          );
        }
      }
    };

    const stopPolling = startVisiblePolling(fetchConvos, 30000);
    return () => {
      cancelled = true;
      stopPolling();
    };
  }, [firebaseUid]);

  const conversations = firebaseUid && convoState.uid === firebaseUid ? convoState.conversations : [];
  const isLoading = Boolean(firebaseUid) && convoState.uid !== firebaseUid;

  return { conversations, isLoading };
}

export function useChatThread(conversationId: string | null, firebaseUid: string | undefined | null) {
  const activeKey = conversationId && firebaseUid ? `${conversationId}:${firebaseUid}` : null;
  const [threadState, setThreadState] = useState<{
    key: string | null;
    messages: ChatMessage[];
  }>({ key: null, messages: [] });

  useEffect(() => {
    if (!conversationId || !activeKey) return;

    let cancelled = false;
    const fetchThread = async () => {
      try {
        const data = await getChatThread(conversationId);
        if (!cancelled) {
          setThreadState({ key: activeKey, messages: data });
        }
      } catch (err) {
        console.error("Failed to fetch chat thread", err);
        if (!cancelled) {
          setThreadState((prev) =>
            prev.key === activeKey ? prev : { key: activeKey, messages: [] }
          );
        }
      }
    };

    const stopPolling = startVisiblePolling(fetchThread, 10000);
    return () => {
      cancelled = true;
      stopPolling();
    };
  }, [conversationId, activeKey]);

  const loadMoreMessages = useCallback(() => {}, []);
  const isLoadingMore = false;
  const hasMore = false;
  const messages = activeKey && threadState.key === activeKey ? threadState.messages : [];
  const isInitialLoading = !activeKey || threadState.key !== activeKey;

  return { messages, isInitialLoading, isLoadingMore, hasMore, loadMoreMessages };
}
