import { BadgeCheck, HeartHandshake, ShieldCheck, Target } from 'lucide-react'
import PageHero from '../../components/PageHero'
import Footer from '../../components/Footer'
import Navbar from '../../components/Navbar'
import '../../theme/tax-ridge/pages/public/AboutPage.css'
const values = [{ icon: HeartHandshake, title: 'Personalized service', text: 'We take the time to understand your situation instead of treating every client the same.' }, { icon: ShieldCheck, title: 'Privacy and care', text: 'Your financial information deserves careful handling, clear communication, and respect.' }, { icon: Target, title: 'Practical guidance', text: 'We focus on clear next steps and useful advice you can understand and act on.' }, { icon: BadgeCheck, title: 'Reliable support', text: 'Our goal is to make accounting and tax work feel organized, predictable, and manageable.' }]
export default function AboutPage() {
    return (
        <>
            <Navbar />
            <main>
                <PageHero eyebrow="ABOUT AMAZING" title="Professional support for your financial journey." text="Amazing Accountant and Tax Services helps individuals and businesses navigate accounting and tax responsibilities with a practical, personalized approach." />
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
