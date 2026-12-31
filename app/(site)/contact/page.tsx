import {
  IconArrowRight,
  IconArrowUp,
  IconChecklist,
  IconCircleCheck,
  IconHeartHandshake,
  IconSquarePlus,
} from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ContactForm, TopicLink } from "@/components/features/contact/ContactForm";
import { FaqList } from "@/components/features/marketing/FaqList";
import {
  SubmitToolButton,
  SubmitToolLink,
} from "@/components/features/tools/SubmitToolCard";
import { LEGAL_CONTACT_EMAIL } from "@/lib/legal";
import { TOOL_CATEGORIES } from "@/lib/tool-categories";
import type { FeedbackKind } from "@/lib/validation/feedback";
import { LISTING_CRITERIA } from "@/lib/validation/tool-suggestion";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Ask a question, report a mistake or suggest a tool. Your message goes to an inbox a person reads.",
  alternates: { canonical: "/contact" },
};

const SECTION = "mx-auto w-full max-w-7xl px-4 sm:px-6";
const EYEBROW = "font-mono text-[0.6875rem] leading-4 uppercase";
const CARD_TITLE =
  "font-heading text-lg leading-snug font-semibold tracking-tight md:text-[1.375rem]";
const CARD_LINK =
  "inline-flex cursor-pointer items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline";

const PROMISES = [
  "No account needed",
  "Leave your email off if you don't need a reply",
  "Messages are emailed to us, not stored on the site",
];

const CARDS: {
  eyebrow: string;
  Icon: typeof IconChecklist;
  title: string;
  body: string;
  action: string;
  topic: FeedbackKind;
  className: string;
}[] = [
  {
    eyebrow: "Corrections",
    Icon: IconChecklist,
    title: "Something out of date?",
    body: "Prices change, links break and free tiers disappear. Tell us which page it is and what changed, and we'll check it.",
    action: "Report a mistake",
    topic: "correction",
    className: "",
  },
  {
    eyebrow: "Work with us",
    Icon: IconHeartHandshake,
    title: "Partnerships.",
    body: "Rankings and reviews are not for sale. If you have an idea that would help people build with AI, we'd like to hear it.",
    action: "Tell us your idea",
    topic: "partnership",
    // Left out on phones, as in the design. The form has a topic for it.
    className: "max-md:hidden",
  },
];

const FAQ_LINK =
  "text-primary cursor-pointer font-semibold underline-offset-4 hover:underline";

/** Every answer matches what /terms, /privacy and /docs already say. */
const FAQS = [
  {
    q: "How do I get my tool listed?",
    a: (
      <>
        Use <SubmitToolLink className={FAQ_LINK}>Submit a tool</SubmitToolLink>{" "}
        on this page. Send us the link, what it does and how it is priced. We
        read every suggestion and add the ones that are useful to people
        building with AI. {LISTING_CRITERIA} Being listed is free.
      </>
    ),
  },
  {
    q: "Can I pay for a better spot or a review?",
    a: "No. Where a tool appears and what we say about it are not for sale. Some links may be affiliate links, and those are always labelled. The ads on the site are served by Google and have no effect on the directory.",
  },
  {
    q: "Can I share a guide or a skill?",
    a: (
      <>
        Yes. You can&apos;t publish on the site yourself yet, so pick{" "}
        <TopicLink topic="other" className={FAQ_LINK}>
          Something else
        </TopicLink>{" "}
        in the form and tell us what your guide covers. For an open-source
        skill, use{" "}
        <SubmitToolLink className={FAQ_LINK}>Submit a tool</SubmitToolLink> and
        send the GitHub link.
      </>
    ),
  },
  {
    q: "How do I delete my account or get a copy of my data?",
    a: `Email ${LEGAL_CONTACT_EMAIL} from the address on your account, so we know the request is yours. Deleting it removes your profile, bookmarks, history and walkthrough progress.`,
  },
];

/** Static: the form and the dialog are client components with server actions. */
export default function ContactPage() {
  return (
    <main className="flex flex-col gap-10 pt-6 md:gap-12 md:pt-8">
      <section className={`${SECTION} grid items-start gap-6 lg:grid-cols-12 lg:gap-8`}>
        <div className="flex flex-col gap-5 lg:col-span-5 lg:pt-3">
          <p className="bg-secondary border-border inline-flex items-center gap-2 self-start rounded-chip border py-1 pr-3 pl-1 text-xs font-medium">
            <span
              className={`${EYEBROW} bg-highlight text-highlight-foreground rounded-chip px-2 py-0.5 font-semibold`}
            >
              Contact
            </span>
            Read by a person
          </p>

          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-[1.875rem] leading-[1.15] font-bold tracking-tight text-balance md:text-[2.5rem]">
              Ask a question. Report a mistake.{" "}
              <span className="text-primary">Suggest a tool.</span>
            </h1>
            <p className="text-muted-foreground max-w-prose text-sm leading-relaxed text-pretty md:text-base">
              Tell us what you need and we&apos;ll take it from there. If it is
              about a page on this site, add the link so we can find it
              quickly.
            </p>
          </div>

          <ul className="border-border text-muted-foreground flex flex-col gap-2 border-t pt-3 text-xs font-medium max-md:hidden">
            {PROMISES.map((promise) => (
              <li key={promise} className="flex items-center gap-2">
                <IconCircleCheck
                  aria-hidden
                  className="text-success size-4.5 shrink-0"
                />
                {promise}
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <ContactForm />
        </div>
      </section>

      <section
        aria-label="Other ways to reach us"
        className={`${SECTION} grid gap-gutter-sm md:grid-cols-3 md:gap-gutter`}
      >
        <article className="bg-primary text-primary-foreground flex flex-col justify-between gap-4 rounded-2xl p-card-sm md:gap-6 md:p-card">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="bg-highlight text-highlight-foreground flex size-10 items-center justify-center rounded-full">
                <IconSquarePlus aria-hidden className="size-5" />
              </span>
              {/* Lime is too faint on the dark theme's paler primary. */}
              <p className={`${EYEBROW} text-highlight dark:text-primary-foreground`}>
                Submissions
              </p>
            </div>
            <h2 className={CARD_TITLE}>Know a tool we&apos;re missing?</h2>
            <p className="text-sm leading-relaxed text-pretty">
              Send an AI tool or an open-source skill with the short form. It
              asks for the details we need to review it.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <SubmitToolButton
              categories={TOOL_CATEGORIES.map((category) => category.label)}
              className={`${CARD_LINK} text-highlight dark:text-primary-foreground`}
            >
              Submit a tool
              <IconArrowRight aria-hidden className="size-4" />
            </SubmitToolButton>
            <Link href="/tools" className={CARD_LINK}>
              See what&apos;s listed
            </Link>
          </div>
        </article>

        {CARDS.map(({ eyebrow, Icon, title, body, action, topic, className }) => (
          <article
            key={eyebrow}
            className={`bg-card border-border flex flex-col justify-between gap-4 rounded-2xl border p-card-sm md:gap-6 md:p-card ${className}`}
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="bg-primary/10 text-primary-ink flex size-10 items-center justify-center rounded-full">
                  <Icon aria-hidden className="size-5" />
                </span>
                <p className={`${EYEBROW} text-primary`}>{eyebrow}</p>
              </div>
              <h2 className={CARD_TITLE}>{title}</h2>
              <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
                {body}
              </p>
            </div>
            <TopicLink
              topic={topic}
              className={`${CARD_LINK} text-primary self-start`}
            >
              {action}
              <IconArrowUp aria-hidden className="size-4" />
            </TopicLink>
          </article>
        ))}
      </section>

      <section
        className={`${SECTION} grid items-start gap-4 lg:grid-cols-12 lg:gap-8`}
      >
        <div className="flex flex-col gap-2 lg:col-span-5">
          <p className={`${EYEBROW} text-primary`}>Before you write</p>
          <h2 className="font-heading text-[1.5rem] leading-tight font-bold tracking-tight text-balance md:text-[2rem]">
            Quick answers.
          </h2>
          <p className="text-muted-foreground max-w-prose text-sm leading-relaxed">
            A few things worth knowing first. For help using the site, see{" "}
            <Link
              href="/docs"
              className="text-primary font-semibold underline-offset-4 hover:underline"
            >
              Docs
            </Link>
            .
          </p>
        </div>
        <div className="lg:col-span-7">
          <FaqList items={FAQS} />
        </div>
      </section>
    </main>
  );
}
