"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { useData } from "@/lib/data-context"
import { useFollow } from "@/lib/follow-context"
import { useNotifications } from "@/lib/notification-context"
import { PostCard } from "@/components/post-card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Calendar, UserPlus, UserMinus, AlertCircle, Settings } from "lucide-react"
import { format } from "date-fns"
import Link from "next/link"

export default function ProfilePage() {
  const { user: currentUser, isLoading: authLoading } = useAuth()
  const { getUserPosts, deletePost } = useData()
  const { isFollowing, followUser, unfollowUser, getFollowerCount, getFollowingCount } = useFollow()
  const { createNotification } = useNotifications()
  const params = useParams()
  const router = useRouter()
  const [profileUser, setProfileUser] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.push("/login")
      return
    }

    if (!authLoading) {
      setIsLoading(true)
      setTimeout(() => {
        const users = JSON.parse(localStorage.getItem("users") || "[]")
        const foundUser = users.find((u: any) => u.username === params.username)
        if (foundUser) {
          const { password: _, ...userWithoutPassword } = foundUser
          setProfileUser(userWithoutPassword)
          setError(false)
        } else {
          setError(true)
        }
        setIsLoading(false)
      }, 300)
    }
  }, [currentUser, authLoading, params.username, router])

  if (authLoading || !currentUser) {
    return null
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto max-w-4xl px-4 md:px-6 py-8">
          <Card className="mb-8">
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-6">
                <Skeleton className="h-24 w-24 md:h-32 md:w-32 rounded-full" />
                <div className="flex-1 space-y-4">
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-5 w-40" />
                  <div className="flex gap-4">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-5 w-24" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  if (error || !profileUser) {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto max-w-4xl px-4 md:px-6 py-8">
          <Card>
            <CardContent className="py-16 text-center space-y-4">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto">
                <AlertCircle className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold">User not found</h2>
                <p className="text-muted-foreground">The profile you're looking for doesn't exist.</p>
              </div>
              <Button onClick={() => router.push("/feed")}>Go back to feed</Button>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  const userPosts = getUserPosts(profileUser.id)
  const isOwnProfile = currentUser.id === profileUser.id
  const following = isFollowing(profileUser.id)

  const handleFollowToggle = () => {
    if (following) {
      unfollowUser(profileUser.id)
    } else {
      followUser(profileUser.id, (userId) => {
        createNotification(userId, "follow")
      })
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto max-w-4xl px-4 md:px-6 py-8">
        <Card className="mb-8 overflow-hidden">
          {/* Cover Image */}
          {profileUser.coverImage && (
            <div className="h-48 md:h-64 w-full overflow-hidden bg-muted">
              <img
                src={profileUser.coverImage}
                alt="Cover"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-6">
              <Avatar className={`h-24 w-24 md:h-32 md:w-32 ${profileUser.coverImage ? '-mt-16 md:-mt-20 border-4 border-background' : ''}`}>
                <AvatarImage src={profileUser.avatar || "/placeholder.svg"} alt={profileUser.name} />
                <AvatarFallback className="text-3xl">{profileUser.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h1 className="text-2xl font-bold">{profileUser.name}</h1>
                      {profileUser.verified && (
                        <Badge variant="secondary" className="h-5 w-5 p-0 flex items-center justify-center">
                          ✓
                        </Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground">@{profileUser.username}</p>
                  </div>
                  {isOwnProfile && (
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/profile/edit">
                        <Settings className="h-4 w-4 mr-2" />
                        Edit Profile
                      </Link>
                    </Button>
                  )}
                </div>
                {profileUser.bio && <p className="text-pretty">{profileUser.bio}</p>}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>Joined {format(new Date(profileUser.createdAt), "MMMM yyyy")}</span>
                </div>
                <div className="flex gap-4 text-sm">
                  <div>
                    <span className="font-semibold">{userPosts.length}</span>
                    <span className="text-muted-foreground ml-1">Posts</span>
                  </div>
                  <div>
                    <span className="font-semibold">{getFollowerCount(profileUser.id)}</span>
                    <span className="text-muted-foreground ml-1">Followers</span>
                  </div>
                  <div>
                    <span className="font-semibold">{getFollowingCount(profileUser.id)}</span>
                    <span className="text-muted-foreground ml-1">Following</span>
                  </div>
                </div>
                {!isOwnProfile && (
                  <Button
                    className="w-full md:w-auto gap-2"
                    onClick={handleFollowToggle}
                    variant={following ? "outline" : "default"}
                  >
                    {following ? (
                      <>
                        <UserMinus className="h-4 w-4" />
                        Unfollow
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" />
                        Follow
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mb-4">
          <h2 className="text-xl font-semibold">Posts</h2>
        </div>

        {userPosts.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">
                {isOwnProfile ? "You haven't" : "This user hasn't"} posted anything yet.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {userPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                author={profileUser}
                onDelete={isOwnProfile ? deletePost : undefined}
                onEdit={isOwnProfile ? (postId) => router.push(`/edit/${postId}`) : undefined}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}