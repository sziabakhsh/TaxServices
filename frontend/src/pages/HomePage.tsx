import type { ReactNode } from 'react'
import { ArrowRight, BadgeCheck, Clock3, Lightbulb, LockKeyhole, MessagesSquare, ShieldCheck, UserRoundCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { servicePath, services } from '../data/services'
import { brand } from '@theme/brand'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import '@theme/pages/HomePage.css'

const benefits: { icon: typeof BadgeCheck; title: string; text?: string }[] = [
  { icon: MessagesSquare, title: 'Clear communication' },
  { icon: Lightbulb, title: 'Practical, considered advice' },
  { icon: UserRoundCheck, title: 'Personal attention' },
  { icon: LockKeyhole, title: 'Secure online collaboration' },
]
function Eyebrow({ children }: { children: ReactNode }) { return <div className="home-eyebrow"><span />{children}</div> }

export default function HomePage() {
  return <div id="top" className="home-page"><Navbar/><main>
    <section className="home-hero">
      <div className="home-hero__inner section-shell">
        <div className="home-hero__content">
          <Eyebrow>{brand.name}</Eyebrow>
          <h1 className="home-hero__title">Tax Expertise.<br/><span>Personal Attention.</span></h1>
          <p className="home-hero__text">Tax challenges deserve more than a quick answer. Professional tax services, practical solutions, and personalized support for individuals and businesses.</p>
          <div className="home-hero__actions"><a href="/contact" className="brand-button">Discuss Your Tax Needs <ArrowRight size={18}/></a><a href="/services" className="outline-button">Explore Our Services</a></div>
          <div className="home-hero__trust">
            <div className="home-trust-item"><ShieldCheck size={30}/><div><strong>Trusted & Reliable</strong><span>Your success is our priority</span></div></div>
            <div className="home-trust-item"><BadgeCheck size={30}/><div><strong>Expert Guidance</strong><span>Years of experience</span></div></div>
            <div className="home-trust-item"><Clock3 size={30}/><div><strong>Save Time & Money</strong><span>Efficient & accurate service</span></div></div>
          </div>
        </div>
        <div className="home-hero__image" />
      </div>
      <div className="home-hero__shape home-hero__shape--one"/><div className="home-hero__shape home-hero__shape--two"/>
    </section>

    <section id="services" className="home-section"><div className="section-shell"><div className="home-section__header"><div><Eyebrow>More than tax filing</Eyebrow><h2 className="home-section__title">Practical solutions when you need them.</h2><p className="home-section__copy">From annual tax filings to questions that need a closer look, our team helps you understand your tax position, address challenges, and move forward with confidence.</p></div><a href="/services" className="home-section__link">View All Services <ArrowRight size={17}/></a></div><div className="home-services">{services.map(({slug,icon:Icon,cardTitle,homeText})=><article key={slug} className="glass-card home-service-card"><div className="home-service-card__icon"><Icon size={27}/></div><h3>{cardTitle}</h3><p>{homeText}</p><Link to={servicePath(slug)}>Learn More <ArrowRight size={14}/></Link></article>)}</div></div></section>

    <section id="about" className="home-why"><div className="section-shell"><Eyebrow>A clear path forward</Eyebrow><div className="home-why__layout"><div className="home-why__intro"><h2 className="home-section__title">When tax matters become complicated, you deserve a thoughtful response.</h2><p className="home-why__text">We take the time to understand the issue, explain your options, and outline a practical next step. Our services are available throughout the year—not only at tax time.</p><Link to="/workflow" className="home-why__link">See How It Works <ArrowRight size={17}/></Link></div><div><div className="home-why__label">Our approach</div><div className="home-benefits">{benefits.map(({icon:Icon,title,text})=><div key={title} className="home-benefit"><Icon size={28}/><div><h3>{title}</h3>{text&&<p>{text}</p>}</div></div>)}</div></div></div></div></section>

    <section id="resources" className="home-process"><div className="section-shell home-process__layout"><div><Eyebrow>Your experience with Tax Ridge</Eyebrow><h2 className="home-section__title">Six steps. Clear expectations.</h2><p className="home-section__copy">We’ll explain what happens at each stage so you know what to expect and what is needed from you.</p><div className="home-steps">{[['1','Initial inquiry','Contact us with a brief description of your tax needs. Please do not send sensitive personal or tax documents through the public contact form.'],['2','Scope & fees','We clarify the services required, identify any limitations, and confirm the applicable fee before work begins.'],['3','Approval & filing','You review and approve the completed return or filing before we submit it where electronic filing is available and permitted.']].map(([n,t,x])=><div key={n} className="home-step"><span>{n}</span><div><h3>{t}</h3><p>{x}</p></div></div>)}</div><Link to="/workflow" className="home-process__link">See all six steps <ArrowRight size={15}/></Link></div><div className="home-security"><div className="home-security__card"><ShieldCheck size={42}/><h3>Your information deserves care.</h3><p>We use secure communication and document-sharing procedures for client work. The exact method and instructions will be provided directly during onboarding.</p><Link to="/contact">Start with an inquiry <ArrowRight size={17}/></Link></div></div></div></section>

    <section id="partner" className="home-faq"><div className="section-shell home-faq__inner"><Eyebrow>A dependable tax partner</Eyebrow><h2 className="home-section__title">Experience that looks beyond the return.</h2><p>With more than 10 years of experience in tax and accounting, our team understands that every client’s circumstances are different. We focus on the details, explain what matters, and help you make informed decisions.</p><Link to="/about" className="home-section__link">Get to know Tax Ridge <ArrowRight size={17}/></Link></div></section>
    <section id="contact" className="home-cta"><div className="section-shell home-cta__inner"><div><div className="home-cta__kicker">Start a conversation</div><h2>Let’s understand what you need.</h2><p>Tell us a little about your tax matter. We’ll review your inquiry and respond within two business days.</p></div><Link to="/contact" className="home-cta__button">Contact Tax Ridge <ArrowRight size={18}/></Link></div></section>
      <section id="faq" className="home-faq home-faq--soft"><div className="section-shell home-faq__inner"><Eyebrow>FAQ</Eyebrow><h2 className="home-section__title">Questions? We’re here to help.</h2><p>Find quick answers to common questions about our services and how the client experience works.</p><Link to="/faq" className="home-section__link">Read the FAQ <ArrowRight size={17}/></Link></div></section>
  </main><Footer/></div>
}
