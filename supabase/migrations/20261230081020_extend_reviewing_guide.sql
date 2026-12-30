-- Reviewing guide: adds secrets, edited tests, made-up packages and a tested
-- fresh-chat review prompt, and corrects what git diff leaves out.
-- Every block kind used here is already in the live code. Slug and title are
-- unchanged.

update content set
  body = 'An AI''s summary tells you what it meant to do, not what it did. Here is a short review you can do on any change, with a real example where the summary and a quick AI review both missed the problem.',
  blocks = '[
    {"kind": "heading", "level": 2, "title": "Why this is the skill that matters"},
    {"kind": "text", "body": "When you build with AI, you accept a lot of code you did not type. Reading it well is a different skill from writing it, and it is what keeps a project working after the first few weeks.\n\nYou do not need to understand every line. You need to know what changed, whether it does what you asked, and what it could break."},
    {"kind": "heading", "level": 2, "title": "A real example"},
    {"kind": "text", "body": "In December 2026 we gave Claude a small shop page and asked: \"Add a discount code box to the basket. The code SAVE10 takes 10% off the total.\"\n\nIt worked. A mug at £8.00 went down to £7.20, a wrong code was refused, and an empty basket stayed at zero. The summary described all of that clearly.\n\nHere is what the summary did not say. This line was sitting in the page:"},
    {"kind": "code", "language": "js", "code": "const discountCodes = {\n  SAVE10: 0.10,\n};"},
    {"kind": "text", "body": "Anyone who opens \"view source\" can read every discount code. The discount is also worked out in the visitor''s browser, so when we changed one value in the developer tools, the page gave us 90% off.\n\nNext we asked Claude, in a new chat, to review the change and list any real problems. It said it had found none.\n\nThen we asked a more pointed question: what could a visitor see or change that the shop owner would not want? This time it named both problems at once, and explained that prices and codes have to be checked on the server."},
    {"kind": "callout", "tone": "warning", "body": "A general \"is this OK?\" can get a confident yes. Ask about the specific thing you are worried about."},
    {"kind": "heading", "level": 2, "title": "Read the diff, not the summary"},
    {"kind": "text", "body": "A diff is the list of lines that were added and removed. The summary is what the AI believes it did. The diff is what it did.\n\nMost editors show it in their source control panel, and GitHub shows it on every pull request. In a terminal, this shows the edits you have not staged or committed yet:"},
    {"kind": "code", "language": "bash", "code": "git diff", "expected": "Removed lines start with - and added lines start with +. Press q to leave."},
    {"kind": "text", "body": "Brand new files do not show up in `git diff`. Run `git status` as well, and open anything it lists as untracked.\n\nLook at the size first. If you asked for a small change and the diff covers ten files, stop and ask why before you read any further."},
    {"kind": "heading", "level": 2, "title": "What to check on every change"},
    {"kind": "list", "items": [{"body": "Did it change only what you asked for? Extra edits are where surprises hide. Ask for them to be taken out, even when they look like improvements."}, {"body": "What happens at the edges? Try an empty form, a list with nothing in it, a signed-out visitor, and a request that fails. AI often gets the normal case right and leaves these to you."}, {"body": "What else uses this? A fix in shared code can repair one page and break two others. Ask for every place that uses it, then open them."}, {"body": "What can a visitor see or change? Anything sent to the browser is public. Passwords, private keys, prices and permissions have to be checked on the server."}]},
    {"kind": "heading", "level": 2, "title": "Easy to miss"},
    {"kind": "text", "body": "These do not always break anything you can see, so look for them on purpose."},
    {"kind": "heading", "level": 3, "title": "Secrets in the code"},
    {"kind": "text", "body": "Search the diff for `key`, `token`, `secret` and `password`. The names are fine. Real values are not, because anyone who can read the code can use them.\n\nIf a real one has already been pushed to GitHub, deleting the line is not enough. It stays in the history. Cancel that key with the service it came from and make a new one."},
    {"kind": "heading", "level": 3, "title": "Tests that were edited"},
    {"kind": "text", "body": "If a test changed in the same change as the code it checks, find out why. Sometimes the test really was out of date. Sometimes loosening it was the easiest way to turn a red mark green. Look for tests that were deleted or skipped too."},
    {"kind": "heading", "level": 3, "title": "Packages that are made up"},
    {"kind": "text", "body": "AI tools sometimes suggest a package that does not exist. The risk is that someone else can register that name and put harmful code behind it.\n\nBefore you install anything new, look it up on the official site, such as npmjs.com for JavaScript or pypi.org for Python. Check the exact spelling, who publishes it, and that it links to a real project. Then ask whether you need it at all."},
    {"kind": "heading", "level": 2, "title": "Get a second opinion from a fresh chat"},
    {"kind": "text", "body": "The chat that wrote the code already believes it is right. Open a new one, or a different tool, and give it the diff and what the change was meant to do."},
    {"kind": "prompt", "label": "Review this in a fresh chat", "prompt": "Review this change as someone who did not write it. It was meant to do this: [what you asked for].\n\nList real problems only, worst first. For each one, say which line causes it and how it would go wrong for a real person. Check for secrets in the code, checks that only happen in the browser, packages I should look up, tests that were edited or removed, and anything the task did not need. If you are not sure about something, say so. Do not rewrite the code.\n\nHere is the diff: [the diff]", "placeholders": [{"token": "[what you asked for]", "tip": "Paste your original request, not the AI''s summary.", "options": ["add a discount code box to the basket, where SAVE10 takes 10% off", "let signed-in members delete their own comments"]}, {"token": "[the diff]", "tip": "Paste what git diff shows, or the Files changed tab on GitHub. Take out any real keys first.", "options": ["the full output of git diff", "the changed lines from one file"]}]},
    {"kind": "text", "body": "We ran this prompt on the discount code change in three separate chats. All three put the browser-only discount first, and all three pointed out that anyone can read the codes. The difference from our first review was the question, because this one says what to look for.\n\nIt is not always right. One of the three warned about what happens when you remove everything from the basket, and that page has no way to remove anything."},
    {"kind": "callout", "tone": "info", "body": "Ask it to show you how to trigger a problem before you spend time on a fix."},
    {"kind": "heading", "level": 2, "title": "More prompts that help"},
    {"kind": "prompt", "label": "Find what else is affected", "prompt": "List every file you changed and why. Then list every other place in this project that uses the code you changed, and tell me what I should open to check that each one still works. Do not change anything."},
    {"kind": "prompt", "label": "Look for what a visitor could abuse", "prompt": "Assume a visitor can open the developer tools, read all the code on this page and change any value in it. What could they see or do that I would not want? Keep it short and do not fix anything."},
    {"kind": "prompt", "label": "Explain a part I do not follow", "prompt": "Explain [the part you do not follow] in plain words. What goes in, what comes out, and what happens when the input is empty or wrong?", "placeholders": [{"token": "[the part you do not follow]", "tip": "Name the function or file, or paste the lines.", "options": ["the applyDiscount function", "lines 40 to 60 of the sign-in page"]}]},
    {"kind": "text", "body": "The one about what a visitor could abuse is almost word for word the question that found the problem in our example."},
    {"kind": "heading", "level": 2, "title": "When to look harder"},
    {"kind": "text", "body": "Not every change deserves the same attention. A new colour needs a glance. Slow down when a change touches any of these:"},
    {"kind": "list", "items": [{"body": "Signing in, or who can see what"}, {"body": "Payments and prices"}, {"body": "Deleting or changing stored data"}, {"body": "Anything that sends an email or a message"}, {"body": "Keys, passwords and settings files"}]},
    {"kind": "text", "body": "For these, test the live behaviour yourself, and ask someone experienced if real customers depend on it."},
    {"kind": "links", "links": [{"label": "Row level security is the security boundary", "href": "/learn/rls-is-the-boundary"}, {"label": "Prompts that get better code back", "href": "/learn/prompts-for-better-code"}, {"label": "Git commands worth memorising", "href": "/learn/git-commands-worth-memorising"}]}
  ]'::jsonb,
  updated_at = now()
where slug = 'reviewing-code-you-did-not-write';
