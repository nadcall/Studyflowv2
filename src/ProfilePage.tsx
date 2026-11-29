import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { supabase } from './lib/supabaseClient'
import { useLanguage } from './lib/LanguageContext'
import './profile.css'

type Profile = {
  id: string
  username: string
  display_name: string
  bio: string
  avatar_url: string | null
  banner_url: string | null
}

type ProfilePageProps = {
  userId: string
  onClose: () => void
  onProfileUpdated: (profile: Profile) => void
}

// Username default memakai underscore agar lolos validasi (hyphen tidak diizinkan)
const emptyProfile = (userId: string): Profile => ({
  id: userId,
  username: `student_${userId.slice(0, 6)}`,
  display_name: 'Student',
  bio: '',
  avatar_url: null,
  banner_url: null,
})

const MAX_IMAGE_SIZE = 5 * 1024 * 1024

// Hanya format gambar aman (SVG sengaja tidak diizinkan)
const ALLOWED_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

function ProfilePage({
  userId,
  onClose,
  onProfileUpdated,
}: ProfilePageProps) {
  const { t } = useLanguage()
  const [profile, setProfile] = useState<Profile>(() => emptyProfile(userId))
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [bannerFile, setBannerFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [bannerPreview, setBannerPreview] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const avatarInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)

  // Tutup dengan tombol Escape
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    let active = true

    async function loadProfile() {
      setLoading(true)
      setError('')

      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (!active) return

      if (fetchError) {
        setError(fetchError.message)
        setLoading(false)
        return
      }

      if (data) {
        setProfile({
          id: data.id,
          // Username lama yang memuat karakter tidak valid (misalnya "-") dirapikan
          username: (data.username ?? '')
            .toLowerCase()
            .replace(/[^a-z0-9_.]/g, '_'),
          display_name: data.display_name ?? 'Student',
          bio: data.bio ?? '',
          avatar_url: data.avatar_url,
          banner_url: data.banner_url,
        })
      } else {
        const initialProfile = emptyProfile(userId)
        const { error: insertError } = await supabase
          .from('profiles')
          .upsert(initialProfile, { onConflict: 'id' })

        if (!active) return

        if (insertError) {
          setError(insertError.message)
        } else {
          setProfile(initialProfile)
          onProfileUpdated(initialProfile)
        }
      }

      setLoading(false)
    }

    void loadProfile()

    return () => {
      active = false
    }
    // onProfileUpdated sengaja tidak dimasukkan agar profil tidak dimuat ulang
    // setiap kali App dirender ulang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  // Bersihkan URL preview lama
  useEffect(() => {
    return () => {
      if (avatarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreview)
      }
      if (bannerPreview.startsWith('blob:')) {
        URL.revokeObjectURL(bannerPreview)
      }
    }
  }, [avatarPreview, bannerPreview])

  function handleImageChange(
    event: ChangeEvent<HTMLInputElement>,
    type: 'avatar' | 'banner'
  ) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!(file.type in ALLOWED_TYPES)) {
      setError(t.profilePage.invalidImageType)
      event.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError(t.profilePage.imageTooLarge)
      event.target.value = ''
      return
    }

    setError('')
    setSuccess('')

    const preview = URL.createObjectURL(file)

    if (type === 'avatar') {
      setAvatarFile(file)
      setAvatarPreview(preview)
    } else {
      setBannerFile(file)
      setBannerPreview(preview)
    }

    event.target.value = ''
  }

  async function uploadImage(file: File, type: 'avatar' | 'banner') {
    const extension = ALLOWED_TYPES[file.type] ?? 'jpg'
    const path = `${userId}/${type}-${Date.now()}.${extension}`

    const { error: uploadError } = await supabase.storage
      .from('profile-assets')
      .upload(path, file, {
        upsert: false,
        contentType: file.type,
      })

    if (uploadError) throw uploadError

    const { data } = supabase.storage
      .from('profile-assets')
      .getPublicUrl(path)

    return data.publicUrl
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const username = profile.username.trim().toLowerCase().replace(/^@/, '')
    const displayName = profile.display_name.trim()

    if (!username || !displayName) {
      setError(t.profilePage.requiredFields)
      return
    }

    if (!/^[a-z0-9_.]{3,24}$/.test(username)) {
      setError(t.profilePage.invalidUsername)
      return
    }

    setSaving(true)

    try {
      let avatarUrl = profile.avatar_url
      let bannerUrl = profile.banner_url

      if (avatarFile) {
        avatarUrl = await uploadImage(avatarFile, 'avatar')
      }

      if (bannerFile) {
        bannerUrl = await uploadImage(bannerFile, 'banner')
      }

      const updatedProfile: Profile = {
        ...profile,
        username,
        display_name: displayName,
        bio: profile.bio.trim(),
        avatar_url: avatarUrl,
        banner_url: bannerUrl,
      }

      const { error: saveError } = await supabase
        .from('profiles')
        .upsert(updatedProfile, { onConflict: 'id' })

      if (saveError) throw saveError

      setProfile(updatedProfile)
      setAvatarFile(null)
      setBannerFile(null)
      setAvatarPreview('')
      setBannerPreview('')
      onProfileUpdated(updatedProfile)
      setSuccess(t.profilePage.savedMsg)
    } catch (saveError) {
      console.error('PROFILE SAVE ERROR:', saveError)

      const errorData = saveError as {
        message?: string
        error?: string
        details?: string
        hint?: string
      }

      const message =
        errorData?.message ||
        errorData?.error ||
        errorData?.details ||
        t.profilePage.unknownError

      setError(message)
    } finally {
      setSaving(false)
    }
  }

  const avatarSource = avatarPreview || profile.avatar_url
  const bannerSource = bannerPreview || profile.banner_url

  return (
    <div className="profile-overlay" onMouseDown={onClose}>
      <section
        className="profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="profile-modal-header">
          <div>
            <span className="profile-eyebrow">{t.profilePage.eyebrow}</span>
            <h2 id="profile-title">{t.profilePage.title}</h2>
          </div>

          <button
            className="profile-icon-button"
            type="button"
            onClick={onClose}
            aria-label={t.profilePage.closeAria}
          >
            ×
          </button>
        </header>

        {loading ? (
          <div className="profile-loading">{t.profilePage.loading}</div>
        ) : (
          <form className="profile-form" onSubmit={handleSave}>
            <div className="profile-preview">
              <div
                className="profile-banner"
                style={
                  bannerSource
                    ? { backgroundImage: `url("${bannerSource}")` }
                    : undefined
                }
              >
                <button
                  className="profile-upload-banner"
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                >
                  {t.profilePage.changeBanner}
                </button>

                <input
                  ref={bannerInputRef}
                  className="profile-hidden-input"
                  type="file"
                  hidden
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => handleImageChange(event, 'banner')}
                />
              </div>

              <div className="profile-avatar-row">
                <div className="profile-avatar-large">
                  {avatarSource ? (
                    <img src={avatarSource} alt="Profile avatar" />
                  ) : (
                    <span>
                      {(profile.display_name || 'S').charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>

                <button
                  className="profile-upload-avatar"
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                >
                  {t.profilePage.changeAvatar}
                </button>

                <input
                  ref={avatarInputRef}
                  className="profile-hidden-input"
                  type="file"
                  hidden
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => handleImageChange(event, 'avatar')}
                />
              </div>

              <div className="profile-preview-info">
                <h3>{profile.display_name || t.profilePage.yourName}</h3>
                <span>@{profile.username || 'username'}</span>
                <p>{profile.bio || t.profilePage.bioFallback}</p>
              </div>
            </div>

            <div className="profile-fields">
              <label>
                {t.profilePage.displayName}
                <input
                  type="text"
                  maxLength={40}
                  value={profile.display_name}
                  onChange={(event) =>
                    setProfile((previous) => ({
                      ...previous,
                      display_name: event.target.value,
                    }))
                  }
                  placeholder={t.profilePage.displayNamePlaceholder}
                  required
                />
              </label>

              <label>
                {t.profilePage.username}
                <input
                  type="text"
                  maxLength={24}
                  value={profile.username}
                  onChange={(event) =>
                    setProfile((previous) => ({
                      ...previous,
                      username: event.target.value,
                    }))
                  }
                  placeholder="your_username"
                  required
                />
                <small>{t.profilePage.usernameHint}</small>
              </label>

              <label>
                {t.profilePage.bio}
                <textarea
                  rows={3}
                  maxLength={160}
                  value={profile.bio}
                  onChange={(event) =>
                    setProfile((previous) => ({
                      ...previous,
                      bio: event.target.value,
                    }))
                  }
                  placeholder={t.profilePage.bioPlaceholder}
                />
                <small>{profile.bio.length}/160</small>
              </label>
            </div>

            {error && <p className="profile-message error">{error}</p>}
            {success && <p className="profile-message success">{success}</p>}

            <footer className="profile-modal-footer">
              <button
                className="profile-cancel-button"
                type="button"
                onClick={onClose}
              >
                {t.common.close}
              </button>

              <button
                className="profile-save-button"
                type="submit"
                disabled={saving}
              >
                {saving ? t.profilePage.saving : t.profilePage.saveChanges}
              </button>
            </footer>
          </form>
        )}
      </section>
    </div>
  )
}

export default ProfilePage