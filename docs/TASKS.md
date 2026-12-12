# Writing build tasks

A guide step's **goal** ("Do this") is too big for a beginner to turn into code on their own. Build tasks split it into **small task cards**, so the learner can do the whole step from the website without a tutor. This replaces, on the page, what a patient tutor would say one message at a time.

The finished reference is Project 1, steps 1 to 5: `src/content/v3/tasks0.ts`. Read it before writing anything. It was written from a real learner getting stuck, and every mistake listed there really happened.

## Who the learner is

The same person the lessons are for (see `docs/LESSONS.md`): a beginner with ADHD who has done the lessons for this step just before the tasks. They understand the idea; what they lack is **turning the idea into lines of code**: which file, which function, which line, in what order, and how to know it worked.

## The shape of a task

```ts
{ task, where?, pattern?, patternNote?, check?, hints?, mistakes? }
```

| field | what it is |
|---|---|
| `task` | **one small change**, in plain words. If it needs "and then", it is probably two tasks. |
| `where` | the file, the function, and where in it (above `app.run()`, inside `update()`, right after the `root = Entity(...)` line). |
| `pattern` | a few lines of code showing the **syntax on a different, generic example** (a ball, a table, a trolley). Never the learner's own line, except pure setup (imports, boilerplate, Git commands), where you say so in `patternNote`. |
| `patternNote` | one or two sentences on how the pattern maps to their case: "three things change for your plane: the object, the direction, the speed". |
| `check` | **what they should see or get when it works**, as concretely as possible: a number to compare against ("prints about **11448.68**", "**3 passed**", "about **164 s**"), or what is on screen. Every task needs a `check` or a `pattern`; prefer both. |
| `hints` | 1 to 3, revealed one at a time. First a nudge (what to think about), then more specific, and the **last one gives the actual line(s)**, so nobody is ever stuck for good. |
| `mistakes` | `[what they see, why it happens and what to do]`. The likely wrong turns for this exact task: sign errors, `<=` vs `>=`, forgetting `* dt`, degrees vs radians, unpacking a dictionary, running from the wrong folder, a test failing for a reason that is not a bug, an off-by-one, a wrong unit. Describe the **symptom** first, the way the learner would notice it. |

Rules:
- **2 to 9 tasks per step.** Order them so each one can be run and checked before the next.
- **Every step's last task is "Save your work to Git."** with `git add`, `git commit -m "Step N: ..."` and `git push`, like `tasks0.ts`.
- Use the file names, function names and test commands **from the guide** for that step (`src/content/v3/guidesN.ts`), and the names the learner created in earlier steps. Keep names consistent across steps.
- If the step has a test file in the guide, one task is "paste the tests and run them", with the expected result (how many fail before the code exists, how many pass after).
- When a lesson for this step already taught the idea, the task can say "the formula from the lesson" instead of re-teaching it.
- Plain words, short sentences. British spelling. Markup: `**bold**` and `{{code}}` only. Escape apostrophes inside single-quoted strings.
- **Compute every number** you put in a `check` (Python or node) and add it to your test file. Never guess a number. If you cannot compute a check number, describe what they should see instead.
- If the guide's own step or test is wrong or impossible as written, do not hide it: write the task so the learner can succeed, and list the problem in your report.

## Checking your work

1. `npx tsc --noEmit -p .` — no errors in your files.
2. `npx vitest run tests/tasks_all.test.ts tests/tasks_<id>.test.ts` — structure, and your numbers.
3. Read your cards as the learner would, one at a time: could someone who just did the lesson do this task with only this card? If they would have to ask "but where?" or "how do I know it worked?", the card is not done.
