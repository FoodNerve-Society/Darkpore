import { TenantConfig } from '../types';
import { foodChallenges } from './challenges';

export const foodTenantConfig: TenantConfig = {
  name: 'FoodNerve',
  domain: 'foodnerve.com',
  socialLinks: {
    x: 'https://twitter.com/FoodNerve',
    linkedin: '', // Empty to test disabled state
    instagram: '',
  },
  people: [
    {
      slug: 'adefolami-agunbiade',
      name: 'Dr. Adefolami Agunbiade',
      role: 'Founder & Visionary',
      bio: 'Dr. Adefolami is the visionary behind the Food Innovation Nervecenter at Darkpore Media Africa Ltd. Recognizing that the future of Africa relies on robust infrastructure, he leads initiatives aimed at cultivating thriving communities that nourish themselves with safe, healthy meals from regenerative sources by 2050.',
      // To update this image: Replace the Unsplash link with a real URL or a file path like '/images/adefolami.jpg' (after putting the image in the 'public/images/' folder)
      imageUrl: 'https://images.unsplash.com/photo-1556157382-97eda2d62296?q=80&w=600&auto=format&fit=crop',
      coverUrl: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=1600&auto=format&fit=crop',
      linkedin: 'https://linkedin.com/in/adefolami-agunbiade-12081a1a5',
      highlights: [
        { label: 'Global Ranking', value: 'Top 10 Finalist' },
        { label: 'Award', value: 'Food System Vision' },
        { label: 'Network', value: 'MIT Solve Leader' }
      ],
      timeline: [
        { year: '2020', title: 'Rockefeller Foundation Top 10', description: 'Selected from over 1,300 applicants globally as a top 10 finalist for the $200,000 Food System Vision Prize.' },
        { year: '2021', title: 'MIT Solve Leader', description: 'Led the Sustainable Food Systems team proposing structural improvements to regenerative agriculture.' },
        { year: 'Present', title: 'Project Lead, Darkpore', description: 'Spearheading robust infrastructure deployments and the core vision of the Nervecenter framework.' }
      ]
    },
    {
      slug: 'raphael-inyang',
      name: 'Raphael Inyang',
      role: 'Acting CTO & Engineer',
      bio: 'Raphael is a product-focused engineer with a passion for scalable systems. Currently serving as acting CTO here while also holding the founding CTO role at InnHubs, he bridges macro strategy and hands-on Next.js/AI execution. A teacher at heart, he spent 10 years shaping minds before turning his focus to system architecture.',
      // To update this image: Replace the Unsplash link with a real URL or a file path like '/images/raphael.jpg' (after putting the image in the 'public/images/' folder)
      imageUrl: 'https://images.unsplash.com/photo-1543269664-7eef42226a21?q=80&w=600&auto=format&fit=crop',
      coverUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1600&auto=format&fit=crop',
      linkedin: 'https://linkedin.com/in/raphael-inyang-367708187',
      twitter: 'https://instagram.com/inyangraphael',
      highlights: [
        { label: 'Students Mentored', value: '1,000+' },
        { label: 'Core Scope', value: 'Full-Stack / AI' },
        { label: 'Fellowship', value: 'Millennium 2024' }
      ],
      timeline: [
        { year: '2014 - 2024', title: 'Educator & Mentor', description: 'Dedicated over a decade to teaching, directly impacting the lives of over 1,000 students in Nigeria.' },
        { year: '2023', title: 'Founding Engineer, InnHubs', description: 'Bootstrapped InnHubs from concept to MVP, shipping robust full-stack platforms across EdTech.' },
        { year: '2024', title: 'Millennium Fellow', description: 'Awarded the Millennium Fellowship at Unilag for contributions to education and infrastructure.' },
        { year: 'Present', title: 'Acting CTO', description: 'Architecting the Nervecenter\'s digital footprint and multi-tenant scaling frameworks.' }
      ]
    }
  ],
  palette: {
    light: {
      primary: { main: '#2e7d32' },
      secondary: { main: '#cddc39' },
      background: { default: '#f1f8e9', paper: '#ffffff' },
      text: { primary: '#1b5e20', secondary: '#33691e' },
      custom: {
        watch: { main: '#4caf50', contrastText: '#ffffff', gradientStart: '#81c784', gradientEnd: '#388e3c' },
        meet: { main: '#8bc34a', contrastText: '#000000', gradientStart: '#aed581', gradientEnd: '#689f38' },
        manage: { main: '#cddc39', contrastText: '#000000', gradientStart: '#dce775', gradientEnd: '#afb42b' },
        default: { main: '#2e7d32', contrastText: '#ffffff', gradientStart: '#4caf50', gradientEnd: '#1b5e20' }
      }
    },
    dark: {
      primary: { main: '#81c784' },
      secondary: { main: '#dce775' },
      background: { default: '#1b5e20', paper: '#2e7d32' },
      text: { primary: '#e8f5e9', secondary: '#c8e6c9' },
      custom: {
        watch: { main: '#66bb6a', contrastText: '#000000', gradientStart: '#a5d6a7', gradientEnd: '#43a047' },
        meet: { main: '#9ccc65', contrastText: '#000000', gradientStart: '#c5e1a5', gradientEnd: '#7cb342' },
        manage: { main: '#d4e157', contrastText: '#000000', gradientStart: '#e6ee9c', gradientEnd: '#c0ca33' },
        default: { main: '#81c784', contrastText: '#000000', gradientStart: '#a5d6a7', gradientEnd: '#4caf50' }
      }
    }
  },
  com: {
    homepage: {
      heroHeadline: "Explore the Ecosystem.",
      heroSubheadline: "Explore the latest breakthroughs and infrastructure projects across the agricultural value chain.",
      challengesTitle: "Africa's Structural Bottlenecks",
      challenges: foodChallenges,
      showcaseProjects: [
        {
          title: "Project Oasis: 10,000 Hectare Mapping",
          desc: "Deploying hyperspectral drone analysis across Northern Nigeria to identify viable soil for wheat production.",
          imageUrl: "/images/showcase/oasis.webp",
          link: "/land/innovations"
        },
        {
          title: "The Solar Cold-Chain Initiative",
          desc: "Funding the deployment of 50 decentralized solar cold rooms across major perishable goods markets in Lagos.",
          imageUrl: "/images/showcase/solar-cold.webp",
          link: "/loss/innovations"
        }
      ]
    }
  },
  org: {
    homepage: {
      title: 'FoodNerve Society',
      heroHeadline: 'A Fellowship That Does the Work',
      heroSubheadline: 'FoodNerve Society is a fellowship of researchers, writers, builders, and operators. We write books, answer the Daily Spark, test ideas in the 25-Question Crucible, and publish primary-source field briefs.',
      ctaText: 'Join the Fellowship',
      aboutLinkText: 'Read how the fellowship works',
      featuredSlideshow: [
        {
          image: 'https://images.unsplash.com/photo-1556157382-97eda2d62296?q=80&w=800&auto=format&fit=crop',
          tag: 'The Daily Spark',
          title: 'One Question a Day',
          description: 'Members answer a fresh question each day. Strong answers grow into teams that can write a book or start a project.'
        },
        {
          image: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=800&auto=format&fit=crop',
          tag: 'Books & Projects',
          title: 'The 25-Question Crucible',
          description: 'Every team answers the same 25 plain questions. Members vote on each one. Strong pitches become real books and projects.'
        }
      ],
    },
    about: {
      title: 'About the Fellowship',
      subtitle: 'We are researchers, writers, builders, and operators from the Global South. We check our facts, share our work, and build things that last.',
      features: [
        {
          title: 'Books & Projects',
          desc: 'Teams write books and start projects together. You can back them with time, data, intros, and tools.'
        },
        {
          title: 'Daily Spark & Crucible',
          desc: 'Answer one question each day. Good answers become teams. Teams work through 25 questions and members vote on each.'
        },
        {
          title: 'Field Briefs & Classes',
          desc: 'Read primary-source briefs from people on the ground. Learn from members who do the work.'
        }
      ],
      ctaText: 'Join the Fellowship'
    }
  }
};
