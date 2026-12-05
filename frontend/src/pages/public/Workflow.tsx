import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import PageHero from '../../components/PageHero'
import '@theme/pages/public/Workflow.css'

const steps = [
    {
        title: 'Initial inquiry',
        text: 'Contact us with a brief description of your tax needs. Please do not send sensitive personal or tax documents through the public contact form.'
    },
    {
        title: 'Identity verification',
        text: 'For new clients, we arrange a private Microsoft Teams meeting to verify identity using current government-issued photo identification.'
    },
    {
        title: 'Scope & fees',
        text: 'We clarify the services required, identify any limitations, and confirm the applicable fee before work begins.'
    },
    {
        title: 'Secure document exchange',
        text: 'We arrange a secure method for sharing the tax information and supporting documents needed for your engagement.'
    },
    {
        title: 'Preparation & review',
        text: 'We prepare the agreed work, review the information available, and follow up if clarification or additional documents are needed.'
    },
    {
        title: 'Approval & filing',
        text: 'You review and approve the completed return or filing before we submit it where electronic filing is available and permitted.'
    }
]

export default function Workflow() {

    return (
        <>
            <Navbar />
            <main>
                <PageHero eyebrow="A straightforward process" title="How It Works" text="A clear, secure process from your first inquiry through preparation, review, and filing." />

                <section className="workflow-page">
                    <div className="section-shell">
                        <div className="workflow-page__header">
                            <div className="section-eyebrow">Your experience with Tax Ridge</div>
                            <h2 className="section-title">Six steps. Clear expectations.</h2>
                            <p className="section-copy">We’ll explain what happens at each stage so you know what to expect and what is needed from you.</p>
                        </div>

                        <ol className="workflow-page__steps">
                            {steps.map((step, index) => (
                                <li key={step.title} className="workflow-page__step">
                                    <span className="workflow-page__number">{String(index + 1).padStart(2, '0')}</span>
                                    <h3>{step.title}</h3>
                                    <p>{step.text}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                <section className="workflow-page__band">
                    <div className="section-shell workflow-page__band-inner">
                        <div>
                            <h2>Your information deserves care.</h2>
                            <p>We use secure communication and document-sharing procedures for client work. The exact method and instructions will be provided directly during onboarding.</p>
                        </div>
                        <Link to="/contact" className="brand-button workflow-page__band-button">
                            Start with an inquiry <ArrowRight size={17} />
                        </Link>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    )

}
