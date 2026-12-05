import { BadgeCheck, HeartHandshake, ShieldCheck, Target } from 'lucide-react'
import PageHero from '../../components/PageHero'
import Footer from '../../components/Footer'
import Navbar from '../../components/Navbar'
import '@theme/pages/public/AboutPage.css'
const values = [{ icon: HeartHandshake, title: 'Personalized service', text: 'We take the time to understand your situation instead of treating every client the same.' }, { icon: ShieldCheck, title: 'Privacy and care', text: 'Your financial information deserves careful handling, clear communication, and respect.' }, { icon: Target, title: 'Practical guidance', text: 'We focus on clear next steps and useful advice you can understand and act on.' }, { icon: BadgeCheck, title: 'Reliable support', text: 'Our goal is to make accounting and tax work feel organized, predictable, and manageable.' }]
const commitments = [
    { title: 'Personal attention', text: 'We take time to understand your circumstances rather than treating every tax file the same.' },
    { title: 'Clear communication', text: 'We explain the process, information needed, fees, and next steps in straightforward language.' },
    { title: 'Year-round support', text: 'Tax questions do not stop after filing season. Our services are available throughout the year.' }
]
export default function AboutPage() {
    return (
        <>
            <Navbar />
            <main>
                <PageHero eyebrow="About Tax Ridge" title="Professional tax service. A personal approach." text="We believe good tax service starts with listening, understanding the details, and giving clients clear information they can act on." />
                <section className="about-page__who">
                    <div className="section-shell about-page__who-layout">
                        <div>
                            <div className="section-eyebrow">Who we are</div>
                            <h2 className="section-title">Experience, attention, and practical thinking.</h2>
                            <p className="section-copy">Tax Ridge Financial Inc. is an online tax services firm serving individuals and small to medium-sized businesses. With more than 10 years of experience in tax and accounting, our team brings a careful, practical approach to tax compliance and problem-solving.</p>
                            <p className="about-page__extra-copy">We know that tax matters can feel complicated, especially when a letter arrives from the CRA or a situation falls outside the usual annual filing process. Our role is to help clients understand what matters, what information is needed, and what steps may be available.</p>
                            <p className="about-page__extra-copy">We value clear communication, professional care, and a working relationship built on trust.</p>
                        </div>
                        <div className="about-page__photo" role="img" aria-label="City skyline and mountains" />
                    </div>
                </section>
                <section className="about-page__commitments">
                    <div className="section-shell">
                        <div className="section-eyebrow">What clients can expect</div>
                        <h2 className="section-title">Our commitments</h2>
                        <div className="about-page__commitment-grid">
                            {commitments.map(({ title, text }) => (
                                <article key={title} className="about-page__commitment">
                                    <h3>{title}</h3>
                                    <p>{text}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
                <section className="about-page__intro">
                    <div className="section-shell about-page__intro-layout">
                        <div>
                            <div className="section-eyebrow">OUR APPROACH</div>
                            <h2 className="section-title">Clarity first. Service that feels personal.</h2>
                            <p className="section-copy">Financial and tax matters can become complicated quickly. Our approach is to simplify the process, explain what matters, and help you stay organized from one step to the next.</p>
                            <p className="about-page__extra-copy">Whether you need help with personal tax matters, business accounting, bookkeeping, or ongoing compliance, we aim to provide dependable support that fits your needs.</p>
                        </div>
                        <div className="about-page__trust-wrap"><div className="about-page__trust-card">
                            <div className="about-page__trust-icon"><ShieldCheck size={28} /></div>
                            <h3>A client experience built on trust.</h3>
                            <p>Clear communication, organized information, and professional attention are at the center of the experience we want every client to have.</p>
                        </div>
                        </div>
                    </div>
                </section>
                <section className="about-page__values"><div className="section-shell">
                    <div className="section-eyebrow">WHAT MATTERS TO US</div>
                <h2 className="section-title">The principles behind our service.</h2>
                <div className="about-page__value-grid">{values.map(({ icon: Icon, title, text }) => <article key={title} className="glass-card about-page__value-card">
                    <div className="about-page__value-icon"><Icon size={24} />
                </div><h3>{title}</h3>
                    <p>{text}</p></article>)}</div></div>
                </section>
            </main>
            <Footer />
        </>
    )
}
