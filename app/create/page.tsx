"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { useData } from "@/lib/data-context"
// Remove this import if not used elsewhere
// import { NavBar } from "@/components/nav-bar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { X, ImageIcon, Video } from "lucide-react"
import { toast } from "sonner"

export default function CreatePostPage() {
  const { user, isLoading } = useAuth()
  const { createPost } = useData()
  const router = useRouter()
  const [content, setContent] = useState("")
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [media, setMedia] = useState<{ type: "image" | "video"; url: string }[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login")
    }
  }, [user, isLoading, router])

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim().replace(/^#/, "")
    if (trimmedTag && !tags.includes(trimmedTag) && tags.length < 10) {
      setTags([...tags, trimmedTag])
      setTagInput("")
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove))
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    Array.from(files).forEach((file) => {
      const reader = new FileReader()
      reader.onload = (event) => {
        const url = event.target?.result as string
        const type = file.type.startsWith("video") ? "video" : "image"
        if (media.length < 4) {
          setMedia([...media, { type, url }])
        }
      }
      reader.readAsDataURL(file)
    })
  }

  const handleRemoveMedia = (index: number) => {
    setMedia(media.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!content.trim()) {
      toast.error("Please write something")
      return
    }

    setIsSubmitting(true)

    try {
      await createPost(content, media.length > 0 ? media : undefined, tags)
      toast.success("Post created successfully!")
      
      setContent("")
      setMedia([])
      setTags([])
      
      router.push("/feed")
    } catch (error) {
      console.error("Error creating post:", error)
      toast.error(error instanceof Error ? error.message : "Failed to create post")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading || !user) {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      {/* REMOVE THIS LINE - NavBar is already in layout.tsx */}
      {/* <NavBar /> */}
      <main className="container mx-auto max-w-2xl px-4 md:px-6 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Create a new post</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Rest of your form code remains the same */}
              <div className="space-y-2">
                <Label htmlFor="content">What's on your mind?</Label>
                <Textarea
                  id="content"
                  placeholder="Share your thoughts..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={6}
                  className="resize-none"
                />
              </div>

              <div className="space-y-3">
                <Label>Media (up to 4 images or videos)</Label>
                {media.length > 0 && (
                  <div className="grid grid-cols-2 gap-3">
                    {media.map((item, index) => (
                      <div key={index} className="relative aspect-square overflow-hidden rounded-lg border">
                        {item.type === "image" ? (
                          <img
                            src={item.url || "/placeholder.svg"}
                            alt={`Upload ${index + 1}`}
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
                          onClick={() => handleRemoveMedia(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                {media.length < 4 && (
                  <div className="flex gap-3">
                    <Button type="button" variant="outline" className="flex-1 gap-2 bg-transparent" asChild>
                      <label className="cursor-pointer">
                        <input type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
                        <ImageIcon className="h-4 w-4" />
                        Add Images
                      </label>
                    </Button>
                    <Button type="button" variant="outline" className="flex-1 gap-2 bg-transparent" asChild>
                      <label className="cursor-pointer">
                        <input type="file" accept="video/*" multiple onChange={handleFileUpload} className="hidden" />
                        <Video className="h-4 w-4" />
                        Add Videos
                      </label>
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <Label htmlFor="tags">Tags (optional, up to 10)</Label>
                <div className="flex gap-2">
                  <Input
                    id="tags"
                    placeholder="Enter tag and press Add"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        handleAddTag()
                      }
                    }}
                  />
                  <Button type="button" variant="secondary" onClick={handleAddTag} disabled={tags.length >= 10}>
                    Add
                  </Button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <div key={tag} className="flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10 text-sm">
                        <span className="text-primary font-medium">#{tag}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                          className="text-primary hover:text-primary/80"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" className="flex-1" disabled={isSubmitting}>
                  {isSubmitting ? "Posting..." : "Post"}
                </Button>
                <Button type="button" variant="outline" onClick={() => router.push("/feed")}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}