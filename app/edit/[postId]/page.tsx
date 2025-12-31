"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { useData } from "@/lib/data-context"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { X, ImageIcon, Video, Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function EditPostPage() {
  const { user, isLoading: authLoading } = useAuth()
  const { getPost, updatePost } = useData()
  const router = useRouter()
  const params = useParams()
  const postId = params.postId as string

  const [content, setContent] = useState("")
  const [media, setMedia] = useState<{ type: "image" | "video"; url: string }[]>([])
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
      return
    }

    const post = getPost(postId)
    if (!post) {
      toast.error("Post not found")
      router.push("/feed")
      return
    }

    if (post.userId !== user?.id) {
      toast.error("You can only edit your own posts")
      router.push("/feed")
      return
    }

    setContent(post.content)
    setMedia(post.media || [])
    setTags(post.tags)
  }, [user, authLoading, postId, getPost, router])

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>, type: "image" | "video") => {
    const files = e.target.files
    if (!files) return

    Array.from(files).forEach((file) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        setMedia((prev) => {
          if (prev.length >= 4) {
            toast.error("Maximum 4 media files allowed")
            return prev
          }
          return [...prev, { type, url: reader.result as string }]
        })
      }
      reader.readAsDataURL(file)
    })
  }

  const removeMedia = (index: number) => {
    setMedia((prev) => prev.filter((_, i) => i !== index))
  }

  const addTag = () => {
    if (tagInput.trim() && tags.length < 10 && !tags.includes(tagInput.trim().toLowerCase())) {
      setTags([...tags, tagInput.trim().toLowerCase()])
      setTagInput("")
    }
  }

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) {
      toast.error("Please write something")
      return
    }

    setIsSubmitting(true)
    try {
      updatePost(postId, content, media, tags)
      toast.success("Post updated successfully!")
      router.push("/feed")
    } catch (error) {
      toast.error("Failed to update post")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (authLoading || !user) {
    return null
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto max-w-2xl px-4 md:px-6">
        <Card>
          <CardHeader>
            <CardTitle>Edit Post</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Content</label>
                <Textarea
                  placeholder="What's on your mind?"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={5}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">{content.length} characters</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Media (up to 4)</label>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" asChild>
                    <label className="cursor-pointer">
                      <ImageIcon className="mr-2 h-4 w-4" />
                      Add Image
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleMediaUpload(e, "image")}
                      />
                    </label>
                  </Button>
                  <Button type="button" variant="outline" size="sm" asChild>
                    <label className="cursor-pointer">
                      <Video className="mr-2 h-4 w-4" />
                      Add Video
                      <input
                        type="file"
                        accept="video/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleMediaUpload(e, "video")}
                      />
                    </label>
                  </Button>
                </div>
                {media.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    {media.map((item, index) => (
                      <div key={index} className="relative aspect-square overflow-hidden rounded-lg border">
                        {item.type === "image" ? (
                          <img
                            src={item.url || "/placeholder.svg"}
                            alt="Upload"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <video src={item.url} className="h-full w-full object-cover" />
                        )}
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2 h-6 w-6"
                          onClick={() => removeMedia(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Tags (up to 10)</label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a tag..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addTag()
                      }
                    }}
                  />
                  <Button type="button" onClick={addTag} disabled={tags.length >= 10}>
                    Add
                  </Button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="gap-1">
                        #{tag}
                        <X className="h-3 w-3 cursor-pointer" onClick={() => removeTag(tag)} />
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <Button type="submit" disabled={isSubmitting || !content.trim()} className="flex-1">
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Update Post"
                  )}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.back()}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
