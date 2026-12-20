import { z } from 'zod'
import type { Level, Mission } from '../core/mission'

async function photoRequest(url: string, init?: RequestInit) {
  let response: Response
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(90_000), ...init })
  } catch {
    throw new Error('Der Fotospeicher ist gerade nicht erreichbar. Versuch es erneut.')
  }
  const content = await response.json().catch(() => undefined)
  if (!response.ok) {
    const message = z.object({ message: z.string() }).safeParse(content)
    if (response.status === 401) throw new LoginError(message.data?.message ?? 'Der Zugangscode ist ungültig.')
    throw new Error(message.data?.message ?? 'Die Anfrage ist fehlgeschlagen. Versuch es erneut.')
  }
  return content as unknown
}

export async function uploadLevelPhotos(mission: Mission, level: Level, files: readonly File[], code: string) {
  const data = new FormData()
  for (const file of files) data.append('photo', file)
  const result = await photoRequest(`/api/photos/${mission.id}/${level.id}/${mission.revision}`, {
    method: 'POST',
    headers: code ? { Authorization: `Bearer ${code}` } : undefined,
    body: data,
  })
  if (!z.object({ saved: z.literal(true) }).safeParse(result).success) {
    throw new Error('Der Fotospeicher hat den Upload nicht bestätigt. Versuch es erneut.')
  }
}

const gallerySchema = z.array(z.object({
  id: z.number(),
  mission: z.string(),
  task: z.string(),
  createdAt: z.iso.datetime(),
  photos: z.array(z.object({ id: z.number(), url: z.string().regex(/^\/api\/gallery\/images\/\d+$/) })),
}))

export type GallerySubmission = z.infer<typeof gallerySchema>[number]
export class LoginError extends Error {}

export async function fetchGallery(signal?: AbortSignal) {
  const result = await photoRequest('/api/gallery/photos', signal ? { signal } : undefined)
  return gallerySchema.parse(result)
}

export async function galleryLogin(code: string) {
  await photoRequest('/api/gallery/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })
}

export async function galleryLogout() {
  await photoRequest('/api/gallery/session', { method: 'DELETE' })
}
