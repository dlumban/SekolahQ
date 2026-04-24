'use client'

import { useEffect, useCallback } from 'react'

const DB_NAME = 'sekolahq-offline'
const STORE_NAME = 'queue'
const DB_VERSION = 1

export interface QueueItem {
  id?: number
  type: string
  payload: unknown
  teacherId: string
  createdAt: string
  attempts: number
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function addToQueue(item: Omit<QueueItem, 'id'>): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).add(item)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function getAllQueued(): Promise<QueueItem[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const req = tx.objectStore(STORE_NAME).getAll()
    req.onsuccess = () => resolve(req.result as QueueItem[])
    req.onerror = () => reject(req.error)
  })
}

async function removeFromQueue(id: number): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function flushQueue(): Promise<void> {
  const items = await getAllQueued()
  if (items.length === 0) return

  for (const item of items) {
    try {
      const res = await fetch('/api/trpc/attendance.submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ json: item.payload }),
      })
      if (res.ok && item.id != null) {
        await removeFromQueue(item.id)
      }
    } catch {
      // leave in queue, retry next time
    }
  }
}

export function useOfflineQueue() {
  useEffect(() => {
    const handleOnline = () => {
      flushQueue().catch(console.error)
    }

    window.addEventListener('online', handleOnline)

    // Flush on mount too, in case we came back online during a reload
    if (navigator.onLine) {
      flushQueue().catch(console.error)
    }

    return () => window.removeEventListener('online', handleOnline)
  }, [])

  const enqueue = useCallback(
    async (item: { type: string; payload: unknown; teacherId: string }) => {
      await addToQueue({
        ...item,
        createdAt: new Date().toISOString(),
        attempts: 0,
      })
    },
    []
  )

  return { enqueue }
}

export async function getQueuedCount(): Promise<number> {
  const items = await getAllQueued()
  return items.length
}
