import type React from "react"
import { NotificationProvider } from "@/lib/notification-context"

export default function NotificationsLayout({ children }: { children: React.ReactNode }) {
  return <NotificationProvider>{children}</NotificationProvider>
}
