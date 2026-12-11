/**
 * English copy. This file defines the Dictionary type; every other locale must
 * match its shape exactly (checked by TypeScript).
 * Placeholders like {name} are filled with `format()` from `@/i18n/format`.
 */
const en = {
  meta: {
    role: "Full-stack Developer",
    description:
      "Full-stack developer crafting fast web apps with Python, MERN, Google Cloud and AI from Gemini, OpenAI and Claude.",
  },
  nav: {
    label: "Primary",
    sections: {
      work: "Work",
      projects: "Projects",
      story: "Process",
      contact: "Contact",
    },
    chat: "Chat",
    hire: "Hire me",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    skip: "Skip to content",
    language: "Language",
  },
  hero: {
    greeting: "Hi, I'm {name}.",
    headline: ["Built with code.", "Polished like glass."],
    primaryCta: "View my work",
    secondaryCta: "Get in touch",
    scroll: "Scroll",
  },
  features: {
    eyebrow: "What I do",
    title: ["Everything you need.", "Nothing you don't."],
    items: [
      {
        eyebrow: "Backend",
        title: "Python APIs",
        body: "FastAPI and Flask services that are typed, tested and ready for production traffic.",
      },
      {
        eyebrow: "Frontend",
        title: "MERN & Next.js",
        body: "Interfaces that feel native: responsive, accessible and animated with intent.",
      },
      {
        eyebrow: "Cloud",
        title: "Google Cloud",
        body: "Cloud Run, Firestore, Pub/Sub and Workspace automation, with AWS on the side.",
      },
      {
        eyebrow: "AI",
        title: "LLM integration",
        body: "Gemini, OpenAI and Claude wired into real workflows: RAG, agents and tools.",
      },
      {
        eyebrow: "Clients",
        title: "Built for Japan",
        body: "Years of shipping for Japanese teams, with the attention to detail that demands.",
      },
      {
        eyebrow: "Mentoring",
        title: "Growing teams",
        body: "Coaching interns from first commit to confident pull request.",
      },
    ],
  },
  projects: {
    eyebrow: "Selected projects",
    title: ["Real problems.", "Shipped solutions."],
    readMore: "Read case study",
    readMoreSr: "about {title}",
    stackLabel: "Tech stack",
    items: {
      "ai-support-copilot": {
        title: "AI Support Copilot",
        summary:
          "A Gemini + Claude assistant inside Google Workspace that drafts replies from a company knowledge base.",
        metricLabel: "first-response time",
        role: "Lead engineer",
      },
      "retail-analytics": {
        title: "Retail Analytics Platform",
        summary:
          "Event pipeline and dashboards on Google Cloud for a chain of stores, from Pub/Sub ingestion to BigQuery.",
        metricLabel: "events per day",
        role: "Backend & data",
      },
      "booking-saas": {
        title: "Booking SaaS",
        summary:
          "Multi-tenant MERN app with Stripe billing, calendar sync and a Next.js marketing site.",
        metricLabel: "uptime last year",
        role: "Full-stack",
      },
    },
  },
  story: {
    eyebrow: "How I work",
    title: ["From idea to launch.", "One fluid process."],
    step: "Step",
    chapters: [
      {
        label: "Design",
        title: "Start with the feeling.",
        body: "Every project begins with how it should feel in the hand: the motion, the type, the silence between elements.",
      },
      {
        label: "Build",
        title: "Engineer every layer.",
        body: "Typed APIs, clean data models and components that hold up when the requirements change on a Friday.",
      },
      {
        label: "Ship",
        title: "Polish, then ship.",
        body: "Performance budgets, accessibility checks and observability, so launch day is the boring part.",
      },
    ],
  },
  contact: {
    title: "Let's build something.",
    lede: "Have a project in mind, or just want to talk shop? Send a message and I'll reply within two business days.",
    fields: {
      name: "Name",
      email: "Email",
      message: "Message",
      messagePlaceholder: "Tell me about your project, timeline and budget.",
    },
    submit: "Send message",
    sending: "Sending…",
    success: "Thanks! Your message is on its way. I'll get back to you soon.",
    orEmail: "Prefer email? Write to {email}",
    errors: {
      name_required: "Please enter your name.",
      email_invalid: "Please enter a valid email address.",
      message_too_short: "Please write at least 20 characters.",
      message_too_long: "Please keep it under 5,000 characters.",
      rate_limited: "Too many messages. Please try again in a few minutes.",
      not_configured: "The contact form isn't set up yet. Please send an email instead.",
      send_failed: "Something went wrong while sending. Please try again or send an email.",
    },
  },
  footer: {
    columns: { work: "Work", stack: "Stack", connect: "Connect" },
    whatIDo: "What I do",
    rights: "Copyright © {year} {name}. All rights reserved.",
    builtWith: "Built with Next.js, Tailwind CSS, Motion & Liquid Glass UI.",
    theme: { label: "Appearance", system: "Auto", light: "Light", dark: "Dark" },
    language: "Language",
  },
  caseStudy: {
    back: "All projects",
    role: "Role",
    year: "Year",
    stack: "Stack",
    result: "Result",
    next: "Next project",
    cta: "Have a similar project?",
    ctaButton: "Let's talk",
  },
  chat: {
    title: "Chat",
    newChat: "New chat",
    history: "Chats",
    emptyHistory: "Your conversations will appear here.",
    search: "Search chats",
    noResults: "No chats match “{query}”.",
    groups: { today: "Today", yesterday: "Yesterday", week: "Previous 7 days", older: "Older" },
    options: "Options for {title}",
    rename: "Rename",
    delete: "Delete",
    deleteTitle: "Delete chat?",
    deleteBody: "\"{title}\" will be removed from this device. This can't be undone.",
    cancel: "Cancel",
    openSidebar: "Open sidebar",
    closeSidebar: "Close sidebar",
    model: "Model",
    backHome: "Back to site",
    greeting: "What can I help you find?",
    subtitle: "Ask about your documents. Answers cite the sources they come from.",
    suggestions: [
      "Summarize the product handbook",
      "What are our API rate limits?",
      "How do I reset a customer's password?",
      "Compare the Q2 and Q3 roadmaps",
    ],
    placeholder: "Ask anything",
    send: "Send message",
    stop: "Stop generating",
    attach: "Attach files",
    removeFile: "Remove {name}",
    fileRejected: "{name} was skipped (only PDF, TXT, MD, DOCX up to 5 MB).",
    disclaimer: "Mock responses until a backend is connected. AI can make mistakes; check the sources.",
    searching: "Searching knowledge base…",
    searched: "Searched {count} sources",
    reasoning: "Reasoning",
    sources: "Sources",
    copy: "Copy",
    copied: "Copied",
    copyCode: "Copy code",
    regenerate: "Regenerate",
    error: "Something went wrong while generating a response.",
    retry: "Try again",
    scrollToBottom: "Scroll to latest message",
    notFound: "This conversation doesn't exist on this device.",
    you: "You",
    assistant: "Assistant",
  },
  notFound: {
    title: "This page slipped through the glass.",
    body: "The page you're looking for doesn't exist or has moved.",
    home: "Back to home",
  },
};

export type Dictionary = typeof en;
export default en;
