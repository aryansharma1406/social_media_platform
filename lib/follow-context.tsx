"use client"

import type React from "react"

import { createContext, useContext, useState, useEffect } from "react"
import { useAuth } from "./auth-context"

interface Follow {
  followerId: string
  followingId: string
  createdAt: string
}

interface FollowContextType {
  follows: Follow[]
  followUser: (userId: string, onFollow?: (userId: string) => void) => void
  unfollowUser: (userId: string) => void
  isFollowing: (userId: string) => boolean
  getFollowers: (userId: string) => Follow[]
  getFollowing: (userId: string) => Follow[]
  getFollowerCount: (userId: string) => number
  getFollowingCount: (userId: string) => number
}

const FollowContext = createContext<FollowContextType | undefined>(undefined)

export function FollowProvider({ children }: { children: React.ReactNode }) {
  const [follows, setFollows] = useState<Follow[]>([])
  const { user } = useAuth()

  useEffect(() => {
    const storedFollows = localStorage.getItem("follows")
    if (storedFollows) {
      setFollows(JSON.parse(storedFollows))
    }
  }, [])

  const saveFollows = (updatedFollows: Follow[]) => {
    setFollows(updatedFollows)
    localStorage.setItem("follows", JSON.stringify(updatedFollows))
  }

  const followUser = (userId: string, onFollow?: (userId: string) => void) => {
    if (!user || user.id === userId) return

    const alreadyFollowing = follows.some((f) => f.followerId === user.id && f.followingId === userId)
    if (alreadyFollowing) return

    const newFollow: Follow = {
      followerId: user.id,
      followingId: userId,
      createdAt: new Date().toISOString(),
    }

    if (onFollow) {
      onFollow(userId)
    }

    saveFollows([...follows, newFollow])
  }

  const unfollowUser = (userId: string) => {
    if (!user) return

    const updatedFollows = follows.filter((f) => !(f.followerId === user.id && f.followingId === userId))
    saveFollows(updatedFollows)
  }

  const isFollowing = (userId: string) => {
    if (!user) return false
    return follows.some((f) => f.followerId === user.id && f.followingId === userId)
  }

  const getFollowers = (userId: string) => {
    return follows.filter((f) => f.followingId === userId)
  }

  const getFollowing = (userId: string) => {
    return follows.filter((f) => f.followerId === userId)
  }

  const getFollowerCount = (userId: string) => {
    return follows.filter((f) => f.followingId === userId).length
  }

  const getFollowingCount = (userId: string) => {
    return follows.filter((f) => f.followerId === userId).length
  }

  return (
    <FollowContext.Provider
      value={{
        follows,
        followUser,
        unfollowUser,
        isFollowing,
        getFollowers,
        getFollowing,
        getFollowerCount,
        getFollowingCount,
      }}
    >
      {children}
    </FollowContext.Provider>
  )
}

export function useFollow() {
  const context = useContext(FollowContext)
  if (context === undefined) {
    throw new Error("useFollow must be used within a FollowProvider")
  }
  return context
}
