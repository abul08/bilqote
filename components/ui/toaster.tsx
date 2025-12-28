"use client"

import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  ToastIcon,
} from "@/components/ui/toast"
import { useToast } from "@/components/ui/use-toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, variant, duration = 5000, ...props }) {
        return (
          <Toast key={id} variant={variant} duration={duration} {...props}>
            <div className="flex items-start gap-3 flex-1">
              <ToastIcon variant={variant || "default"} />
              <div className="grid gap-1 flex-1">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && (
                  <ToastDescription>{description}</ToastDescription>
                )}
              </div>
            </div>
            {action}
            <ToastClose />
            {/* Progress bar */}
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-current/10 overflow-hidden rounded-b-lg">
              <div 
                className="h-full bg-current/30 toast-progress"
                style={{
                  animationDuration: `${duration}ms`,
                }}
              />
            </div>
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}

