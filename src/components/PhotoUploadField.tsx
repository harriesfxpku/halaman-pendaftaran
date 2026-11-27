import React, { useState, useRef, useEffect } from 'react'
import { Icon } from './Icon'

interface PhotoUploadFieldProps {
  label: string
  description?: string
  isPrivate?: boolean
  file: File | null
  onFileSelect: (file: File | null) => void
  disabled?: boolean
  error?: string
}

export function PhotoUploadField({
  label,
  description,
  isPrivate = false,
  file,
  onFileSelect,
  disabled = false,
  error,
}: PhotoUploadFieldProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!file) {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
      setPreviewUrl(null)
      return
    }

    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)

    return () => {
      URL.revokeObjectURL(objectUrl)
    }
  }, [file])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    setLocalError(null)

    if (!selected) {
      return
    }

    // Validasi tipe format
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png']
    if (!validTypes.includes(selected.type.toLowerCase())) {
      setLocalError('Format file harus JPG atau PNG.')
      e.target.value = ''
      return
    }

    // Validasi ukuran max 5MB (5 * 1024 * 1024 bytes)
    const maxSize = 5 * 1024 * 1024
    if (selected.size > maxSize) {
      const sizeMB = (selected.size / (1024 * 1024)).toFixed(1)
      setLocalError(`Ukuran file (${sizeMB} MB) melebihi batas maksimal 5 MB.`)
      e.target.value = ''
      return
    }

    onFileSelect(selected)
  }

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation()
    onFileSelect(null)
    setLocalError(null)
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const triggerSelect = () => {
    if (!disabled && inputRef.current) {
      inputRef.current.click()
    }
  }

  const displayError = error || localError

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-semibold text-[#3a080c] sm:text-sm">
          {label} <span className="text-red-600">*</span>
        </label>
        {isPrivate && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#d4af37]/50 bg-[#3a080c]/5 px-2.5 py-0.5 text-[11px] font-medium text-[#3a080c]">
            <Icon name="shield" className="!h-3 !w-3 text-[#a8861e]" />
            Dokumen Privat
          </span>
        )}
      </div>

      {description && (
        <p className="text-xs leading-relaxed text-slate-600">{description}</p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/jpg"
        onChange={handleFileChange}
        disabled={disabled}
        className="hidden"
        aria-label={label}
      />

      {file && previewUrl ? (
        <div className="group relative flex items-center gap-4 rounded-xl border border-[#d4af37]/50 bg-slate-50 p-3 transition hover:border-[#d4af37]">
          {/* Gambar Pratinjau */}
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
            <img
              src={previewUrl}
              alt={`Pratinjau ${label}`}
              className="h-full w-full object-cover"
            />
            {isPrivate && (
              <div
                title="Pratinjau lokal yang aman"
                className="absolute inset-x-0 bottom-0 bg-[#3a080c]/85 py-0.5 text-center text-[9px] font-medium text-[#f0d77a]"
              >
                Privat
              </div>
            )}
          </div>

          {/* Info file & aksi */}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#3a080c]">{file.name}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {(file.size / 1024).toFixed(0)} KB · {file.type.split('/')[1]?.toUpperCase()}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={triggerSelect}
                disabled={disabled}
                className="rounded-lg border border-[#d4af37]/60 bg-white px-2.5 py-1 text-xs font-semibold text-[#3a080c] transition hover:bg-[#3a080c]/5"
              >
                Ganti Foto
              </button>
              <button
                type="button"
                onClick={handleRemove}
                disabled={disabled}
                className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-100"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onClick={triggerSelect}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              triggerSelect()
            }
          }}
          className={`flex min-h-[112px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition ${
            displayError
              ? 'border-red-400 bg-red-50/60'
              : 'border-slate-300 bg-slate-50/70 hover:border-[#d4af37] hover:bg-[#3a080c]/[0.02]'
          }`}
        >
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#3a080c] text-[#d4af37]">
            <Icon name="file" className="!h-4.5 !w-4.5" />
          </div>
          <p className="text-xs font-medium text-slate-700">
            <span className="font-semibold text-[#3a080c] underline decoration-[#d4af37] underline-offset-2">
              Pilih foto
            </span>{' '}
            atau seret file ke sini
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Format JPG atau PNG (Maksimal 5 MB)
          </p>
        </div>
      )}

      {displayError && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
          <Icon name="close" className="!h-3.5 !w-3.5" />
          {displayError}
        </p>
      )}
    </div>
  )
}
