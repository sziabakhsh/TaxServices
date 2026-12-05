import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import PageHero from '../../components/PageHero'
import Seo from '../../components/Seo'
import { getService, servicePath, services } from '../../data/services'
import { brand } from '../../theme/tax-ridge/brand'
import '../../theme/tax-ridge/pages/public/ServiceDetailPage.css'

export default function ServiceDetailPage({ slug }: { slug: string }) {
  const service = getService(slug)

  if (!service) {
    return (
      <>
        <Seo
          title={`Service not found | ${brand.name}`}
          description="The service you are looking for could not be found."
          path={`/services/${slug}`}
          noindex
        />
        <Navbar />
        <main>
          <PageHero
            eyebrow="OUR SERVICES"
            title="Service not found"
            text="We could not find the service you were looking for. You can browse everything we offer from the services page."
          />
          <section className="service-detail">
            <div className="section-shell">
              <Link to="/services" className="brand-button">
                View all services <ArrowRight size={17} />
              </Link>
            </div>
          </section>
        </main>
        <Footer />
      </>
    )
  }

  const path = servicePath(service.slug)
  const pageTitle = `${service.metaTitle} | ${brand.name}`

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: service.title,
      description: service.metaDescription,
      serviceType: service.title,
      provider: { '@type': 'ProfessionalService', name: brand.name },
      url: `${window.location.origin}${path}`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${window.location.origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Services', item: `${window.location.origin}/services` },
        { '@type': 'ListItem', position: 3, name: service.title, item: `${window.location.origin}${path}` },
      ],
    },
  ]

  const relatedServices = services.filter((item) => item.slug !== service.slug)

  return (
    <>
      <Seo
        title={pageTitle}
        description={service.metaDescription}
        path={path}
        siteName={brand.name}
        image={brand.ogImage}
        jsonLd={jsonLd}
      />

      <Navbar />

      <main>
        <PageHero eyebrow={service.eyebrow} title={service.title} text={service.intro} />

        <section className="service-detail">
          <div className="section-shell service-detail__layout">
            <div>
              <div className="section-eyebrow">{service.kicker}</div>
              <h2 className="section-title">{service.heading}</h2>
              <p className="section-copy">{service.lead}</p>

              <div className="service-detail__points">
                {service.items.map((item) => (
                  <div key={item.title} className="service-detail__point">
                    <CheckCircle2 size={20} />
                    <div className="service-detail__point-body">
                      <span>{item.title}</span>
                      {item.text && <p>{item.text}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <aside className="service-detail__cta-wrap">
              <div className="service-detail__cta">
                <h3>{service.cta.title}</h3>
                {service.cta.price && (
                  <div className="service-detail__price">
                    {service.cta.price}
                    {service.cta.priceLabel && <small>{service.cta.priceLabel}</small>}
                  </div>
                )}
                <p>{service.cta.text}</p>
                <Link to="/contact" className="brand-button service-detail__button">
                  {service.cta.button} <ArrowRight size={17} />
                </Link>
              </div>
            </aside>
          </div>
        </section>

        {service.band && (
          <section className="service-detail__band">
            <div className="section-shell service-detail__band-inner">
              <div>
                <h2>{service.band.title}</h2>
                <p>{service.band.text}</p>
              </div>
              <Link to="/contact" className="brand-button service-detail__band-button">
                {service.band.button} <ArrowRight size={17} />
              </Link>
            </div>
          </section>
        )}

        <nav className="service-detail__related" aria-label="Other services">
          <div className="section-shell">
            <div className="section-eyebrow">Other services</div>
            <ul>
              {relatedServices.map((item) => (
                <li key={item.slug}>
                  <Link to={servicePath(item.slug)}>{item.cardTitle}</Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </main>

      <Footer />
    </>
  )
}
