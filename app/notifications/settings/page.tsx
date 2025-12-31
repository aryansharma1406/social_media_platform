"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
import { useAuth } from "./auth-context"

export interface Notification {
  id: string
  senderId: string
  type: "like" | "comment" | "follow" | "mention"
  message: string
  postId?: string
  read: boolean
  createdAt: string
  archived?: boolean
}

interface NotificationContextType {
  getUserNotifications: () => Notification[]
  addNotification: (notification: Omit<Notification, "id" | "createdAt" | "read">) => void
  markAsRead: (notificationId: string) => void
  markAllAsRead: () => void
  getUnreadCount: () => number
  deleteNotification: (notificationId: string) => void
  deleteAllNotifications: () => void
  archiveNotification: (notificationId: string) => void
  getArchivedNotifications: () => Notification[]
  clearOldNotifications: (days: number) => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])

  // Load notifications from localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("notifications")
      if (stored) {
        setNotifications(JSON.parse(stored))
      }
    }
  }, [])

  // Save notifications to localStorage whenever they change
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("notifications", JSON.stringify(notifications))
    }
  }, [notifications])

  // Auto-archive old notifications (30 days)
  useEffect(() => {
    if (user) {
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      
      setNotifications(prev =>
        prev.map(notification => {
          const notificationDate = new Date(notification.createdAt)
          if (notificationDate < thirtyDaysAgo && !notification.archived) {
            return { ...notification, archived: true }
          }
          return notification
        })
      )
    }
  }, [user])

  const getUserNotifications = () => {
    if (!user) return []
    
    // Get user settings to filter notifications
    const settings = typeof window !== "undefined" 
      ? JSON.parse(localStorage.getItem(`notification_settings_${user.id}`) || '{}')
      : {}

    return notifications
      .filter(n => {
        // Filter by recipient
        const isForUser = n.type === "follow" 
          ? n.senderId !== user.id // For follows, we're the recipient
          : true // For likes/comments, check postId ownership separately
        
        if (!isForUser) return false

        // Filter by archived status
        if (n.archived) return false

        // Filter by user settings
        if (settings.doNotDisturb) return false
        if (n.type === "like" && settings.likes === false) return false
        if (n.type === "comment" && settings.comments === false) return false
        if (n.type === "follow" && settings.follows === false) return false
        if (n.type === "mention" && settings.mentions === false) return false

        return true
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }

  const addNotification = (notification: Omit<Notification, "id" | "createdAt" | "read">) => {
    const newNotification: Notification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      read: false,
      archived: false,
    }

    setNotifications(prev => [newNotification, ...prev])

    // Play notification sound if enabled
    if (user) {
      const settings = typeof window !== "undefined"
        ? JSON.parse(localStorage.getItem(`notification_settings_${user.id}`) || '{}')
        : {}
      
      if (settings.soundEnabled && typeof window !== "undefined") {
        // You can add audio playback here
        // const audio = new Audio('/notification-sound.mp3')
        // audio.play().catch(() => {})
      }
    }
  }

  const markAsRead = (notificationId: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === notificationId ? { ...n, read: true } : n))
    )
  }

  const markAllAsRead = () => {
    if (!user) return
    setNotifications(prev =>
      prev.map(n => ({ ...n, read: true }))
    )
  }

  const getUnreadCount = () => {
    return getUserNotifications().filter(n => !n.read).length
  }

  const deleteNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId))
  }

  const deleteAllNotifications = () => {
    if (!user) return
    setNotifications(prev => 
      prev.filter(n => {
        // Keep notifications for other users
        return n.type === "follow" ? n.senderId === user.id : false
      })
    )
  }

  const archiveNotification = (notificationId: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === notificationId ? { ...n, archived: true } : n))
    )
  }

  const getArchivedNotifications = () => {
    if (!user) return []
    return notifications
      .filter(n => n.archived === true)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }

  const clearOldNotifications = (days: number) => {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - days)
    
    setNotifications(prev =>
      prev.filter(n => new Date(n.createdAt) >= cutoffDate)
    )
  }

  return (
    <NotificationContext.Provider
      value={{
        getUserNotifications,
        addNotification,
        markAsRead,
        markAllAsRead,
        getUnreadCount,
        deleteNotification,
        deleteAllNotifications,
        archiveNotification,
        getArchivedNotifications,
        clearOldNotifications,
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