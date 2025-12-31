"use client"

import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Search, X, UserPlus, UserCheck } from "lucide-react"
import Link from "next/link"

interface User {
  id: string
  username: string
  name: string
  email: string
  bio?: string
  avatar?: string
  followers?: string[]
  following?: string[]
}

export default function ExplorePage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [allUsers, setAllUsers] = useState<User[]>([])
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  const [followingList, setFollowingList] = useState<string[]>([])

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  // Load all users from localStorage
  const loadUsers = useCallback(() => {
    if (typeof window === "undefined") {
      return
    }
    
    try {
      const usersStr = localStorage.getItem("users") || "[]"
      const users = JSON.parse(usersStr) as User[]
      
      console.log("=== EXPLORE PAGE DEBUG ===")
      console.log("Current user:", user)
      console.log("Current user ID:", user?.id)
      console.log("Current user email:", user?.email)
      console.log("Total users in localStorage:", users.length)
      console.log("All users:", users.map(u => ({ 
        id: u.id, 
        username: u.username, 
        name: u.name, 
        email: u.email,
        emailVerified: (u as any).emailVerified 
      })))
      
      // Filter out current user if we have one, otherwise show all users
      let otherUsers: User[] = []
      
      if (user) {
        // Filter out current user using both id and email comparison
        otherUsers = users.filter(u => {
          const isCurrentUser = u.id === user.id || 
                               (u.email && user.email && u.email.toLowerCase() === user.email.toLowerCase())
          return !isCurrentUser
        })
      } else {
        // If no current user, show all users (shouldn't happen, but just in case)
        otherUsers = users
      }
      
      // Ensure all required fields exist and show ALL users regardless of verification status
      otherUsers = otherUsers.map(u => ({
        ...u,
        username: u.username || "",
        name: u.name || "",
        email: u.email || "",
        bio: u.bio || "",
        avatar: u.avatar || "",
        followers: u.followers || [],
        following: u.following || [],
      }))
      
      console.log("Filtered users (excluding current):", otherUsers.length)
      console.log("Other users:", otherUsers.map(u => ({ 
        id: u.id, 
        username: u.username, 
        name: u.name,
        email: u.email 
      })))
      console.log("========================")
      
      setAllUsers(otherUsers)
      
      // Get current user's following list
      if (user) {
        const currentUser = users.find(u => u.id === user.id || 
          (u.email && user.email && u.email.toLowerCase() === user.email.toLowerCase()))
        setFollowingList(currentUser?.following || [])
      }
      
      // Show all users initially (suggested for you)
      setFilteredUsers(otherUsers)
    } catch (error) {
      console.error("Error loading users:", error)
      console.error("Error details:", error)
      setAllUsers([])
      setFilteredUsers([])
    }
  }, [user])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  // Refresh users periodically and on focus
  useEffect(() => {
    const handleFocus = () => {
      loadUsers()
    }
    
    window.addEventListener("focus", handleFocus)
    
    // Refresh every 5 seconds to catch new users
    const interval = setInterval(() => {
      loadUsers()
    }, 5000)
    
    return () => {
      window.removeEventListener("focus", handleFocus)
      clearInterval(interval)
    }
  }, [loadUsers])

  // Filter users based on search query
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredUsers(allUsers)
    } else {
      const query = searchQuery.toLowerCase().trim()
      const filtered = allUsers.filter(u => {
        const usernameMatch = u.username?.toLowerCase().includes(query) || false
        const nameMatch = u.name?.toLowerCase().includes(query) || false
        const emailMatch = u.email?.toLowerCase().includes(query) || false
        const bioMatch = u.bio?.toLowerCase().includes(query) || false
        return usernameMatch || nameMatch || emailMatch || bioMatch
      })
      setFilteredUsers(filtered)
    }
  }, [searchQuery, allUsers])

  const handleFollow = (userId: string) => {
    if (!user) return

    const users = JSON.parse(localStorage.getItem("users") || "[]") as User[]
    
    const updatedUsers = users.map(u => {
      if (u.id === user.id) {
        // Update current user's following list
        const following = u.following || []
        if (following.includes(userId)) {
          return { ...u, following: following.filter(id => id !== userId) }
        } else {
          return { ...u, following: [...following, userId] }
        }
      } else if (u.id === userId) {
        // Update target user's followers list
        const followers = u.followers || []
        if (followers.includes(user.id)) {
          return { ...u, followers: followers.filter(id => id !== user.id) }
        } else {
          return { ...u, followers: [...followers, user.id] }
        }
      }
      return u
    })

    localStorage.setItem("users", JSON.stringify(updatedUsers))
    
    // Update local state
    const currentUser = updatedUsers.find(u => u.id === user.id)
    setFollowingList(currentUser?.following || [])
  }

  const isFollowing = (userId: string) => {
    return followingList.includes(userId)
  }

  if (isLoading || !user) {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto max-w-2xl px-4 md:px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Explore</h1>
          <p className="text-muted-foreground">Discover new people to follow</p>
        </div>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search users by name, username, or bio..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10 h-12"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 transform -translate-y-1/2"
                onClick={() => setSearchQuery("")}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Results Section */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">
            {searchQuery ? `Search Results (${filteredUsers.length})` : "Suggested for you"}
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={loadUsers}
            className="text-xs"
          >
            Refresh
          </Button>
        </div>

        {/* Debug Info - Always show in development */}
        {typeof window !== "undefined" && (
          <div className="mb-4 p-3 bg-muted/50 rounded-lg text-xs font-mono space-y-2">
            <p><strong>Debug Info:</strong></p>
            <p>All users in localStorage: {(() => {
              try {
                const users = JSON.parse(localStorage.getItem("users") || "[]")
                return users.length
              } catch {
                return "Error"
              }
            })()}</p>
            <p>All users (filtered): {allUsers.length}</p>
            <p>Filtered users: {filteredUsers.length}</p>
            <p>Current user ID: {user?.id}</p>
            <p>Current user email: {user?.email}</p>
            <p>Current user username: {user?.username}</p>
            <p>Search query: "{searchQuery}"</p>
            <div className="flex gap-2 mt-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => {
                  const users = JSON.parse(localStorage.getItem("users") || "[]")
                  console.log("=== ALL USERS IN LOCALSTORAGE ===")
                  console.log("Total:", users.length)
                  users.forEach((u: any, i: number) => {
                    console.log(`User ${i + 1}:`, {
                      id: u.id,
                      username: u.username,
                      name: u.name,
                      email: u.email,
                      emailVerified: u.emailVerified,
                      createdAt: u.createdAt
                    })
                  })
                  console.log("================================")
                  alert(`Total users: ${users.length}\nCheck browser console (F12) for full details`)
                }}
              >
                Log All Users to Console
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => {
                  loadUsers()
                  alert("Users refreshed! Check the debug info above.")
                }}
              >
                Force Refresh
              </Button>
            </div>
            <div className="mt-2 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded text-xs">
              <p className="font-semibold text-yellow-600 dark:text-yellow-400">⚠️ Important:</p>
              <p className="text-yellow-700 dark:text-yellow-300">
                localStorage is browser-specific. Users created in different browsers won't see each other.
                All accounts must be created in the same browser to be visible.
              </p>
            </div>
          </div>
        )}

        {/* Users List */}
        {filteredUsers.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg text-muted-foreground">No users found</p>
              <p className="text-sm text-muted-foreground mt-2">
                {searchQuery 
                  ? "Try searching with a different keyword" 
                  : allUsers.length === 0 
                    ? "No other users have signed up yet. Create another account to see it here!" 
                    : "No users match your search"}
              </p>
              {searchQuery && (
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => setSearchQuery("")}
                >
                  Clear search
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredUsers.map((foundUser) => (
              <Card key={foundUser.id} className="hover:shadow-md transition-shadow">
                <CardContent className="py-4">
                  <div className="flex items-center gap-4">
                    <Link href={`/profile/${foundUser.username}`}>
                      <Avatar className="h-14 w-14 cursor-pointer ring-2 ring-background hover:ring-primary transition-all">
                        <AvatarImage src={foundUser.avatar || "/placeholder.svg"} alt={foundUser.name} />
                        <AvatarFallback className="text-lg">
                          {foundUser.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </Link>
                    
                    <div className="flex-1 min-w-0">
                      <Link href={`/profile/${foundUser.username}`} className="hover:underline">
                        <h3 className="font-semibold text-lg truncate">{foundUser.name}</h3>
                      </Link>
                      <p className="text-sm text-muted-foreground truncate">@{foundUser.username}</p>
                      {foundUser.bio && (
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                          {foundUser.bio}
                        </p>
                      )}
                      <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                        <span>
                          <span className="font-semibold text-foreground">
                            {foundUser.followers?.length || 0}
                          </span>{" "}
                          followers
                        </span>
                        <span>
                          <span className="font-semibold text-foreground">
                            {foundUser.following?.length || 0}
                          </span>{" "}
                          following
                        </span>
                      </div>
                    </div>

                    <Button
                      variant={isFollowing(foundUser.id) ? "outline" : "default"}
                      size="sm"
                      onClick={() => handleFollow(foundUser.id)}
                      className="shrink-0"
                    >
                      {isFollowing(foundUser.id) ? (
                        <>
                          <UserCheck className="h-4 w-4 mr-2" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4 mr-2" />
                          Follow
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Stats */}
        {filteredUsers.length > 0 && (
          <div className="mt-6 text-center text-sm text-muted-foreground">
            Showing {filteredUsers.length} of {allUsers.length} users
          </div>
        )}
      </main>
    </div>
  )
}