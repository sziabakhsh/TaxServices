import { useEffect, useState } from 'react'

import { resendEmailConfirmation } from '../../features/auth/auth.api'
import { apiErrorMessage } from '../../services/http/apiError'

const COOLDOWN_SECONDS = 60

/**
 * Sends a new email confirmation link. Waits a minute between sends.
 */
export default function ResendConfirmationButton({
  email,
  startWithCooldown = false,
}: {
  email: string
  startWithCooldown?: boolean
}) {
  const [seconds, setSeconds] = useState(
    startWithCooldown ? COOLDOWN_SECONDS : 0
  )
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (seconds <= 0) {
      return
    }

    const timer = window.setInterval(() => {
      setSeconds((current) =>
        current <= 1 ? 0 : current - 1
      )
    }, 1000)

    return () => window.clearInterval(timer)
  }, [seconds])

  async function resend() {
    if (!email || seconds > 0) {
      return
    }

    setBusy(true)
    setMessage('')
    setError('')

    try {
      await resendEmailConfirmation(email)
      setMessage(`We sent a new confirmation link to ${email}.`)
      setSeconds(COOLDOWN_SECONDS)
    } catch (err) {
      setError(
        apiErrorMessage(
          err,
          'We could not send a new confirmation link. Please try again.'
        )
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {message && (
        <div className="auth-form__success">
          {message}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="auth-form__error"
        >
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={busy || seconds > 0 || !email}
        onClick={resend}
        className="auth-form__secondary"
      >
        {busy
          ? 'Sending…'
          : seconds > 0
            ? `Resend confirmation email in ${seconds}s`
            : 'Resend confirmation email'}
      </button>
    </>
  )
}
