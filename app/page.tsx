"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Sparkles, Users, Heart, MessageCircle } from "lucide-react"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

export default function HomePage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && user) {
      router.push("/feed")
    }
  }, [user, isLoading, router])

  if (isLoading) {
    return null
  }

  // Sample posts for preview
  const samplePosts = [
    {
      id: "1",
      author: { name: "Alex Chen", username: "alexchen", avatar: "" },
      content: "Just launched my new project! Excited to share it with everyone.",
      likes: 24,
      comments: 5,
      timeAgo: "2h ago",
    },
    {
      id: "2",
      author: { name: "Sarah Johnson", username: "sarahj", avatar: "" },
      content: "Beautiful sunset today. Nature never fails to amaze me.",
      likes: 42,
      comments: 8,
      timeAgo: "4h ago",
    },
    {
      id: "3",
      author: { name: "Mike Wilson", username: "mikew", avatar: "" },
      content: "Working on a new feature. Stay tuned for updates!",
      likes: 15,
      comments: 3,
      timeAgo: "6h ago",
    },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-background via-muted/30 to-background">
      <header className="w-full border-b bg-background/50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold">Social</span>
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center">
        {/* Hero Section */}
        <div className="w-full py-16">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-6 text-center">
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-balance">
              Connect with friends and share your moments
            </h1>
            <p className="text-xl text-muted-foreground text-balance max-w-2xl">
              Join our community to create your profile, share posts with images and videos, and discover trending
              topics.
            </p>
            <div className="flex gap-4 mt-2">
              <Button size="lg" asChild>
                <Link href="/signup">Get started</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </div>

        {/* How it Works Section */}
        <div className="w-full py-12 bg-muted/30">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-3xl font-bold text-center mb-8">How it works</h2>
            <div className="grid md:grid-cols-4 gap-6">
              <div className="flex flex-col items-center gap-3 p-6 rounded-lg bg-card border">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                  1
                </div>
                <h3 className="text-lg font-semibold">Create profile</h3>
                <p className="text-sm text-muted-foreground text-center">Sign up and customize your profile</p>
              </div>
              <div className="flex flex-col items-center gap-3 p-6 rounded-lg bg-card border">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                  2
                </div>
                <h3 className="text-lg font-semibold">Follow people</h3>
                <p className="text-sm text-muted-foreground text-center">Discover and follow interesting users</p>
              </div>
              <div className="flex flex-col items-center gap-3 p-6 rounded-lg bg-card border">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                  3
                </div>
                <h3 className="text-lg font-semibold">Share posts</h3>
                <p className="text-sm text-muted-foreground text-center">Post text, images, and videos</p>
              </div>
              <div className="flex flex-col items-center gap-3 p-6 rounded-lg bg-card border">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                  4
                </div>
                <h3 className="text-lg font-semibold">Engage</h3>
                <p className="text-sm text-muted-foreground text-center">Like, comment, and bookmark posts</p>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full py-12">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col items-center">
              <p className="text-sm font-medium text-muted-foreground mb-2">Live community preview</p>
              <h2 className="text-3xl font-bold text-center mb-8">See what's happening</h2>
              <div className="w-full max-w-2xl space-y-4">
                {samplePosts.map((post) => (
                  <Card key={post.id} className="opacity-90">
                    <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{post.author.name}</span>
                          <span className="text-sm text-muted-foreground">@{post.author.username}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{post.timeAgo}</p>
                      </div>
                    </CardHeader>
                    <CardContent className="pb-3">
                      <p className="text-sm">{post.content}</p>
                    </CardContent>
                    <CardFooter className="flex gap-4 pt-0">
                      <div className="flex items-center gap-1 text-muted-foreground text-sm">
                        <Heart className="h-4 w-4" />
                        <span>{post.likes}</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground text-sm">
                        <MessageCircle className="h-4 w-4" />
                        <span>{post.comments}</span>
                      </div>
                    </CardFooter>
                  </Card>
                ))}
              </div>
              <div className="flex justify-center mt-8">
                <Button size="lg" className="px-8" asChild>
                  <Link href="/signup">Join to see more</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full py-12 bg-muted/30">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid md:grid-cols-3 gap-8">
              <div className="flex flex-col items-center gap-3 p-6 rounded-lg bg-card border">
                <Users className="h-10 w-10 text-primary" />
                <h3 className="text-lg font-semibold">Follow & Connect</h3>
                <p className="text-sm text-muted-foreground text-center">
                  Build your network by following people you care about
                </p>
              </div>
              <div className="flex flex-col items-center gap-3 p-6 rounded-lg bg-card border">
                <Heart className="h-10 w-10 text-primary" />
                <h3 className="text-lg font-semibold">Like & Bookmark</h3>
                <p className="text-sm text-muted-foreground text-center">
                  Save and appreciate content that resonates with you
                </p>
              </div>
              <div className="flex flex-col items-center gap-3 p-6 rounded-lg bg-card border">
                <MessageCircle className="h-10 w-10 text-primary" />
                <h3 className="text-lg font-semibold">Comment & Discuss</h3>
                <p className="text-sm text-muted-foreground text-center">
                  Share your thoughts and join the conversation
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer spacing */}
        <div className="py-8" />
      </main>
    </div>
  )
}
