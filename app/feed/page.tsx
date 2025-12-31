"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { useData } from "@/lib/data-context"
import { useFollow } from "@/lib/follow-context"
import { PostCard } from "@/components/post-card"
import { Button } from "@/components/ui/button"
import { PlusSquare, Sparkles } from "lucide-react"
import Link from "next/link"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"

export default function FeedPage() {
  const { user, isLoading: authLoading } = useAuth()
  const { posts } = useData()
  const { following, getFollowerCount } = useFollow()
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
    if (!authLoading) {
      // Simulate brief loading for better UX
      setTimeout(() => setIsLoading(false), 300)
    }
  }, [user, authLoading, router])

  if (authLoading || !user) {
    return null
  }

  const users = JSON.parse(localStorage.getItem("users") || "[]")
  const getUserById = (userId: string) => users.find((u: any) => u.id === userId)

  // Add safety check for following array
  const followingList = following || []

  const sortedPosts = [...posts].sort((a, b) => {
    const aIsFollowed = followingList.includes(a.userId)
    const bIsFollowed = followingList.includes(b.userId)

    // Prioritize followed users
    if (aIsFollowed && !bIsFollowed) return -1
    if (!aIsFollowed && bIsFollowed) return 1

    // Then sort by engagement score
    const aEngagement = a.likes.length * 2 + a.comments.length * 3
    const bEngagement = b.likes.length * 2 + b.comments.length * 3

    if (aEngagement !== bEngagement) {
      return bEngagement - aEngagement
    }

    // Finally by recency
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })

  const followedPosts = sortedPosts.filter((post) => followingList.includes(post.userId))
  const suggestedPosts = sortedPosts.filter((post) => !followingList.includes(post.userId))

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto max-w-2xl px-4 md:px-6 py-8">
          <Skeleton className="h-10 w-48 mb-8" />
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center gap-3 space-y-0">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-20 w-full" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-8 w-24" />
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto max-w-2xl px-4 md:px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Your Feed</h1>
          <Button asChild>
            <Link href="/create">
              <PlusSquare className="mr-2 h-4 w-4" />
              Create Post
            </Link>
          </Button>
        </div>

        {posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center space-y-6">
            <div className="h-24 w-24 rounded-full bg-muted flex items-center justify-center">
              <Sparkles className="h-12 w-12 text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Welcome to Social!</h2>
              <p className="text-lg text-muted-foreground max-w-md">
                Your feed is empty. Start by creating your first post or follow other users to see their content.
              </p>
            </div>
            <div className="flex gap-3">
              <Button asChild size="lg">
                <Link href="/create">
                  <PlusSquare className="mr-2 h-4 w-4" />
                  Create your first post
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/explore">Explore users</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {followedPosts.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <div className="h-px flex-1 bg-border" />
                  <span>Posts from people you follow</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                {followedPosts.map((post) => {
                  const author = getUserById(post.userId)
                  if (!author) return null
                  return (
                    <PostCard
                      key={post.id}
                      post={post}
                      author={author}
                      onEdit={(postId) => router.push(`/edit/${postId}`)}
                    />
                  )
                })}
              </div>
            )}

            {suggestedPosts.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <div className="h-px flex-1 bg-border" />
                  <span>{followingList.length === 0 ? "Suggested for you" : "More posts you might like"}</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                {suggestedPosts.map((post) => {
                  const author = getUserById(post.userId)
                  if (!author) return null
                  return (
                    <PostCard
                      key={post.id}
                      post={post}
                      author={author}
                      onEdit={(postId) => router.push(`/edit/${postId}`)}
                    />
                  )
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}