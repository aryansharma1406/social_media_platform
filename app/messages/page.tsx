"use client"

import { useState, useEffect, useRef, useMemo, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { useMessages } from "@/lib/messages-context"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { MessageSquare, Send, Search, UserPlus, RefreshCw } from "lucide-react"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"

export default function MessagesPage() {
  const { user, isLoading: authLoading } = useAuth()
  const {
    conversations,
    messages,
    sendMessage,
    createConversation,
    markAsRead,
    getUnreadCount,
  } = useMessages()
  const router = useRouter()

  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null)
  const [messageContent, setMessageContent] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [showNewChat, setShowNewChat] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const lastMarkedConversationRef = useRef<string | null>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  // Memoize users list to avoid repeated localStorage reads
  const allUsersList = useMemo(() => {
    if (typeof window === "undefined" || !user) return []
    try {
      const users = JSON.parse(localStorage.getItem("users") || "[]")
      return users.filter((u: any) => u.id !== user.id)
    } catch (error) {
      console.error("Error loading users:", error)
      return []
    }
  }, [user])


  // Get conversation messages for selected conversation
  const conversationMessages = useMemo(() => {
    if (!selectedConversationId) return []
    const conversationMessages = messages[selectedConversationId] || []
    
    // Debug logging
    if (conversationMessages.length > 0) {
      console.log("Conversation messages:", {
        conversationId: selectedConversationId,
        messageCount: conversationMessages.length,
        messages: conversationMessages.map(m => ({
          id: m.id,
          senderId: m.senderId,
          content: m.content.substring(0, 20),
          currentUserId: user?.id,
          isOwn: m.senderId === user?.id
        }))
      })
    }
    
    // Sort messages by creation time
    return [...conversationMessages].sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )
  }, [selectedConversationId, messages, user?.id])

  // Mark conversation as read when selected
  useEffect(() => {
    if (selectedConversationId && lastMarkedConversationRef.current !== selectedConversationId) {
      lastMarkedConversationRef.current = selectedConversationId
      markAsRead(selectedConversationId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConversationId]) // Only depend on selectedConversationId

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (selectedConversationId && conversationMessages.length > 0) {
      // Use setTimeout to ensure DOM is updated
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
      }, 100)
    }
  }, [conversationMessages.length, selectedConversationId]) // Only depend on length, not the array

  // Focus input when conversation is selected
  useEffect(() => {
    if (selectedConversationId && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus()
      }, 100)
    }
  }, [selectedConversationId])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedConversationId || !messageContent.trim()) return

    try {
      await sendMessage(selectedConversationId, messageContent)
      setMessageContent("")
    } catch (error) {
      console.error("Error sending message:", error)
    }
  }

  const handleStartConversation = (participantId: string) => {
    const conversationId = createConversation(participantId)
    setSelectedConversationId(conversationId)
    setShowNewChat(false)
    setSearchQuery("")
  }

  const getConversationParticipant = useCallback((conversation: any) => {
    if (!user) return null
    const participantId = conversation.participants.find((id: string) => id !== user.id)
    if (!participantId) return null

    return allUsersList.find((u: any) => u.id === participantId)
  }, [user, allUsersList])

  const getSelectedConversationParticipant = useMemo(() => {
    if (!selectedConversationId || !user) return null
    const conversation = conversations.find((c) => c.id === selectedConversationId)
    if (!conversation) return null
    const participantId = conversation.participants.find((id: string) => id !== user.id)
    if (!participantId) return null
    return allUsersList.find((u: any) => u.id === participantId)
  }, [selectedConversationId, user, conversations, allUsersList])

  // Filter conversations for current user
  const userConversations = conversations
    .filter((conv) => user && conv.participants.includes(user.id))
    .sort((a, b) => {
      const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : new Date(a.createdAt).getTime()
      const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : new Date(b.createdAt).getTime()
      return bTime - aTime
    })

  // Filter users for new chat
  const filteredUsers = allUsersList.filter((u) => {
    if (!searchQuery.trim()) return true
    const query = searchQuery.toLowerCase()
    return (
      u.name?.toLowerCase().includes(query) ||
      u.username?.toLowerCase().includes(query) ||
      u.email?.toLowerCase().includes(query)
    )
  })


  if (authLoading || !user) {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto max-w-6xl px-4 md:px-6 py-8">
        <div className="flex gap-4 h-[calc(100vh-8rem)]">
          {/* Conversations List */}
          <div className="w-full md:w-80 flex flex-col border-r border-border">
            <div className="p-4 border-b border-border flex items-center justify-between gap-2">
              <h1 className="text-2xl font-bold">Messages</h1>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => window.location.reload()}
                  className="shrink-0"
                  title="Refresh messages"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowNewChat(!showNewChat)}
                  className="shrink-0"
                  title="New conversation"
                >
                  <UserPlus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* New Chat Search */}
            {showNewChat && (
              <div className="p-4 border-b border-border">
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <ScrollArea className="h-48">
                  <div className="space-y-2">
                    {filteredUsers.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No users found</p>
                    ) : (
                      filteredUsers.map((u) => (
                        <button
                          key={u.id}
                          onClick={() => handleStartConversation(u.id)}
                          className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors text-left"
                        >
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={u.avatar} alt={u.name} />
                            <AvatarFallback>{u.name?.charAt(0).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{u.name}</p>
                            <p className="text-sm text-muted-foreground truncate">@{u.username}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>
            )}

            {/* Conversations */}
            <ScrollArea className="flex-1">
              {userConversations.length === 0 ? (
                <div className="p-8 text-center">
                  <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No conversations yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Start a new conversation to begin messaging
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {userConversations.map((conversation) => {
                    const participant = getConversationParticipant(conversation)
                    if (!participant) return null

                    const isSelected = conversation.id === selectedConversationId
                    const unreadCount = conversation.unreadCount

                    return (
                      <button
                        key={conversation.id}
                        onClick={() => setSelectedConversationId(conversation.id)}
                        className={`w-full p-4 hover:bg-muted/50 transition-colors text-left ${
                          isSelected ? "bg-muted" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <Avatar className="h-12 w-12">
                              <AvatarImage src={participant.avatar} alt={participant.name} />
                              <AvatarFallback>{participant.name?.charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            {unreadCount > 0 && (
                              <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                                {unreadCount > 9 ? "9+" : unreadCount}
                              </span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <p className="font-semibold truncate">{participant.name}</p>
                              {conversation.lastMessageAt && (
                                <span className="text-xs text-muted-foreground shrink-0 ml-2">
                                  {formatDistanceToNow(new Date(conversation.lastMessageAt), {
                                    addSuffix: true,
                                  })}
                                </span>
                              )}
                            </div>
                            {conversation.lastMessage && (
                              <p
                                className={`text-sm truncate ${
                                  unreadCount > 0 ? "font-medium" : "text-muted-foreground"
                                }`}
                              >
                                {conversation.lastMessage.senderId === user.id ? "You: " : ""}
                                {conversation.lastMessage.content}
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Chat Area */}
          <div className="flex-1 flex flex-col">
            {selectedConversationId ? (
              <>
                {/* Chat Header */}
                {getSelectedConversationParticipant ? (
                  <div className="p-4 border-b border-border flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={getSelectedConversationParticipant.avatar} alt={getSelectedConversationParticipant.name} />
                      <AvatarFallback>{getSelectedConversationParticipant.name?.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{getSelectedConversationParticipant.name}</p>
                      <p className="text-sm text-muted-foreground">@{getSelectedConversationParticipant.username}</p>
                    </div>
                  </div>
                ) : null}

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    {conversationMessages.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No messages yet. Start the conversation!</p>
                      </div>
                    ) : (
                      conversationMessages.map((message) => {
                        const isOwnMessage = message.senderId === user.id
                        const sender = isOwnMessage
                          ? user
                          : allUsersList.find((u: any) => u.id === message.senderId) || user

                        return (
                          <div
                            key={message.id}
                            className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`flex items-start gap-2 max-w-[70%] ${
                                isOwnMessage ? "flex-row-reverse" : "flex-row"
                              }`}
                            >
                              {!isOwnMessage && (
                                <Avatar className="h-8 w-8 shrink-0">
                                  <AvatarImage src={sender?.avatar} alt={sender?.name} />
                                  <AvatarFallback>{sender?.name?.charAt(0).toUpperCase()}</AvatarFallback>
                                </Avatar>
                              )}
                              <div
                                className={`rounded-lg px-4 py-2 ${
                                  isOwnMessage
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted text-foreground"
                                }`}
                              >
                                <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                                <p
                                  className={`text-xs mt-1 ${
                                    isOwnMessage ? "text-primary-foreground/70" : "text-muted-foreground"
                                  }`}
                                >
                                  {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                                </p>
                              </div>
                            </div>
                          </div>
                        )
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Message Input */}
                <form onSubmit={handleSendMessage} className="p-4 border-t border-border">
                  <div className="flex gap-2">
                    <Input
                      ref={inputRef}
                      placeholder="Type a message..."
                      value={messageContent}
                      onChange={(e) => setMessageContent(e.target.value)}
                      className="flex-1"
                    />
                    <Button type="submit" disabled={!messageContent.trim()}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
        <Card>
          <CardContent className="py-16 text-center space-y-4">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto">
              <MessageSquare className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="space-y-2">
                      <h2 className="text-2xl font-bold">Select a conversation</h2>
                      <p className="text-muted-foreground">
                        Choose a conversation from the list or start a new one
                      </p>
            </div>
          </CardContent>
        </Card>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
