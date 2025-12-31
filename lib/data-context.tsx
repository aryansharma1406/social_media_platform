"use client"

import type React from "react"

import { createContext, useContext, useState, useEffect } from "react"
import { useAuth } from "./auth-context"

export interface Post {
  id: string
  userId: string
  content: string
  media?: {
    type: "image" | "video"
    url: string
  }[]
  tags: string[]
  likes: string[]
  comments: Comment[]
  createdAt: string
  editedAt?: string
  bookmarkedBy: string[]
}

export interface Comment {
  id: string
  userId: string
  postId: string
  content: string
  createdAt: string
}

interface DataContextType {
  posts: Post[]
  createPost: (content: string, media?: Post["media"], tags?: string[]) => Promise<void>
  updatePost: (postId: string, content: string, media?: Post["media"], tags?: string[]) => Promise<void>
  deletePost: (postId: string) => void
  getUserPosts: (userId: string) => Post[]
  getPost: (postId: string) => Post | undefined
  toggleLike: (postId: string, onLike?: (postAuthorId: string) => void) => void
  toggleBookmark: (postId: string) => void
  getBookmarkedPosts: () => Post[]
  addComment: (postId: string, content: string, onComment?: (postAuthorId: string) => void) => void
  deleteComment: (postId: string, commentId: string) => void
}

const DataContext = createContext<DataContextType | undefined>(undefined)

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [posts, setPosts] = useState<Post[]>([])
  const { user } = useAuth()

  useEffect(() => {
    const storedPosts = localStorage.getItem("posts")
    if (storedPosts) {
      const parsedPosts = JSON.parse(storedPosts)
      const migratedPosts = parsedPosts.map((post: any) => ({
        ...post,
        bookmarkedBy: post.bookmarkedBy || [],
      }))
      setPosts(migratedPosts)
    }
  }, [])

  const savePosts = (updatedPosts: Post[]) => {
    setPosts(updatedPosts)
    localStorage.setItem("posts", JSON.stringify(updatedPosts))
  }

  const createPost = async (content: string, media?: Post["media"], tags: string[] = []) => {
    if (!user) {
      throw new Error("You must be logged in to create a post")
    }

    if (!content.trim()) {
      throw new Error("Post content cannot be empty")
    }

    try {
      const newPost: Post = {
        id: Date.now().toString(),
        userId: user.id,
        content,
        media,
        tags,
        likes: [],
        comments: [],
        bookmarkedBy: [],
        createdAt: new Date().toISOString(),
      }

      const updatedPosts = [newPost, ...posts]
      savePosts(updatedPosts)
    } catch (error) {
      console.error("Error creating post:", error)
      throw new Error("Failed to create post")
    }
  }

  const updatePost = async (postId: string, content: string, media?: Post["media"], tags: string[] = []) => {
    if (!user) {
      throw new Error("You must be logged in to update a post")
    }

    if (!content.trim()) {
      throw new Error("Post content cannot be empty")
    }

    try {
      const updatedPosts = posts.map((post) => {
        if (post.id === postId && post.userId === user.id) {
          return {
            ...post,
            content,
            media,
            tags,
            editedAt: new Date().toISOString(),
          }
        }
        return post
      })

      savePosts(updatedPosts)
    } catch (error) {
      console.error("Error updating post:", error)
      throw new Error("Failed to update post")
    }
  }

  const deletePost = (postId: string) => {
    const updatedPosts = posts.filter((p) => p.id !== postId)
    savePosts(updatedPosts)
  }

  const getUserPosts = (userId: string) => {
    return posts.filter((p) => p.userId === userId)
  }

  const getPost = (postId: string) => {
    return posts.find((p) => p.id === postId)
  }

  const toggleLike = (postId: string, onLike?: (postAuthorId: string) => void) => {
    if (!user) return

    const post = posts.find((p) => p.id === postId)
    if (!post) return

    const updatedPosts = posts.map((p) => {
      if (p.id === postId) {
        const hasLiked = p.likes.includes(user.id)
        if (!hasLiked && onLike) {
          onLike(p.userId)
        }
        return {
          ...p,
          likes: hasLiked ? p.likes.filter((id) => id !== user.id) : [...p.likes, user.id],
        }
      }
      return p
    })

    savePosts(updatedPosts)
  }

  const toggleBookmark = (postId: string) => {
    if (!user) return

    const updatedPosts = posts.map((post) => {
      if (post.id === postId) {
        const isBookmarked = post.bookmarkedBy.includes(user.id)
        return {
          ...post,
          bookmarkedBy: isBookmarked
            ? post.bookmarkedBy.filter((id) => id !== user.id)
            : [...post.bookmarkedBy, user.id],
        }
      }
      return post
    })

    savePosts(updatedPosts)
  }

  const getBookmarkedPosts = () => {
    if (!user) return []
    return posts.filter((post) => post.bookmarkedBy.includes(user.id))
  }

  const addComment = (postId: string, content: string, onComment?: (postAuthorId: string) => void) => {
    if (!user) return

    const post = posts.find((p) => p.id === postId)
    if (!post) return

    const newComment: Comment = {
      id: Date.now().toString(),
      userId: user.id,
      postId,
      content,
      createdAt: new Date().toISOString(),
    }

    const updatedPosts = posts.map((p) => {
      if (p.id === postId) {
        if (onComment) {
          onComment(p.userId)
        }
        return {
          ...p,
          comments: [...p.comments, newComment],
        }
      }
      return p
    })

    savePosts(updatedPosts)
  }

  const deleteComment = (postId: string, commentId: string) => {
    const updatedPosts = posts.map((post) => {
      if (post.id === postId) {
        return {
          ...post,
          comments: post.comments.filter((c) => c.id !== commentId),
        }
      }
      return post
    })

    savePosts(updatedPosts)
  }

  return (
    <DataContext.Provider
      value={{
        posts,
        createPost,
        updatePost,
        deletePost,
        getUserPosts,
        getPost,
        toggleLike,
        toggleBookmark,
        getBookmarkedPosts,
        addComment,
        deleteComment,
      }}
    >
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const context = useContext(DataContext)
  if (context === undefined) {
    throw new Error("useData must be used within a DataProvider")
  }
  return context
}