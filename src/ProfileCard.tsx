import { useLanguage } from './lib/LanguageContext'
import './profile-card.css'

export type ProfileCardData = {
  id: string
  username: string
  display_name: string
  bio: string
  avatar_url: string | null
  banner_url: string | null
}

type ProfileCardProps = {
  profile: ProfileCardData
  joinedAt?: string | null
  onEdit: () => void
  onClose: () => void
}

function ProfileCard({
  profile,
  joinedAt,
  onEdit,
  onClose,
}: ProfileCardProps) {
  const { t } = useLanguage()
  const displayName = profile.display_name?.trim() || t.common.student
  const username = profile.username?.trim() || 'student'
  const initial = displayName.charAt(0).toUpperCase()

  const joinedDate = joinedAt
    ? new Date(joinedAt).toLocaleDateString(t.profileCard.locale, {
        month: 'long',
        year: 'numeric',
      })
    : t.profileCard.dateUnavailable

  return (
    <div className="profile-card-overlay" onClick={onClose}>
      <section
        className="profile-card"
        role="dialog"
        aria-modal="true"
        aria-label={t.profileCard.ariaLabel}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="profile-card-close"
          onClick={onClose}
          aria-label={t.profileCard.closeAria}
        >
          ×
        </button>

        <div
          className={`profile-card-banner ${profile.banner_url ? 'has-banner' : ''}`}
          style={
            profile.banner_url
              ? { backgroundImage: `url("${profile.banner_url}")` }
              : undefined
          }
        >
          {!profile.banner_url && (
            <div className="profile-card-banner-decoration">
              <span />
              <span />
              <span />
            </div>
          )}
        </div>

        <div className="profile-card-main">
          <div className="profile-card-avatar">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={`${displayName}'s avatar`} />
            ) : (
              <span>{initial}</span>
            )}
          </div>

          <button
            type="button"
            className="profile-card-edit"
            onClick={onEdit}
          >
            <span>✎</span>
            {t.profileCard.editProfile}
          </button>

          <div className="profile-card-identity">
            <h2>{displayName}</h2>
            <p>@{username}</p>
          </div>

          <div className="profile-card-divider" />

          <div className="profile-card-about">
            <span className="profile-card-label">{t.profileCard.aboutMe}</span>
            <p>{profile.bio?.trim() || t.profileCard.noBio}</p>
          </div>

          <div className="profile-card-divider" />

          <div className="profile-card-member">
            <div className="profile-card-member-icon">◷</div>
            <div>
              <span className="profile-card-label">
                {t.profileCard.memberSince}
              </span>
              <p>{joinedDate}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default ProfileCard