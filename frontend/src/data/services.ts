import {
  Building2,
  Calculator,
  FileCheck2,
  FileText,
  UserRound,
  type LucideIcon,
} from 'lucide-react'

/**
 * Single source of truth for the public service pages.
 * Used by: ServicesPage (cards), HomePage (cards), ServiceDetailPage (page + SEO).
 * Adding a service = adding one object here (the route /services/:slug already exists).
 * Plain data on purpose, so it can later be exported to JSON for the .NET host
 * (per-route meta tags and sitemap).
 */

export type ServiceItem = {
  title: string
  /** Optional description under the item title. */
  text?: string
}

export type Service = {
  slug: string
  icon: LucideIcon

  /** Card on /services. */
  cardTitle: string
  cardText: string
  /** Shorter card text used on the home page. */
  homeText: string

  /** Detail page hero. */
  eyebrow: string
  title: string
  intro: string

  /** Detail page body. */
  kicker: string
  heading: string
  lead: string
  items: ServiceItem[]

  /** Side box. `price` is optional; without it the box is a plain call to action. */
  cta: {
    title: string
    text: string
    button: string
    price?: string
    priceLabel?: string
  }

  /** Optional navy band under the body. */
  band?: {
    title: string
    text: string
    button: string
  }

  /** SEO. The site name is appended to metaTitle in code. */
  metaTitle: string
  metaDescription: string
}

const defaultBody = {
  kicker: 'What we can help with',
  heading: 'A straightforward service experience.',
  lead: 'We focus on keeping the process clear and organized. The exact scope of work can be discussed based on your circumstances and the service you need.',
}

const defaultCta = {
  title: 'Ready to get started?',
  text: 'Tell us what you need and we can discuss the right next step for you.',
  button: 'Contact us',
}

export const services: Service[] = [
  {
    slug: 'individual-tax',
    icon: UserRound,
    cardTitle: 'Individual Tax Services',
    cardText:
      'Personal tax support focused on accuracy, organization, and a smoother filing experience.',
    homeText: 'Maximize your refund and minimize your tax burden.',
    eyebrow: 'Individuals & families',
    title: 'Individual Tax Services',
    intro:
      'Accurate tax preparation, practical guidance, and support for personal tax matters—whether straightforward or more involved.',
    kicker: 'Personal tax, with care and clarity',
    heading: 'Understand your tax position. Make informed decisions.',
    lead: 'Personal tax situations can change from year to year. We take the time to understand your circumstances, identify relevant considerations, and prepare your return with care.',
    items: [
      {
        title: 'Employment income',
        text: 'Annual personal tax returns, deductions, credits, and common employment-related tax matters.',
      },
      {
        title: 'Families & life changes',
        text: 'Tax considerations involving dependants, family changes, tuition, and eligible credits.',
      },
      {
        title: 'Self-employed',
        text: 'Business income and expense reporting, tax obligations, and practical filing guidance.',
      },
      {
        title: 'Rental properties',
        text: 'Rental income and expense reporting and related personal tax considerations.',
      },
      {
        title: 'Investments & foreign assets',
        text: 'Investment income, foreign reporting considerations, and relevant disclosure requirements.',
      },
      {
        title: 'Prior-year matters',
        text: 'Amendments, corrections, and assistance understanding previous tax filings.',
      },
    ],
    cta: {
      title: 'Personal tax fees',
      price: '$300+',
      priceLabel: 'Starting fee',
      text: 'Fees depend on the nature and complexity of your tax situation. We confirm the scope and applicable fee before work begins.',
      button: 'Request a consultation',
    },
    band: {
      title: 'Have a tax question beyond your annual return?',
      text: 'We also assist with selected tax issues and CRA correspondence. Tell us what you’re dealing with and we’ll let you know whether we can help.',
      button: 'Describe your tax matter',
    },
    metaTitle: 'Individual Tax Services',
    metaDescription:
      'Personal tax preparation and practical guidance for employment income, families, self-employed work, rental properties, investments and prior-year matters.',
  },
  {
    slug: 'business-tax',
    icon: Building2,
    cardTitle: 'Business Tax Services',
    cardText:
      'Practical tax support for businesses, owners, and ongoing tax responsibilities.',
    homeText: 'Strategic tax planning for your business growth.',
    eyebrow: 'Small & medium-sized businesses',
    title: 'Business Tax Services',
    intro:
      'Reliable corporate tax compliance and practical planning support to help business owners understand their obligations and make informed decisions.',
    kicker: 'Corporate tax support',
    heading: 'Stay informed. Meet your obligations. Plan ahead.',
    lead: 'Corporate tax involves more than completing an annual return. We help business owners understand filing requirements, consider tax implications, and address issues as they arise.',
    items: [
      {
        title: 'T2 corporate tax returns',
        text: 'Preparation of corporate income tax returns and related schedules based on the records and information provided.',
      },
      {
        title: 'Corporate tax planning',
        text: 'Practical discussions around tax considerations, timing, and business-owner decisions.',
      },
      {
        title: 'GST/HST support',
        text: 'Preparation and filing assistance for applicable GST/HST returns and related questions.',
      },
      {
        title: 'Payroll information returns',
        text: 'Support with applicable T4 and T5 information returns and related filing requirements.',
      },
      {
        title: 'CRA correspondence',
        text: 'Assistance understanding corporate tax notices, review requests, and outstanding compliance matters.',
      },
      {
        title: 'Year-round guidance',
        text: 'Tax-focused support outside the annual filing period when business questions arise.',
      },
    ],
    cta: {
      title: 'Corporate tax fees',
      price: '$1,000+',
      priceLabel: 'Starting fee',
      text: 'Fees vary based on the corporation’s activities, records, and filing complexity. We provide a clear quote after understanding the engagement.',
      button: 'Discuss your corporation',
    },
    metaTitle: 'Business Tax Services',
    metaDescription:
      'Corporate tax returns, tax planning, GST/HST support, payroll information returns and CRA correspondence for small and medium-sized businesses.',
  },
  {
    slug: 'accounting',
    icon: Calculator,
    cardTitle: 'Accounting Services',
    cardText:
      'Keep your financial information organized and make better-informed business decisions.',
    homeText: 'Keep your finances organized and on track.',
    eyebrow: 'Our services',
    title: 'Accounting Services',
    intro:
      'Reliable accounting support that helps you keep financial information organized and easier to understand.',
    ...defaultBody,
    items: [
      { title: 'Financial record organization' },
      { title: 'Accounting support for business operations' },
      { title: 'Clear financial information' },
      { title: 'Practical reporting support' },
    ],
    cta: defaultCta,
    metaTitle: 'Accounting Services',
    metaDescription:
      'Accounting support that keeps your financial records organized and gives you clear, practical financial information for business decisions.',
  },
  {
    slug: 'bookkeeping',
    icon: FileText,
    cardTitle: 'Bookkeeping Services',
    cardText:
      'Accurate, consistent records that help you understand where your business stands.',
    homeText: 'Accurate records for better business decisions.',
    eyebrow: 'Our services',
    title: 'Bookkeeping Services',
    intro:
      'Consistent bookkeeping that gives you dependable records and a clearer picture of your business finances.',
    ...defaultBody,
    items: [
      { title: 'Transaction recording and organization' },
      { title: 'Account reconciliation support' },
      { title: 'Ongoing record maintenance' },
      { title: 'Business-ready financial information' },
    ],
    cta: defaultCta,
    metaTitle: 'Bookkeeping Services',
    metaDescription:
      'Consistent bookkeeping with transaction recording, account reconciliation and ongoing record maintenance for a clear picture of your finances.',
  },
  {
    slug: 'tax-compliance',
    icon: FileCheck2,
    cardTitle: 'Tax Filing & Compliance',
    cardText:
      'Stay organized with professional support for tax filing and compliance needs.',
    homeText: 'Stay compliant with confidence and peace of mind.',
    eyebrow: 'Our services',
    title: 'Tax Filing & Compliance',
    intro:
      'Stay organized and confident with professional support for tax filing and compliance responsibilities.',
    ...defaultBody,
    items: [
      { title: 'Filing preparation support' },
      { title: 'Compliance-focused organization' },
      { title: 'Deadline and document awareness' },
      { title: 'Clear communication throughout the process' },
    ],
    cta: defaultCta,
    metaTitle: 'Tax Filing & Compliance',
    metaDescription:
      'Professional support for tax filing and compliance: filing preparation, organized documents, deadline awareness and clear communication.',
  },
]

export function getService(slug: string | undefined): Service | undefined {
  return services.find((service) => service.slug === slug)
}

export function servicePath(slug: string): string {
  return `/services/${slug}`
}
