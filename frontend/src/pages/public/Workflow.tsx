import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import PageHero from '../../components/PageHero'
import '../../theme/tax-ridge/pages/public/Workflow.css'


export default function Workflow() {

    return (
        <>
            <Navbar />
            <main>
                <PageHero eyebrow="A straightforward process" title="How It Works" text="A clear, secure process from your first inquiry through preparation, review, and filing." />
            
            </main>
            <Footer />
            </>
    )

}