
import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Mail, MapPin, Phone, Send } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import PageHero from '../../components/PageHero'
import { services } from '../../data/services'
import { brand } from '@theme/brand'
import { createContactUs } from '../../features/contact/contact.api'
import type { CreateContactUsRequest } from '../../features/contact/contact.types'
import '@theme/pages/public/ContactPage.css'

const initialForm: CreateContactUsRequest = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  message: ''
}

const contactDetails = [
  {
    Icon: Mail,
    title: 'Email',
    text: '[Insert business email]'
  },
  {
    Icon: Phone,
    title: 'Phone',
    text: 'Text message and voicemail only'
  },
  {
    Icon: MapPin,
    title: 'Service',
    text: 'Online throughout the year'
  }
]

// Service choices come from the shared services data, plus a generic option.
const serviceOptions = [
  ...services.map(service => service.cardTitle),
  'Other inquiry'
]

export default function ContactPage() {
  const [formData, setFormData] =
    useState<CreateContactUsRequest>(initialForm)

  // Form-only fields (not part of the contact API model).
  const [service, setService] = useState('')
  const [consent, setConsent] = useState(false)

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
      // The API has no "service" field yet, so a chosen service is sent as the first line of the message.
      await createContactUs({
        ...formData,
        message: service
          ? `Service: ${service}\n\n${formData.message}`
          : formData.message
      })

      setSuccess(true)
      setFormData(initialForm)
      setService('')
      setConsent(false)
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
          eyebrow="Contact Tax Ridge"
          title="Let’s talk about your tax needs."
          text="Tell us a little about what you need help with. We aim to respond to inquiries within two business days."
        />

        <section className="contact-page">
          <div className="section-shell contact-page__layout">

            <div>
              <div className="section-eyebrow">Start a conversation</div>

              <h2 className="section-title">
                How can we help?
              </h2>

              <p className="section-copy">
                Whether you need personal tax preparation, corporate
                tax services, or help understanding a tax issue, a
                short description is a good place to start.
              </p>

              <div className="contact-page__notice">
                Please do not include your Social Insurance Number,
                date of birth, banking details, CRA account
                information, tax slips, or copies of identification
                in this form. We will arrange an appropriate secure
                method if documents are required.
              </div>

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

              <p className="contact-page__note">
                Our phone line is not staffed for live calls. Please
                leave a voicemail or send a text message.
              </p>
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
                  <span>Service</span>
                  <select
                    name="service"
                    value={service}
                    onChange={e => setService(e.target.value)}
                    disabled={loading}
                  >
                    <option value="">Select a service</option>
                    {serviceOptions.map(option => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field contact-page__full">
                  <span>Brief description</span>
                  <textarea
                    name="message"
                    rows={6}
                    placeholder="Please describe the type of assistance you are looking for. Do not include confidential information."
                    value={formData.message}
                    onChange={handleChange}
                    required
                    maxLength={1950}
                    disabled={loading}
                  />
                </label>

                <label className="contact-page__consent contact-page__full">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={e => setConsent(e.target.checked)}
                    required
                    disabled={loading}
                  />
                  <span>
                    I agree that {brand.name} may use the information
                    provided to respond to my inquiry.
                  </span>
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
                {loading ? 'Sending...' : 'Send inquiry'}
              </button>

            </form>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}
