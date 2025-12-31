import type React from "react"
import { DataProvider } from "@/lib/data-context"
import { FollowProvider } from "@/lib/follow-context"
import { NotificationProvider } from "@/lib/notification-context"
import { Toaster } from "@/components/ui/sonner"

export default function EditPostLayout({ children }: { children: React.ReactNode }) {
  return (
    <DataProvider>
      <FollowProvider>
        <NotificationProvider>
          {children}
          <Toaster />
        </NotificationProvider>
      </FollowProvider>
    </DataProvider>
  )
}
