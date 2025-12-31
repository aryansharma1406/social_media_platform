"use client"

import type React from "react"

import { createContext, useContext, useState, useEffect, useCallback } from "react"
import { useAuth } from "./auth-context"

export interface Message {
  id: string
  conversationId: string
  senderId: string
  content: string
  createdAt: string
  read: boolean
}

export interface Conversation {
  id: string
  participants: string[] // Array of user IDs
  lastMessage?: Message
  lastMessageAt?: string
  unreadCount: number
  createdAt: string
}

interface MessagesContextType {
  conversations: Conversation[]
  messages: { [conversationId: string]: Message[] }
  sendMessage: (conversationId: string, content: string) => Promise<void>
  createConversation: (participantId: string) => string
  getConversation: (conversationId: string) => Conversation | undefined
  getMessages: (conversationId: string) => Message[]
  markAsRead: (conversationId: string) => void
  getUnreadCount: () => number
}

const MessagesContext = createContext<MessagesContextType | undefined>(undefined)

export function MessagesProvider({ children }: { children: React.ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [messages, setMessages] = useState<{ [conversationId: string]: Message[] }>({})
  const { user } = useAuth()

  // Load conversations and messages from localStorage
  const loadMessages = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        const storedConversations = localStorage.getItem("conversations")
        if (storedConversations) {
          setConversations(JSON.parse(storedConversations))
        }

        const storedMessages = localStorage.getItem("messages")
        if (storedMessages) {
          setMessages(JSON.parse(storedMessages))
        }
      } catch (error) {
        console.error("Error loading messages:", error)
      }
    }
  }, [])

  useEffect(() => {
    loadMessages()
  }, [loadMessages])

  // Reload messages when user changes (for testing with multiple accounts)
  useEffect(() => {
    if (user) {
      loadMessages()
    }
  }, [user?.id, loadMessages])

  // Periodically refresh messages to catch new ones
  useEffect(() => {
    const interval = setInterval(() => {
      loadMessages()
    }, 2000) // Refresh every 2 seconds

    return () => clearInterval(interval)
  }, [loadMessages])

  // Save conversations to localStorage
  const saveConversations = useCallback((updatedConversations: Conversation[]) => {
    setConversations(updatedConversations)
    localStorage.setItem("conversations", JSON.stringify(updatedConversations))
  }, [])

  // Save messages to localStorage
  const saveMessages = useCallback((updatedMessages: { [conversationId: string]: Message[] }) => {
    setMessages(updatedMessages)
    localStorage.setItem("messages", JSON.stringify(updatedMessages))
  }, [])

  // Get or create conversation between current user and another user
  const createConversation = useCallback((participantId: string): string => {
    if (!user) throw new Error("User must be logged in")

    // Check if conversation already exists
    const existingConversation = conversations.find((conv) => {
      const participants = new Set(conv.participants)
      return participants.has(user.id) && participants.has(participantId) && conv.participants.length === 2
    })

    if (existingConversation) {
      return existingConversation.id
    }

    // Create new conversation
    const newConversation: Conversation = {
      id: Date.now().toString(),
      participants: [user.id, participantId],
      unreadCount: 0,
      createdAt: new Date().toISOString(),
    }

    const updatedConversations = [...conversations, newConversation]
    saveConversations(updatedConversations)

    // Initialize messages array for this conversation
    const updatedMessages = { ...messages, [newConversation.id]: [] }
    saveMessages(updatedMessages)

    return newConversation.id
  }, [user, conversations, messages, saveConversations, saveMessages])

  // Send a message
  const sendMessage = useCallback(async (conversationId: string, content: string) => {
    if (!user) throw new Error("User must be logged in")
    if (!content.trim()) throw new Error("Message cannot be empty")

    const newMessage: Message = {
      id: Date.now().toString(),
      conversationId,
      senderId: user.id,
      content: content.trim(),
      createdAt: new Date().toISOString(),
      read: false,
    }

    // Add message to conversation
    const conversationMessages = messages[conversationId] || []
    const updatedMessages = {
      ...messages,
      [conversationId]: [...conversationMessages, newMessage],
    }
    saveMessages(updatedMessages)
    
    console.log("Message sent:", {
      conversationId,
      senderId: user.id,
      messageCount: updatedMessages[conversationId].length,
      allMessages: updatedMessages[conversationId].map(m => ({
        id: m.id,
        senderId: m.senderId,
        content: m.content.substring(0, 30)
      }))
    })

    // Update conversation's last message
    const updatedConversations = conversations.map((conv) => {
      if (conv.id === conversationId) {
        // Find the recipient (the other participant)
        const recipientId = conv.participants.find((p) => p !== user.id)
        // Increment unread count for the recipient
        const newUnreadCount = recipientId ? conv.unreadCount + 1 : conv.unreadCount
        return {
          ...conv,
          lastMessage: newMessage,
          lastMessageAt: newMessage.createdAt,
          unreadCount: newUnreadCount,
        }
      }
      return conv
    })
    saveConversations(updatedConversations)
  }, [user, conversations, messages, saveConversations, saveMessages])

  // Get conversation by ID
  const getConversation = useCallback((conversationId: string): Conversation | undefined => {
    return conversations.find((conv) => conv.id === conversationId)
  }, [conversations])

  // Get messages for a conversation
  const getMessages = useCallback((conversationId: string): Message[] => {
    return messages[conversationId] || []
  }, [messages])

  // Mark messages in a conversation as read
  const markAsRead = useCallback((conversationId: string) => {
    if (!user) return

    // Mark messages as read
    const conversationMessages = messages[conversationId] || []
    const updatedMessages = {
      ...messages,
      [conversationId]: conversationMessages.map((msg) =>
        msg.senderId !== user.id ? { ...msg, read: true } : msg
      ),
    }
    saveMessages(updatedMessages)

    // Update conversation unread count
    const updatedConversations = conversations.map((conv) => {
      if (conv.id === conversationId) {
        return { ...conv, unreadCount: 0 }
      }
      return conv
    })
    saveConversations(updatedConversations)
  }, [user, conversations, messages, saveConversations, saveMessages])

  // Get total unread count
  const getUnreadCount = useCallback((): number => {
    if (!user) return 0
    return conversations
      .filter((conv) => conv.participants.includes(user.id))
      .reduce((total, conv) => total + conv.unreadCount, 0)
  }, [user, conversations])

  return (
    <MessagesContext.Provider
      value={{
        conversations,
        messages,
        sendMessage,
        createConversation,
        getConversation,
        getMessages,
        markAsRead,
        getUnreadCount,
      }}
    >
      {children}
    </MessagesContext.Provider>
  )
}

export function useMessages() {
  const context = useContext(MessagesContext)
  if (context === undefined) {
    throw new Error("useMessages must be used within a MessagesProvider")
  }
  return context
}

