
import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Mail, MapPin, Phone, Send } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import PageHero from '../../components/PageHero'
import { createContactUs } from '../../features/contact/contact.api'
import type { CreateContactUsRequest } from '../../features/contact/contact.types'
import '../../theme/tax-ridge/pages/public/ContactPage.css'

const initialForm: CreateContactUsRequest = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  message: ''
}

const contactDetails = [
  {
    Icon: Phone,
    title: 'Phone',
    text: 'Contact information coming soon'
  },
  {
    Icon: Mail,
    title: 'Email',
    text: 'Send us a message online'
  },
  {
    Icon: MapPin,
    title: 'Service area',
    text: 'Serving individuals and businesses'
  }
]

export default function ContactPage() {
  const [formData, setFormData] =
    useState<CreateContactUsRequest>(initialForm)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target

    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setError('')
    setSuccess(false)
    setLoading(true)

    try {
      await createContactUs(formData)

      setSuccess(true)
      setFormData(initialForm)
    } catch (err) {
      console.error('Contact Us submission failed:', err)
      setError(
        'Unable to send your message. Please try again later.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Navbar />

      <main>
        <PageHero
          eyebrow="CONTACT US"
          title="Let’s talk about what you need."
          text="Tell us a little about your accounting or tax needs and we’ll help you understand the next step."
        />

        <section className="contact-page">
          <div className="section-shell contact-page__layout">

            <div>
              <div className="section-eyebrow">GET IN TOUCH</div>

              <h2 className="section-title">
                We’re here to help.
              </h2>

              <p className="section-copy">
                Use the form to send a message. Our team will
                review your request and get back to you.
              </p>

              <div className="contact-page__details">
                {contactDetails.map(({ Icon, title, text }) => (
                  <div
                    key={title}
                    className="contact-page__detail"
                  >
                    <div className="icon-box">
                      <Icon size={21} />
                    </div>

                    <div>
                      <h3>{title}</h3>
                      <p>{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form
              className="glass-card contact-page__form"
              onSubmit={handleSubmit}
            >
              <div className="contact-page__form-grid">

                <label className="field">
                  <span>First name</span>
                  <input
                    type="text"
                    name="firstName"
                    placeholder="Your first name"
                    value={formData.firstName}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    disabled={loading}
                  />
                </label>

                <label className="field">
                  <span>Last name</span>
                  <input
                    type="text"
                    name="lastName"
                    placeholder="Your last name"
                    value={formData.lastName}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    disabled={loading}
                  />
                </label>

                <label className="field contact-page__full">
                  <span>Email address</span>
                  <input
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    maxLength={256}
                    disabled={loading}
                  />
                </label>

                <label className="field contact-page__full">
                  <span>Phone number</span>
                  <input
                    type="tel"
                    name="phoneNumber"
                    placeholder="Your phone number"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    required
                    maxLength={30}
                    disabled={loading}
                  />
                </label>

                <label className="field contact-page__full">
                  <span>How can we help?</span>
                  <textarea
                    name="message"
                    rows={6}
                    placeholder="Tell us briefly what you need help with..."
                    value={formData.message}
                    onChange={handleChange}
                    required
                    maxLength={2000}
                    disabled={loading}
                  />
                </label>

              </div>

              {error && (
                <p className="contact-page__error" role="alert">
                  {error}
                </p>
              )}

              {success && (
                <p className="contact-page__success" role="status">
                  Your message has been sent successfully.
                  We will get back to you soon.
                </p>
              )}

              <button
                type="submit"
                className="brand-button contact-page__submit"
                disabled={loading}
              >
                <Send size={17} />
                {loading ? 'Sending...' : 'Send message'}
              </button>

            </form>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}
