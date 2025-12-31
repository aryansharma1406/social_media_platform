"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { useNotifications } from "@/lib/notification-context"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Heart, MessageCircle, UserPlus, Settings, Search, Trash2, Filter, X, CheckCheck, Archive, MoreVertical } from "lucide-react"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"

type FilterType = "all" | "like" | "comment" | "follow" | "unread"

export default function NotificationsPage() {
  const { user, isLoading } = useAuth()
  const { getUserNotifications, markAsRead, markAllAsRead, getUnreadCount, deleteNotification } = useNotifications()
  const router = useRouter()
  
  const [filter, setFilter] = useState<FilterType>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([])
  const [isSelectionMode, setIsSelectionMode] = useState(false)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  if (isLoading || !user) {
    return null
  }

  const userNotifications = getUserNotifications()
  const unreadCount = getUnreadCount()

  const users = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("users") || "[]") : []
  const getUserById = (userId: string) => users.find((u: any) => u.id === userId)

  // Filter notifications
  const filteredNotifications = userNotifications.filter((notification) => {
    // Filter by type
    if (filter === "unread" && notification.read) return false
    if (filter !== "all" && filter !== "unread" && notification.type !== filter) return false

    // Filter by search query
    if (searchQuery) {
      const sender = getUserById(notification.senderId)
      if (!sender) return false
      const searchLower = searchQuery.toLowerCase()
      return (
        sender.name.toLowerCase().includes(searchLower) ||
        sender.username.toLowerCase().includes(searchLower) ||
        notification.message.toLowerCase().includes(searchLower)
      )
    }

    return true
  })

  // Group notifications by sender and type
  const groupedNotifications = filteredNotifications.reduce((acc, notification) => {
    const key = `${notification.senderId}-${notification.type}-${notification.postId || "no-post"}`
    if (!acc[key]) {
      acc[key] = []
    }
    acc[key].push(notification)
    return acc
  }, {} as Record<string, typeof userNotifications>)

  const getIcon = (type: string) => {
    switch (type) {
      case "like":
        return <Heart className="h-5 w-5 text-red-500" />
      case "comment":
        return <MessageCircle className="h-5 w-5 text-blue-500" />
      case "follow":
        return <UserPlus className="h-5 w-5 text-green-500" />
      default:
        return null
    }
  }

  const handleSelectNotification = (id: string) => {
    setSelectedNotifications(prev =>
      prev.includes(id) ? prev.filter(nId => nId !== id) : [...prev, id]
    )
  }

  const handleBulkDelete = () => {
    selectedNotifications.forEach(id => deleteNotification(id))
    setSelectedNotifications([])
    setIsSelectionMode(false)
  }

  const handleBulkMarkAsRead = () => {
    selectedNotifications.forEach(id => markAsRead(id))
    setSelectedNotifications([])
    setIsSelectionMode(false)
  }

  const renderNotificationGroup = (key: string, notifications: typeof userNotifications) => {
    const firstNotification = notifications[0]
    const sender = getUserById(firstNotification.senderId)
    if (!sender) return null

    const count = notifications.length
    const hasUnread = notifications.some(n => !n.read)

    return (
      <Card
        key={key}
        className={`cursor-pointer transition-all hover:shadow-md ${
          hasUnread ? "bg-primary/5 border-primary/20" : ""
        } ${selectedNotifications.includes(firstNotification.id) ? "ring-2 ring-primary" : ""}`}
        onClick={() => {
          if (isSelectionMode) {
            handleSelectNotification(firstNotification.id)
          } else {
            notifications.forEach(n => markAsRead(n.id))
            if (firstNotification.postId) {
              router.push(`/feed`)
            } else if (firstNotification.type === "follow") {
              router.push(`/profile/${sender.username}`)
            }
          }
        }}
      >
        <CardContent className="py-4">
          <div className="flex gap-4 items-start">
            {isSelectionMode && (
              <div className="flex items-center pt-1">
                <input
                  type="checkbox"
                  checked={selectedNotifications.includes(firstNotification.id)}
                  onChange={() => handleSelectNotification(firstNotification.id)}
                  className="h-4 w-4 rounded border-gray-300"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
            
            <Avatar className="h-12 w-12 ring-2 ring-background">
              <AvatarImage src={sender.avatar || "/placeholder.svg"} alt={sender.name} />
              <AvatarFallback>{sender.name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <p className="text-sm">
                    <Link
                      href={`/profile/${sender.username}`}
                      className="font-semibold hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {sender.name}
                    </Link>
                    {count > 1 && (
                      <span className="text-muted-foreground"> and {count - 1} other{count > 2 ? "s" : ""}</span>
                    )}
                    {" "}
                    <span className="text-muted-foreground">{firstNotification.message}</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                    {formatDistanceToNow(new Date(firstNotification.createdAt), { addSuffix: true })}
                    {hasUnread && (
                      <Badge variant="default" className="h-5 text-xs">New</Badge>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {getIcon(firstNotification.type)}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {!firstNotification.read && (
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation()
                          markAsRead(firstNotification.id)
                        }}>
                          <CheckCheck className="h-4 w-4 mr-2" />
                          Mark as read
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem 
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteNotification(firstNotification.id)
                        }}
                        className="text-red-600"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto max-w-2xl px-4 md:px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Notifications</h1>
            {unreadCount > 0 && (
              <p className="text-sm text-muted-foreground mt-1">
                {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => router.push("/notifications/settings")}
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Search and Filter Bar */}
        <div className="mb-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8"
                onClick={() => setSearchQuery("")}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          <div className="flex flex-wrap gap-2 items-center justify-between">
            <div className="flex flex-wrap gap-2">
              <Button
                variant={filter === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("all")}
              >
                All
              </Button>
              <Button
                variant={filter === "unread" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("unread")}
              >
                Unread {unreadCount > 0 && `(${unreadCount})`}
              </Button>
              <Button
                variant={filter === "like" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("like")}
              >
                <Heart className="h-3 w-3 mr-1" />
                Likes
              </Button>
              <Button
                variant={filter === "comment" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("comment")}
              >
                <MessageCircle className="h-3 w-3 mr-1" />
                Comments
              </Button>
              <Button
                variant={filter === "follow" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("follow")}
              >
                <UserPlus className="h-3 w-3 mr-1" />
                Follows
              </Button>
            </div>

            <div className="flex gap-2">
              {isSelectionMode ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleBulkMarkAsRead}
                    disabled={selectedNotifications.length === 0}
                  >
                    <CheckCheck className="h-4 w-4 mr-1" />
                    Mark Read
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleBulkDelete}
                    disabled={selectedNotifications.length === 0}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsSelectionMode(false)
                      setSelectedNotifications([])
                    }}
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <>
                  {unreadCount > 0 && (
                    <Button variant="outline" size="sm" onClick={markAllAsRead}>
                      <CheckCheck className="h-4 w-4 mr-1" />
                      Mark all read
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsSelectionMode(true)}
                  >
                    Select
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Notifications List */}
        {filteredNotifications.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              {searchQuery ? (
                <>
                  <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-lg text-muted-foreground">No notifications found</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Try adjusting your search or filters
                  </p>
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => {
                      setSearchQuery("")
                      setFilter("all")
                    }}
                  >
                    Clear filters
                  </Button>
                </>
              ) : (
                <>
                  <div className="text-6xl mb-4">🔔</div>
                  <p className="text-lg text-muted-foreground">No notifications yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    When someone likes, comments, or follows you, you'll see it here
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {Object.entries(groupedNotifications).map(([key, notifications]) =>
              renderNotificationGroup(key, notifications)
            )}
          </div>
        )}
      </main>
    </div>
  )
}