"use client"

import type React from "react"

import { useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useData } from "@/lib/data-context"
import { useNotifications } from "@/lib/notification-context"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Heart, MessageCircle, Trash2, Send, Bookmark, Edit, MoreVertical } from "lucide-react"
import Link from "next/link"
import type { Post } from "@/lib/data-context"
import { formatDistanceToNow } from "date-fns"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"

interface PostCardProps {
  post: Post
  author: {
    id: string
    name: string
    username: string
    avatar?: string
  }
  onDelete?: (postId: string) => void
  onEdit?: (postId: string) => void
}

export function PostCard({ post, author, onDelete, onEdit }: PostCardProps) {
  const { user } = useAuth()
  const { toggleLike, addComment, deleteComment, toggleBookmark } = useData()
  const { createNotification } = useNotifications()
  const [showComments, setShowComments] = useState(false)
  const [commentText, setCommentText] = useState("")

  const isLiked = post.likes.includes(user?.id || "")
  const isBookmarked = post.bookmarkedBy.includes(user?.id || "")
  const isOwner = user?.id === post.userId

  const handleLike = () => {
    toggleLike(post.id, (postAuthorId) => {
      createNotification(postAuthorId, "like", post.id)
    })
  }

  const handleBookmark = () => {
    toggleBookmark(post.id)
  }

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault()
    if (commentText.trim()) {
      addComment(post.id, commentText, (postAuthorId) => {
        createNotification(postAuthorId, "comment", post.id)
      })
      setCommentText("")
    }
  }

  const users = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("users") || "[]") : []
  const getUserById = (userId: string) => users.find((u: any) => u.id === userId)

  const engagementScore = post.likes.length * 2 + post.comments.length * 3

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-3 space-y-0">
        <Avatar className="h-10 w-10">
          <AvatarImage src={author.avatar || "/placeholder.svg"} alt={author.name} />
          <AvatarFallback>{author.name.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Link href={`/profile/${author.username}`} className="font-semibold hover:underline">
              {author.name}
            </Link>
            <span className="text-sm text-muted-foreground">@{author.username}</span>
            {post.editedAt && (
              <Badge variant="secondary" className="text-xs">
                Edited
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
          </p>
        </div>
        {isOwner && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onEdit && (
                <DropdownMenuItem onClick={() => onEdit(post.id)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit post
                </DropdownMenuItem>
              )}
              {onDelete && (
                <DropdownMenuItem onClick={() => onDelete(post.id)} className="text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete post
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-pretty whitespace-pre-wrap">{post.content}</p>
        {post.media && post.media.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {post.media.map((item, index) => (
              <div key={index} className="relative aspect-square overflow-hidden rounded-lg">
                {item.type === "image" ? (
                  <img src={item.url || "/placeholder.svg"} alt="Post media" className="h-full w-full object-cover" />
                ) : (
                  <video src={item.url} controls className="h-full w-full object-cover" />
                )}
              </div>
            ))}
          </div>
        )}
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag, index) => (
              <Link
                key={index}
                href={`/explore?tag=${tag}`}
                className="text-sm text-primary hover:underline font-medium"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-col gap-4">
        <div className="flex gap-4 w-full">
          <Button variant="ghost" size="sm" className={`gap-2 ${isLiked ? "text-red-500" : ""}`} onClick={handleLike}>
            <Heart className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
            <span>{post.likes.length}</span>
          </Button>
          <Button variant="ghost" size="sm" className="gap-2" onClick={() => setShowComments(!showComments)}>
            <MessageCircle className="h-4 w-4" />
            <span>{post.comments.length}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={`gap-2 ml-auto ${isBookmarked ? "text-primary" : ""}`}
            onClick={handleBookmark}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? "fill-current" : ""}`} />
          </Button>
        </div>

        {showComments && (
          <div className="w-full space-y-4 pt-4 border-t">
            <form onSubmit={handleAddComment} className="flex gap-2">
              <Input
                placeholder="Write a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <Button type="submit" size="icon" disabled={!commentText.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>

            {post.comments.length > 0 && (
              <div className="space-y-3">
                {post.comments.map((comment) => {
                  const commentAuthor = getUserById(comment.userId)
                  if (!commentAuthor) return null

                  return (
                    <div key={comment.id} className="flex gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={commentAuthor.avatar || "/placeholder.svg"} alt={commentAuthor.name} />
                        <AvatarFallback>{commentAuthor.name.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/profile/${commentAuthor.username}`}
                            className="text-sm font-semibold hover:underline"
                          >
                            {commentAuthor.name}
                          </Link>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                          </span>
                          {user?.id === comment.userId && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-destructive ml-auto"
                              onClick={() => deleteComment(post.id, comment.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                        <p className="text-sm text-pretty">{comment.content}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </CardFooter>
    </Card>
  )
}
