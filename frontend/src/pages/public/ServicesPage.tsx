import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import PageHero from '../../components/PageHero'
import Footer from '../../components/Footer'
import Navbar from '../../components/Navbar'
import Seo from '../../components/Seo'
import { servicePath, services } from '../../data/services'
import { brand } from '../../theme/tax-ridge/brand'

import '../../theme/tax-ridge/pages/public/ServicesPage.css'

export default function ServicesPage() {
  return (
    <>
      <Seo
        title={`Services | ${brand.name}`}
        description="Individual and business tax, accounting, bookkeeping and tax filing and compliance services, built around your needs."
        path="/services"
        siteName={brand.name}
        image={brand.ogImage}
      />

      <Navbar />

      <main>
        <PageHero
          eyebrow="OUR SERVICES"
          title="Accounting and tax services built around your needs."
          text="From personal tax matters to business accounting and bookkeeping, we provide practical services designed to keep your financial responsibilities organized."
        />

        <section className="services-page">
          <div className="section-shell services-page__grid">
            {services.map((service) => {
              const Icon = service.icon

              return (
                <article
                  key={service.slug}
                  className="glass-card services-page__card"
                >
                  <div className="services-page__icon">
                    <Icon size={27} />
                  </div>

                  <h2>{service.cardTitle}</h2>

                  <p>{service.cardText}</p>

                  <Link to={servicePath(service.slug)}>
                    Explore service
                    <ArrowRight size={16} />
                  </Link>
                </article>
              )
            })}
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}