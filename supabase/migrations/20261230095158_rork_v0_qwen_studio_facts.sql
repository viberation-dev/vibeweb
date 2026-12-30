-- Rork, v0 and Qwen Studio facts, re-checked on the makers' own pages on
-- 30 December 2026.
-- Rork: the free plan is design only, new apps use Swift and Kotlin instead of Expo, new prices.
-- v0: the $5 of free credit is given once, not every month.
-- Qwen Studio: data is stored in Singapore, not China, and there are paid plans. The
-- claim that it reads your screen is gone, because Qwen's pages do not say so.
-- Data only, so it is safe to apply before the next release. On a fresh database
-- these rows come from seed.sql, which holds the same text.

update tools set
  description = 'Describe a phone app and Rork builds it: Swift for iPhone and Kotlin for Android, with a web version if you want one. You watch it run in a simulator in your browser, so you don''t need a Mac, and Rork can prepare and submit the store listing for you. New projects no longer use Expo, so older tutorials may not match. The free plan only lets you design; building, previewing and publishing need a paid plan.',
  key_facts = '[
    {"label": "Free plan", "value": "Design only; no building, preview or publishing"},
    {"label": "Paid plans from", "value": "$20 a month (Starter, 100 credits); Pro is $50 and Ultra starts at $200"},
    {"label": "Builds", "value": "Native iPhone and Android apps, plus web apps"},
    {"label": "Code it writes", "value": "Swift for iPhone, Kotlin for Android and React for the web"},
    {"label": "Own your code", "value": "Yes, through GitHub on paid plans"},
    {"label": "Publishing", "value": "Sends your app to the App Store and Google Play; you need your own developer accounts"},
    {"label": "Worth knowing", "value": "Unused plan credits do not carry over"}
  ]'::jsonb,
  updated_at = now()
where slug = 'rork';

update tools set
  description = 'Describe a page or app and v0 builds it in Next.js with shadcn/ui, then deploys it to Vercel. The natural choice if your project already lives on that stack. The free plan allows seven messages a day, and the $5 of credit new users get is given once, not every month.',
  key_facts = '[
    {"label": "Free plan", "value": "7 messages a day, plus $5 of credit once for new users"},
    {"label": "Paid plans from", "value": "$30 per user a month (Plus); Business is $100"},
    {"label": "Builds", "value": "Web apps and pages"},
    {"label": "Code it writes", "value": "Next.js, React, Tailwind and shadcn/ui"},
    {"label": "Own your code", "value": "Yes, GitHub sync or download"},
    {"label": "Backend", "value": "Connect Supabase, Neon and others through Vercel"},
    {"label": "Hosting", "value": "One-click deploy to Vercel"},
    {"label": "Custom domains", "value": "Yes, through Vercel"}
  ]'::jsonb,
  updated_at = now()
where slug = 'v0';

update tools set
  tagline = 'Alibaba''s desktop assistant, with an agent for your files.',
  description = 'The Qwen desktop app for Mac and Windows, which its download page now simply calls Qwen. Its agent can organise files on your computer, summarise your email and list what needs a follow-up. You can start for free, and there are paid plans with their own usage limits. Qwen''s privacy policy says your data is stored in Singapore, and its terms allow your content to be used for training unless you email to opt out.',
  pricing_tier = 'Freemium',
  key_facts = '[
    {"label": "Runs on", "value": "macOS and Windows"},
    {"label": "Cost", "value": "Free to start; paid plans are priced in the app"},
    {"label": "Your files", "value": "Yes, its agent can organise files on your computer"},
    {"label": "Models", "value": "Qwen"},
    {"label": "Where your data goes", "value": "Singapore; check your employer''s rules before pasting work code in"},
    {"label": "Training on your content", "value": "Yes, unless you email Qwen to opt out"},
    {"label": "Good for", "value": "A second assistant that can sort files and email"}
  ]'::jsonb,
  updated_at = now()
where slug = 'qwen-studio';

-- Rork no longer writes React Native, so it should not appear under that filter.
delete from tool_tags
where tool_id = (select id from tools where slug = 'rork')
  and tag_id = (select id from tags where slug = 'react-native');
