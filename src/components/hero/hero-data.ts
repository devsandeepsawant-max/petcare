export interface HeroSlideData {
  id: string;
  tag: string;
  headlineStart: string;
  headlineAccent: string;
  headlineEnd?: string;
  description: string;
  secondaryCta: {
    label: string;
    href: string;
  };
  primaryCta: {
    label: string;
    href: string;
  };
  imageUrl: string;
  imageAlt: string;
  objectPosition: string;
}

export const HERO_SLIDES: HeroSlideData[] = [
  {
    id: "happy-dog",
    tag: "All-in-One Pet Parenting",
    headlineStart: "Because Every Pet Deserves a ",
    headlineAccent: "Happier Life.",
    description:
      "Everything your furry family member needs, from health records to everyday care, all in one place.",
    secondaryCta: {
      label: "Explore Pet Care",
      href: "#features",
    },
    primaryCta: {
      label: "Get Started",
      href: "/register",
    },
    imageUrl:
      "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=85&w=1800",
    imageAlt:
      "Joyful Golden Retriever running happily through a lush green garden",
    objectPosition: "object-center",
  },
  {
    id: "cat-care",
    tag: "Feline & Canine Wellness",
    headlineStart: "Little Paws. Big Love. ",
    headlineAccent: "Better Care.",
    description:
      "Keep track of your pet's health, vaccinations and important care reminders effortlessly.",
    secondaryCta: {
      label: "Manage Pet Health",
      href: "/account/health",
    },
    primaryCta: {
      label: "Get Started",
      href: "/register",
    },
    imageUrl:
      "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=85&w=1800",
    imageAlt:
      "Adorable fluffy cat relaxing comfortably in a warmly lit home",
    objectPosition: "object-center",
  },
  {
    id: "pet-wellness",
    tag: "Smart Care & Reminders",
    headlineStart: "More Playtime. ",
    headlineAccent: "Less Worry.",
    description:
      "Stay ahead of vaccinations, medications, appointments and everyday pet-care needs.",
    secondaryCta: {
      label: "Explore Health Features",
      href: "/account/timeline",
    },
    primaryCta: {
      label: "Get Started",
      href: "/register",
    },
    imageUrl:
      "https://images.unsplash.com/photo-1530281700549-e82e7bf110d6?auto=format&fit=crop&q=85&w=1800",
    imageAlt:
      "Joyful dog playing outdoors with its owner showing affection and energy",
    objectPosition: "object-center",
  },
  {
    id: "pet-grooming",
    tag: "Trusted Care Marketplace",
    headlineStart: "Happy Pets. Healthy Habits. ",
    headlineAccent: "Happier Homes.",
    description:
      "Discover trusted pet-care services and manage your pet's complete care journey.",
    secondaryCta: {
      label: "Discover Services",
      href: "/marketplace",
    },
    primaryCta: {
      label: "Get Started",
      href: "/register",
    },
    imageUrl:
      "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&q=85&w=1800",
    imageAlt:
      "Freshly groomed happy dog sitting comfortably in a premium pet grooming studio",
    objectPosition: "object-center",
  },
];

