-- Three tool pages, re-checked on the makers' own pages on 30 December 2026.
-- UI/UX Pro Max: new sign-ups for the paid version are paused, so only the free one is on offer.
-- DigUp AI: its terms now name the company and describe paid plans and credits.
-- Firebase Hosting: Data Connect is now called SQL Connect, and the plan limits are spelled out.
-- Data only, so it is safe to apply before the next release. On a fresh database DigUp AI
-- comes from an earlier migration, and the other two from seed.sql, which holds the same text.

update tools set
  description = 'A skill that gives an agent databases of UI styles, colour palettes, font pairings and UX guidelines to choose from while building an interface. The version you can install today is free and open source. A paid version with brand assets exists, but new sign-ups are paused while the makers rebuild it.',
  pricing_tier = 'Open source',
  updated_at = now()
where slug = 'ui-ux-pro-max';

update tools set
  description = 'DigUp AI puts several kinds of AI generation behind one workspace: an image studio, a video studio, a voiceover studio, a slide-deck maker and a website builder, with one library for what you make. The pitch is one login in place of a subscription for each. You can try a few prompts without an account and sign up free to keep your work. Making things uses credits, and paid plans renew until you cancel, but there is no public pricing page. The company is DIGUPAI LLC, and its site says little about who runs it, so try it on something small before you depend on it.',
  key_facts = '[
    {"label": "Made by", "value": "DIGUPAI LLC"},
    {"label": "Costs", "value": "Free to sign up; paid plans and credits, with no public price list"},
    {"label": "Makes", "value": "Images, video, voiceovers, slide decks and websites"},
    {"label": "Try it", "value": "A few prompts without an account"},
    {"label": "Worth knowing", "value": "Check the prices inside your account before you start a project"}
  ]'::jsonb,
  updated_at = now()
where slug = 'digup-ai';

update tools set
  key_facts = '[
    {"label": "Free plan", "value": "Spark plan, with 10 GB of storage; the site pauses if you go over the traffic limit"},
    {"label": "Paid plans from", "value": "Pay as you go (Blaze), which App Hosting needs; budget alerts do not cap the bill"},
    {"label": "Hosts", "value": "Static sites, plus server-rendered apps on App Hosting"},
    {"label": "Frameworks", "value": "Next.js, Angular, React and any static build"},
    {"label": "Databases", "value": "Firestore, Realtime Database, and Postgres through SQL Connect"},
    {"label": "Custom domains", "value": "Yes"},
    {"label": "Email hosting", "value": "No"},
    {"label": "Deploy from", "value": "GitHub or the Firebase CLI"}
  ]'::jsonb,
  updated_at = now()
where slug = 'firebase-hosting';
