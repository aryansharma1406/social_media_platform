"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { useData } from "@/lib/data-context"
import { PostCard } from "@/components/post-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, Hash } from "lucide-react"
import Link from "next/link"

export default function TrendingPage() {
  const { user, isLoading } = useAuth()
  const { posts } = useData()
  const router = useRouter()
  const [trendingPosts, setTrendingPosts] = useState<any[]>([])
  const [trendingTags, setTrendingTags] = useState<{ tag: string; count: number }[]>([])

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (posts.length > 0) {
      // Calculate engagement score and sort posts
      const scoredPosts = posts.map((post) => ({
        ...post,
        engagementScore: post.likes.length * 2 + post.comments.length * 3,
      }))

      const sorted = scoredPosts
        .sort((a, b) => b.engagementScore - a.engagementScore)
        .slice(0, 10)

      setTrendingPosts(sorted)

      // Count hashtags
      const tagCounts: { [key: string]: number } = {}
      posts.forEach((post) => {
        post.tags.forEach((tag) => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1
        })
      })

      const sortedTags = Object.entries(tagCounts)
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)

      setTrendingTags(sortedTags)
    }
  }, [posts])

  if (isLoading || !user) {
    return null
  }

  const users = JSON.parse(localStorage.getItem("users") || "[]")
  const getUserById = (userId: string) => users.find((u: any) => u.id === userId)

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto max-w-4xl px-4 md:px-6 py-8">
        <div className="flex items-center gap-2 mb-8">
          <TrendingUp className="h-8 w-8" />
          <h1 className="text-3xl font-bold">Trending</h1>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-xl font-semibold">Top Posts</h2>
            {trendingPosts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">No trending posts yet. Create some posts to see them here!</p>
                </CardContent>
              </Card>
            ) : (
              trendingPosts.map((post) => {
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
              })
            )}
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Hash className="h-5 w-5" />
                  Trending Tags
                </CardTitle>
              </CardHeader>
              <CardContent>
                {trendingTags.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No tags yet. Add tags to your posts!</p>
                ) : (
                  <div className="space-y-3">
                    {trendingTags.map((item, index) => (
                      <div
                        key={item.tag}
                        className="flex items-center justify-between p-3 rounded-lg hover:bg-accent transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-bold text-muted-foreground">
                            {index + 1}
                          </span>
                          <div>
                            <p className="font-semibold">#{item.tag}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.count} {item.count === 1 ? "post" : "posts"}
                            </p>
                          </div>
                        </div>
                        <Badge variant="secondary">{item.count}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
