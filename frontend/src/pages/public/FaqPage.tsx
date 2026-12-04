import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import PageHero from '../../components/PageHero'
import '../../theme/tax-ridge/pages/public/FaqPage.css'
const faqs = [
    ['What types of clients do you work with?', 'We support individuals and businesses with accounting, tax, bookkeeping, and related financial service needs.'], 
    ['How do I get started?', 'The easiest first step is to contact us and tell us what you need help with. We can then discuss the service and information required.'], 
    ['Can I access my information online?', 'The client portal is being built to provide a secure place for clients to manage their profile, cases, documents, and other information.'], 
    ['Do you provide business accounting services?', 'Yes. Our public services include business tax, accounting, bookkeeping, and tax compliance support.'], 
    ['Is my information kept confidential?', 'Privacy and careful handling of financial information are core principles of the client experience.']]
export default function FaqPage() {
    const [open, setOpen] = useState(0);
    return (
        <>
            <Navbar />
            <main>
                <PageHero eyebrow="FAQ" title="Answers to common questions." text="A simple starting point for understanding our services and how the client experience works." />
                <section className="faq-page"><div className="section-shell faq-page__inner">
                    <div className="faq-page__list">
                        {
                            faqs.map(([q, a], i) => <div key={q} className="faq-page__item">
                                <button type="button" onClick={() => setOpen(open === i ? -1 : i)} className="faq-page__question">
                                    <span>{q}</span>
                                    <ChevronDown size={20} className={open === i ? 'faq-page__chevron faq-page__chevron--open' : 'faq-page__chevron'} />
                                </button>
                                {open === i && <div className="faq-page__answer">{a}</div>}
                            </div>)
                        }
                    </div>
                </div>
                </section>
            </main>
            <Footer />
        </>
    )
}
