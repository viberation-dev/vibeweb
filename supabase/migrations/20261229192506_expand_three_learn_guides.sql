-- Three Learn pages expanded from short plain-text notes into full guides.
-- Every block kind used here is already in the live code, so it is safe to
-- apply before the next release. Slugs and titles are unchanged.

update content set
  body = 'You need somewhere to build, somewhere safe to keep the code, and somewhere to put it online. Here is how to pick each one without collecting tools, and what to do on the first day.',
  blocks = '[
    {"kind": "heading", "level": 2, "title": "The short answer"},
    {"kind": "text", "body": "If you have never coded, start with an app builder in your browser. If you are happy working with files and folders, start with an AI code editor. If you already live in the terminal, start with a coding CLI.\n\nThen connect it to GitHub, put something online, and leave the rest alone until you have finished one thing."},
    {"kind": "heading", "level": 2, "title": "Pick where you will work"},
    {"kind": "text", "body": "This is the only choice that really shapes your first month."},
    {"kind": "cards", "cards": [{"title": "App builder", "body": "You describe an app in the browser and watch it appear. Nothing to install, and hosting is included. The limits show up later, when you want something the builder does not do well. Try Lovable, Bolt or Replit."}, {"title": "AI code editor", "body": "A normal code editor with an AI that can read and change your project. There is more to set up, but you see every file and you can use any host. Try Visual Studio Code with GitHub Copilot, or Grok Build, which was called Cursor until late 2026."}, {"title": "Coding CLI", "body": "An AI agent you talk to in the terminal. It can run commands and work through long tasks by itself, so it needs more care. Try Claude Code or Codex."}]},
    {"kind": "callout", "tone": "tip", "body": "Torn between two? Choose the one with less to install. You can move later, because all of these let you keep your code."},
    {"kind": "heading", "level": 2, "title": "Do not choose a model yet"},
    {"kind": "text", "body": "The model is the AI doing the thinking, such as Claude, GPT or Gemini. Your tool already comes with a sensible one. Use that.\n\nChanging models is worth trying once you know what good results look like in your project. Before that, you cannot tell whether the model or the prompt was the problem."},
    {"kind": "heading", "level": 2, "title": "Decide where the code lives"},
    {"kind": "cards", "cards": [{"title": "GitHub keeps the history", "body": "Every saved version stays there, so you can go back when a change breaks something. It is free for personal projects, and the app builders above can all connect to it."}, {"title": "A host puts it online", "body": "App builders include one. With an editor or a CLI, connect your GitHub repository to a host such as Netlify or Vercel, and each new version goes live by itself."}]},
    {"kind": "text", "body": "Do both on day one, while the project is still empty. It is a small job then, and an awkward one after something has gone wrong."},
    {"kind": "heading", "level": 2, "title": "What it costs to start"},
    {"kind": "text", "body": "You can start without paying. When we checked in December 2026, Lovable, Bolt, GitHub Copilot and Grok Build all had free plans with limits, and so did GitHub, Netlify and Vercel.\n\nThree of the tools above are different:"},
    {"kind": "list", "items": [{"body": "Replit closed its free plan to new users in November 2026. Some new accounts can get a 3-day trial of its paid plan."}, {"body": "Claude Code needs a paid Claude plan or API credits."}, {"body": "Codex in the terminal needs ChatGPT Plus or API credits. The free ChatGPT plan offers a limited version in the desktop app, which is still being rolled out."}]},
    {"kind": "text", "body": "Free plans run out in different ways. Some give you credits each day, some each month, and some pause your site when the allowance is used up, as Netlify''s does. Check three things before you rely on one:"},
    {"kind": "list", "items": [{"body": "What happens when you reach the limit: does it slow down, stop, or start charging?"}, {"body": "Whether you may use it for a business. Vercel''s free plan, for example, is only for personal or non-commercial use."}, {"body": "Whether you can take your code with you."}]},
    {"kind": "text", "body": "Prices change often, so check each tool''s page before you decide."},
    {"kind": "heading", "level": 2, "title": "Your first day"},
    {"kind": "list", "items": [{"body": "Choose one tool from the list above and sign up."}, {"body": "Ask it for one page that says what your project is. Nothing else yet."}, {"body": "Connect the project to GitHub and save that first version."}, {"body": "Put it online and open the link on your phone."}, {"body": "Change one sentence, and watch the change reach the live page."}]},
    {"kind": "text", "body": "You now have the whole route working, from an idea to a live link. Everything after this is making the page better."},
    {"kind": "heading", "level": 2, "title": "Not sure? Ask with your own details"},
    {"kind": "prompt", "label": "Paste this into any AI chat", "prompt": "Help me choose one tool to start building with. I want to make [what you want to build]. My experience with code is [your experience]. I can spend [your budget] a month. Recommend one app builder, AI code editor or coding CLI, say why it fits me, and tell me the first limit I am likely to hit. Do not give me a list of options.", "placeholders": [{"token": "[what you want to build]", "tip": "One sentence about the first thing, not the whole plan.", "options": ["a booking page for my dog walking business", "a habit tracker just for me"]}, {"token": "[your experience]", "tip": "Be honest, it changes the answer.", "options": ["none at all", "I can edit HTML", "I write Python at work"]}, {"token": "[your budget]", "tip": "Zero is a fine answer.", "options": ["nothing", "up to $20"]}]},
    {"kind": "text", "body": "An AI''s knowledge of prices and plans can be out of date, so check its answer on the tool''s own site."},
    {"kind": "heading", "level": 2, "title": "The mistake to avoid"},
    {"kind": "text", "body": "Collecting tools. A new one appears every week, and trying it feels like progress.\n\nFinish one small project with one setup first. After that, change something only when you can name the problem it would solve. \"I keep hitting the daily limit\" is a reason to switch. \"Everyone is talking about it\" is not."},
    {"kind": "links", "links": [{"label": "Ship your first web project", "href": "/walkthroughs/ship-your-first-web-project"}, {"label": "Compare app builders", "href": "/tools?category=app_builders"}, {"label": "Compare AI code editors", "href": "/tools?category=ides"}, {"label": "Coding CLIs: the terminal as the interface", "href": "/learn/coding-clis-explained"}]}
  ]'::jsonb,
  updated_at = now()
where slug = 'choosing-your-first-setup';

update content set
  body = 'An AI''s summary tells you what it meant to do, not what it did. Here is a short review you can do on any change, with a real example where both the summary and an AI review missed the problem.',
  blocks = '[
    {"kind": "heading", "level": 2, "title": "Why this is the skill that matters"},
    {"kind": "text", "body": "When you build with AI, you accept a lot of code you did not type. Reading it well is a different skill from writing it, and it is what keeps a project working after the first few weeks.\n\nYou do not need to understand every line. You need to know what changed, whether it does what you asked, and what it could break."},
    {"kind": "heading", "level": 2, "title": "A real example"},
    {"kind": "text", "body": "In December 2026 we gave Claude a small shop page and asked: \"Add a discount code box to the basket. The code SAVE10 takes 10% off the total.\"\n\nIt worked. A mug at £8.00 went down to £7.20, a wrong code was refused, and an empty basket stayed at zero. The summary described all of that clearly.\n\nHere is what the summary did not say. This line was sitting in the page:"},
    {"kind": "code", "language": "js", "code": "const discountCodes = {\n  SAVE10: 0.10,\n};"},
    {"kind": "text", "body": "Anyone who opens \"view source\" can read every discount code. The discount is also worked out in the visitor''s browser, so when we changed one value in the developer tools, the page gave us 90% off.\n\nNext we asked Claude, in a new chat, to review the change and list any real problems. It said it had found none.\n\nThen we asked a more pointed question: what could a visitor see or change that the shop owner would not want? This time it named both problems at once, and explained that prices and codes have to be checked on the server."},
    {"kind": "callout", "tone": "warning", "body": "A general \"is this OK?\" can get a confident yes. Ask about the specific thing you are worried about."},
    {"kind": "heading", "level": 2, "title": "Read the diff, not the summary"},
    {"kind": "text", "body": "A diff is the list of lines that were added and removed. The summary is what the AI believes it did. The diff is what it did.\n\nMost editors show it in their source control panel, and GitHub shows it on every pull request. In a terminal, this shows everything you have not saved to Git yet:"},
    {"kind": "code", "language": "bash", "code": "git diff", "expected": "Removed lines start with - and added lines start with +. Press q to leave."},
    {"kind": "text", "body": "Look at the size first. If you asked for a small change and the diff covers ten files, stop and ask why before you read any further."},
    {"kind": "heading", "level": 2, "title": "The five checks"},
    {"kind": "list", "items": [{"body": "Did it change only what you asked for? Extra edits are where surprises hide. Ask for them to be taken out, even when they look like improvements."}, {"body": "What happens at the edges? Try an empty form, a list with nothing in it, a signed-out visitor, and a request that fails. AI often gets the normal case right and leaves these to you."}, {"body": "What else uses this? A fix in shared code can repair one page and break two others. Ask for every place that uses it, then open them."}, {"body": "Is there a new package? Each one is more code you did not write and have to keep updated. Ask whether the job can be done without it."}, {"body": "What can a visitor see or change? Anything sent to the browser is public. Passwords, private keys, prices and permissions have to be checked on the server."}]},
    {"kind": "heading", "level": 2, "title": "Prompts that help"},
    {"kind": "prompt", "label": "Find what else is affected", "prompt": "List every file you changed and why. Then list every other place in this project that uses the code you changed, and tell me what I should open to check that each one still works. Do not change anything."},
    {"kind": "prompt", "label": "Look for what a visitor could abuse", "prompt": "Assume a visitor can open the developer tools, read all the code on this page and change any value in it. What could they see or do that I would not want? Keep it short and do not fix anything."},
    {"kind": "prompt", "label": "Explain a part I do not follow", "prompt": "Explain [the part you do not follow] in plain words. What goes in, what comes out, and what happens when the input is empty or wrong?", "placeholders": [{"token": "[the part you do not follow]", "tip": "Name the function or file, or paste the lines.", "options": ["the applyDiscount function", "lines 40 to 60 of the sign-in page"]}]},
    {"kind": "text", "body": "The second prompt is almost word for word the one that found the problem in our example."},
    {"kind": "heading", "level": 2, "title": "When to look harder"},
    {"kind": "text", "body": "Not every change deserves the same attention. A new colour needs a glance. Slow down when a change touches any of these:"},
    {"kind": "list", "items": [{"body": "Signing in, or who can see what"}, {"body": "Payments and prices"}, {"body": "Deleting or changing stored data"}, {"body": "Anything that sends an email or a message"}, {"body": "Keys, passwords and settings files"}]},
    {"kind": "text", "body": "For these, test the live behaviour yourself, and ask someone experienced if real customers depend on it."},
    {"kind": "links", "links": [{"label": "Row level security is the security boundary", "href": "/learn/rls-is-the-boundary"}, {"label": "Prompts that get better code back", "href": "/learn/prompts-for-better-code"}, {"label": "Git commands worth memorising", "href": "/learn/git-commands-worth-memorising"}]}
  ]'::jsonb,
  updated_at = now()
where slug = 'reviewing-code-you-did-not-write';

update content set
  body = 'Six habits that make an AI''s code closer to what you wanted, with prompts to copy. Includes a real test showing when a vague prompt is fine and when it rewrites your page.',
  blocks = '[
    {"kind": "heading", "level": 2, "title": "The short version"},
    {"kind": "text", "body": "Say what you want, what must not change, and how you will know it is done. Most of the rest is detail."},
    {"kind": "heading", "level": 2, "title": "Does it really make a difference?"},
    {"kind": "text", "body": "Sometimes. We tested it with Claude in December 2026, using two small web pages.\n\nWhen the job is obvious, a vague prompt can be fine. On a page of notes, \"add search\" worked as well as a detailed request. Both versions searched as you type, ignored capitals and said so when nothing matched.\n\nWhen it is open to taste, vague gets expensive. On a 54-line shop page we tried these two:"},
    {"kind": "cards", "cards": [{"title": "\"make the shop page better\"", "body": "It came back with 415 lines. It had a new design, quantity buttons, a saved basket and a different way of storing prices. Much of it was good, but none of it was something we had asked for, and we would have had to check all of it."}, {"title": "A specific request for a Remove button", "body": "It added 11 lines and changed 2. It did what we asked and left everything else alone, so it was quick to check."}]},
    {"kind": "text", "body": "That is the real reason to be specific. The code is not always better, but it is yours: you know what to expect, so you can tell whether you got it."},
    {"kind": "heading", "level": 2, "title": "Say what done looks like"},
    {"kind": "text", "body": "This is the most useful habit here. Give it a result you can check yourself. This is the prompt from our test:"},
    {"kind": "prompt", "label": "Give it a finish line", "prompt": "On the shop page, let people remove an item from the basket. Put a Remove button next to each basket item. If the same item was added twice, remove only the one they clicked. Change nothing else, including the design. Done when I can add two mugs, remove one, and the total goes from £16.00 to £8.00."},
    {"kind": "text", "body": "The last sentence is also your test. We added two mugs, removed one, and the total was £8.00."},
    {"kind": "heading", "level": 2, "title": "Give it the limits, not just the goal"},
    {"kind": "text", "body": "A goal leaves every other decision to the AI."},
    {"kind": "list", "items": [{"body": "Weak: \"add search\""}, {"body": "Better: \"add search over the tools table using Postgres full text search, with no new packages\""}]},
    {"kind": "text", "body": "Good limits to name are the files it may touch, the packages it may use, and the parts that must stay as they are."},
    {"kind": "heading", "level": 2, "title": "Point at the right place"},
    {"kind": "list", "items": [{"body": "Weak: \"fix the login bug\""}, {"body": "Better: \"on the sign-in page, nothing happens when the password is wrong. It should show a message.\""}]},
    {"kind": "text", "body": "You do not need to know the file name. Saying which page, what you did and what you saw is enough to send it to the right place."},
    {"kind": "heading", "level": 2, "title": "Ask for the smallest version first"},
    {"kind": "prompt", "label": "Keep it small", "prompt": "Build the simplest version of [the feature] that works. No extra options and no new packages. If you think something else is needed, tell me instead of adding it.", "placeholders": [{"token": "[the feature]", "tip": "One thing, in a few words.", "options": ["a contact form", "a page that lists my recipes"]}]},
    {"kind": "text", "body": "It is much easier to add to something small that works than to find the fault in something large that does not."},
    {"kind": "heading", "level": 2, "title": "Make it show you, not tell you"},
    {"kind": "text", "body": "\"Make sure the tests pass\" gets you a promise. \"Run the tests and paste the output\" gets you evidence.\n\nThis only works in tools that can run code, such as coding CLIs and AI editors. A chat app usually cannot run your project, so there the testing is up to you."},
    {"kind": "heading", "level": 2, "title": "Paste the exact error"},
    {"kind": "text", "body": "A paraphrased error is a different error. Copy all of it, even the parts that look like noise."},
    {"kind": "prompt", "label": "Fix an error", "prompt": "I get this error: [paste the error]. It happens when I [what you did]. Explain the cause in plain words first. Then make the smallest fix, and tell me how to check that it worked.", "placeholders": [{"token": "[paste the error]", "tip": "The exact words, copied. Take out any keys or passwords first.", "options": ["TypeError: Cannot read properties of undefined (reading ''name'')", "404 Not Found"]}, {"token": "[what you did]", "tip": "The last thing you did before it appeared.", "options": ["click Save with the form empty", "open the page on my phone"]}]},
    {"kind": "heading", "level": 2, "title": "When it keeps going wrong"},
    {"kind": "text", "body": "If two fixes in a row have failed, a third on top rarely helps. Go back to the last version that worked, start a new chat, and describe the problem again with what you have already ruled out.\n\nA long chat full of failed attempts can pull the next answer towards the same mistakes."},
    {"kind": "links", "links": [{"label": "Reviewing code you did not write", "href": "/learn/reviewing-code-you-did-not-write"}, {"label": "Why your AI keeps forgetting what you told it", "href": "/learn/why-ai-forgets-context"}, {"label": "Ship your first web project", "href": "/walkthroughs/ship-your-first-web-project"}]}
  ]'::jsonb,
  updated_at = now()
where slug = 'prompts-for-better-code';
