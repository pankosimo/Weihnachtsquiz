import { useEffect, useId, useRef, useState } from 'react'
import { z } from 'zod'
import { defineGame, gameContractVersion, type GameModule, type GameViewProps } from '../../core/game-module'
import './photo.css'

export const maxPhotoCount = 20
export const maxPromptLength = 400
const maxPhotoSize = 20 * 1024 * 1024

const configSchema = z.strictObject({
  prompt: z.string().trim().min(1).max(maxPromptLength),
  requiredPhotos: z.number().int().min(1).max(maxPhotoCount),
  maxPhotos: z.number().int().min(1).max(maxPhotoCount).optional(),
}).refine(({ requiredPhotos, maxPhotos }) => maxPhotos === undefined || maxPhotos >= requiredPhotos)
const stateSchema = z.strictObject({ submitted: z.boolean() })
const actionSchema = z.strictObject({
  type: z.literal('confirm-photos'),
  count: z.number().int().min(0).max(maxPhotoCount),
})

export type PhotoTaskConfig = z.infer<typeof configSchema>
type State = z.infer<typeof stateSchema>
type Action = z.infer<typeof actionSchema>
type Photo = { url: string; name: string; file: File; signature: string; status: 'loading' | 'ready' | 'failed' }

function PhotoTaskView({ config, state, dispatch, services }: GameViewProps<PhotoTaskConfig, State, Action>) {
  const { prompt, requiredPhotos, maxPhotos = requiredPhotos } = config
  const uploadPhotos = services?.uploadPhotos
  const needsCode = Boolean(uploadPhotos && services?.uploadRequiresCode !== false)
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const focusPicker = useRef(false)
  const photoUrls = useRef(new Set<string>())
  const [photos, setPhotos] = useState<Photo[]>([])
  const [notice, setNotice] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [accessCode, setAccessCode] = useState('')
  const [uploading, setUploading] = useState(false)
  const uploadInFlight = useRef(false)
  const readyCount = photos.filter((photo) => photo.status === 'ready').length
  const ready = readyCount >= requiredPhotos && readyCount === photos.length

  useEffect(() => {
    const activeUrls = photoUrls.current
    return () => {
      for (const url of activeUrls) URL.revokeObjectURL(url)
      activeUrls.clear()
    }
  }, [])

  useEffect(() => {
    if (!focusPicker.current) return
    input.current?.focus()
    focusPicker.current = false
  }, [photos.length])

  function addPhotos(files: FileList | null) {
    if (!files?.length) return
    const next = [...photos]
    let message = ''
    for (const file of files) {
      if (next.length >= maxPhotos) {
        message = `Für diese Aufgabe kannst du bis zu ${maxPhotos} ${maxPhotos === 1 ? 'Foto' : 'Fotos'} auswählen.`
        break
      }
      if (!file.size || file.size > maxPhotoSize || (file.type && !file.type.startsWith('image/'))) {
        message = 'Wähle eine Bilddatei mit einer Größe von höchstens 20 MB.'
        continue
      }
      const signature = JSON.stringify([file.name, file.size, file.lastModified])
      if (next.some((photo) => photo.signature === signature)) {
        message = 'Dieses Foto ist bereits ausgewählt.'
        continue
      }
      const url = URL.createObjectURL(file)
      photoUrls.current.add(url)
      next.push({ url, name: file.name, file, signature, status: 'loading' })
    }
    setPhotos(next)
    setNotice(message)
  }

  function markPhoto(url: string, status: Photo['status']) {
    setPhotos((current) => current.map((photo) => photo.url === url ? { ...photo, status } : photo))
  }

  function removePhoto(url: string) {
    URL.revokeObjectURL(url)
    photoUrls.current.delete(url)
    focusPicker.current = true
    setPhotos((current) => current.filter((photo) => photo.url !== url))
    setNotice('')
    setUploadError('')
  }

  async function confirmPhotos() {
    if (!ready || uploadInFlight.current) return
    if (uploadPhotos) {
      uploadInFlight.current = true
      setUploading(true)
      setUploadError('')
      try {
        await uploadPhotos(photos.map(({ file }) => file), accessCode.trim())
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : 'Der Upload ist fehlgeschlagen.')
        return
      } finally {
        uploadInFlight.current = false
        setUploading(false)
      }
    }
    dispatch({ type: 'confirm-photos', count: readyCount })
  }

  return (
    <div className="photo-task">
      <p className="photo-prompt">{prompt}</p>
      <p id={`${id}-help`} className="photo-meta">
        {uploadPhotos
          ? 'Beim Bestätigen werden die Fotos privat gespeichert und sind für den Gastgeber sichtbar. Verwende JPG, PNG oder WebP.'
          : 'Die Fotos bleiben in diesem Tab.'}
      </p>
      {!state.submitted && (
        <div className="photo-add">
          <div className="photo-picker">
            <input ref={input} id={id} type="file"
              accept={uploadPhotos ? 'image/jpeg,image/png,image/webp' : 'image/*'} multiple={maxPhotos > 1}
              disabled={uploading || photos.length >= maxPhotos} aria-describedby={`${id}-help`}
              onChange={(event) => {
                addPhotos(event.currentTarget.files)
                event.currentTarget.value = ''
              }} />
            <label htmlFor={id}>Fotos auswählen</label>
          </div>
          <span className="photo-meta" role="status">
            {maxPhotos === requiredPhotos ? `${readyCount} von ${requiredPhotos} Fotos bereit`
              : `${readyCount} Fotos bereit (mindestens ${requiredPhotos})`}
          </span>
        </div>
      )}
      {notice && <p className="photo-meta" role="status">{notice}</p>}
      {photos.length > 0 && (
        <ul className="photo-previews" aria-label="Ausgewählte Fotos">
          {photos.map((photo) => (
            <li key={photo.url}>
              {photo.status === 'failed' ? <p role="status">Die Bilddatei konnte nicht geöffnet werden.</p> : (
                <img src={photo.url} alt={photo.name} onLoad={() => markPhoto(photo.url, 'ready')}
                  onError={() => markPhoto(photo.url, 'failed')} />
              )}
              <span className="photo-filename">{photo.name}</span>
              {!state.submitted && (
                <button className="photo-remove" type="button" disabled={uploading} aria-label={`${photo.name} entfernen`}
                  onClick={() => removePhoto(photo.url)}>Entfernen</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!state.submitted && needsCode && (
        <label className="photo-code">
          Upload-Code
          <input type="password" autoComplete="off" maxLength={128} value={accessCode} disabled={uploading}
            onChange={(event) => setAccessCode(event.currentTarget.value)} />
        </label>
      )}
      {uploadError && <p className="photo-meta" role="alert">{uploadError}</p>}
      {uploading && <p className="photo-meta" role="status">Die Fotos werden hochgeladen.</p>}
      {!state.submitted && (
        <button className="button primary" type="button"
          disabled={!ready || uploading || (needsCode && !accessCode.trim())}
          onClick={() => { void confirmPhotos() }}>
          {uploadError ? 'Upload erneut versuchen' : uploadPhotos ? 'Fotos hochladen und bestätigen' : 'Aufgabe abschließen'}
        </button>
      )}
    </div>
  )
}

const module = {
  id: 'fotoaufgabe',
  contractVersion: gameContractVersion,
  stateVersion: 1,
  configSchema,
  stateSchema,
  actionSchema,
  initialize: () => ({ submitted: false }),
  update(config, state, action) {
    if (state.submitted) return { state, status: 'complete', progress: 1 }
    if (action.count > (config.maxPhotos ?? config.requiredPhotos)) {
      return { state, status: 'failure', message: 'Für diese Aufgabe wurden zu viele Fotos ausgewählt.' }
    }
    if (action.count < config.requiredPhotos) {
      return { state, status: 'failure', message: 'Es fehlen noch Fotos für diese Aufgabe.' }
    }
    return {
      state: { submitted: true },
      status: 'complete',
      progress: 1,
      message: 'Fotoaufgabe abgeschlossen.',
    }
  },
  View: PhotoTaskView,
} satisfies GameModule<PhotoTaskConfig, State, Action>

export const photoTask = defineGame(module)
