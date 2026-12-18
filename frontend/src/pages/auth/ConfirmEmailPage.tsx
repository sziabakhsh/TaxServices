import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { confirmEmail } from '../../features/auth/auth.api'
import { apiErrorMessage } from '../../services/http/apiError'

import AuthLayout from './AuthLayout'
import ResendConfirmationButton from './ResendConfirmationButton'
import '@theme/pages/auth/AuthForms.css'

type State = 'confirming' | 'confirmed' | 'failed'

export default function ConfirmEmailPage() {
  const [searchParams] = useSearchParams()

  const email = searchParams.get('email') ?? ''
  const token = searchParams.get('token') ?? ''

  const [state, setState] = useState<State>(
    email && token ? 'confirming' : 'failed'
  )
  const [error, setError] = useState(
    email && token
      ? ''
      : 'This confirmation link is invalid.'
  )

  // The link is used once, even when React runs effects twice.
  const startedRef = useRef(false)

  useEffect(() => {
    if (!email || !token || startedRef.current) {
      return
    }

    startedRef.current = true

    confirmEmail({ email, token })
      .then(() => setState('confirmed'))
      .catch((err) => {
        setError(
          apiErrorMessage(
            err,
            'This confirmation link is invalid or has expired.'
          )
        )
        setState('failed')
      })
  }, [email, token])

  if (state === 'confirming') {
    return (
      <AuthLayout
        title="Confirming your email"
        subtitle="One moment please…"
      >
        <div className="auth-form" />
      </AuthLayout>
    )
  }

  if (state === 'confirmed') {
    return (
      <AuthLayout
        title="Email confirmed"
        subtitle="Your account is ready."
      >
        <div className="auth-form">
          <div className="auth-form__success">
            Thank you. You can now sign in to your client portal.
          </div>

          <Link
            to="/login"
            className="brand-button auth-form__submit"
          >
            Sign in
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="We could not confirm your email"
      subtitle="The link may have expired or been used already."
    >
      <div className="auth-form">
        <div
          role="alert"
          className="auth-form__error"
        >
          {error}
        </div>

        {email && (
          <div className="auth-form__actions">
            <ResendConfirmationButton email={email} />
          </div>
        )}

        <p className="auth-form__switch">
          <Link to="/login">
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
