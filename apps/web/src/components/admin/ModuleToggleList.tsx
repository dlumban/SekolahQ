'use client'

import { useState } from 'react'
import { api } from '@/lib/trpc-client'

type ModuleItem = {
  id: string
  label: string
  description: string
  isActive: boolean
  isAlwaysOn: boolean
}

export function ModuleToggleList({ modules }: { modules: ModuleItem[] }): React.JSX.Element {
  const [states, setStates] = useState<Record<string, boolean>>(
    Object.fromEntries(modules.map((m) => [m.id, m.isActive]))
  )
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState('')

  const toggle = api.kernel.toggleModule.useMutation({
    onSuccess: (data) => {
      setStates((prev) => ({ ...prev, [data.moduleId]: data.isActive }))
      setSaving(null)
    },
    onError: (e) => {
      setError(e.message)
      setSaving(null)
    },
  })

  function handleToggle(moduleId: string, enable: boolean) {
    setSaving(moduleId)
    setError('')
    toggle.mutate({ moduleId, enable })
  }

  return (
    <div className="space-y-3">
      {error && <p className="text-sm text-red-600">{error}</p>}
      {modules.map((m) => {
        const isOn = states[m.id] ?? m.isActive
        const isSaving = saving === m.id
        return (
          <div
            key={m.id}
            className={`rounded-xl border bg-white p-4 flex items-start justify-between gap-4 ${m.isAlwaysOn ? 'opacity-60' : ''}`}
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium">{m.label}</p>
                {m.isAlwaysOn && (
                  <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                    Selalu aktif
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">{m.description}</p>
            </div>

            <button
              disabled={m.isAlwaysOn || isSaving}
              onClick={() => handleToggle(m.id, !isOn)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none disabled:cursor-not-allowed ${
                isOn ? 'bg-primary' : 'bg-muted'
              }`}
              role="switch"
              aria-checked={isOn}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                  isOn ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        )
      })}
    </div>
  )
}
