"use client"

import type React from "react"

import { createContext, useContext, useState, useEffect } from "react"
import { useAuth } from "./auth-context"

export interface Notification {
  id: string
  recipientId: string
  senderId: string
  type: "like" | "comment" | "follow"
  postId?: string
  message: string
  read: boolean
  createdAt: string
}

interface NotificationContextType {
  notifications: Notification[]
  createNotification: (recipientId: string, type: Notification["type"], postId?: string) => void
  markAsRead: (notificationId: string) => void
  markAllAsRead: () => void
  getUnreadCount: () => number
  getUserNotifications: () => Notification[]
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const { user } = useAuth()

  useEffect(() => {
    const storedNotifications = localStorage.getItem("notifications")
    if (storedNotifications) {
      setNotifications(JSON.parse(storedNotifications))
    }
  }, [])

  const saveNotifications = (updatedNotifications: Notification[]) => {
    setNotifications(updatedNotifications)
    localStorage.setItem("notifications", JSON.stringify(updatedNotifications))
  }

  const createNotification = (recipientId: string, type: Notification["type"], postId?: string) => {
    if (!user || user.id === recipientId) return

    let message = ""
    switch (type) {
      case "like":
        message = "liked your post"
        break
      case "comment":
        message = "commented on your post"
        break
      case "follow":
        message = "started following you"
        break
    }

    const newNotification: Notification = {
      id: Date.now().toString(),
      recipientId,
      senderId: user.id,
      type,
      postId,
      message,
      read: false,
      createdAt: new Date().toISOString(),
    }

    saveNotifications([newNotification, ...notifications])
  }

  const markAsRead = (notificationId: string) => {
    const updated = notifications.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    saveNotifications(updated)
  }

  const markAllAsRead = () => {
    if (!user) return
    const updated = notifications.map((n) => (n.recipientId === user.id ? { ...n, read: true } : n))
    saveNotifications(updated)
  }

  const getUnreadCount = () => {
    if (!user) return 0
    return notifications.filter((n) => n.recipientId === user.id && !n.read).length
  }

  const getUserNotifications = () => {
    if (!user) return []
    return notifications
      .filter((n) => n.recipientId === user.id)
      .sort((a, b) => {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })
  }

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        createNotification,
        markAsRead,
        markAllAsRead,
        getUnreadCount,
        getUserNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (context === undefined) {
    throw new Error("useNotifications must be used within a NotificationProvider")
  }
  return context
}
