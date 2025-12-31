"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { useData } from "@/lib/data-context"
import { PostCard } from "@/components/post-card"
import { Bookmark } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function BookmarksPage() {
  const { user, isLoading } = useAuth()
  const { getBookmarkedPosts } = useData()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  if (isLoading || !user) {
    return null
  }

  const bookmarkedPosts = getBookmarkedPosts()
  const users = JSON.parse(localStorage.getItem("users") || "[]")
  const getUserById = (userId: string) => users.find((u: any) => u.id === userId)

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto max-w-2xl px-4 md:px-6 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Bookmark className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Saved Posts</h1>
        </div>

        {bookmarkedPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center space-y-4">
            <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
              <Bookmark className="h-10 w-10 text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold">No saved posts yet</h2>
              <p className="text-muted-foreground max-w-sm">
                Bookmark posts you want to save for later by clicking the bookmark icon on any post.
              </p>
            </div>
            <Button asChild>
              <Link href="/feed">Browse feed</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {bookmarkedPosts.map((post) => {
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
      </main>
    </div>
  )
}
