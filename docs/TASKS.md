# Writing build tasks

A guide step's **goal** ("Do this") is too big for a beginner to turn into code on their own. Build tasks split it into **small task cards**, so the learner can do the whole step from the website without a tutor. This replaces, on the page, what a patient tutor would say one message at a time.

The finished reference is Project 1, steps 1 to 5: `src/content/v3/tasks0.ts`. Read it before writing anything. It was written from a real learner getting stuck, and every mistake listed there really happened.

## Who the learner is

The same person the lessons are for (see `docs/LESSONS.md`): a beginner with ADHD who has done the lessons for this step just before the tasks. They understand the idea; what they lack is **turning the idea into lines of code**: which file, which function, which line, in what order, and how to know it worked.

## What the learner told us works

The learner read this card and did not understand it: two lines of pattern, a check, one mistake. They understood this explanation immediately, and asked for it to become the rule:

1. **"What we want" first**, in plain words, before any code: the goal and why, with the real numbers ("21,582 N is too big to be a length, so 1 unit per 7,000 N, like a map scale, which makes the arrow 3.1 long").
2. **Then one small idea at a time**, numbered, each a sentence or two: what the code slot means ({{scale_y}} is how tall the box is), any **hidden catch** (a box grows from its middle), the fix, and **where every number comes from** (0.6 is the bottom of the body because the body is 1.2 wide).
3. **Say what each name in the pattern is in their own code** ({{bar}} means your arrow, {{scene['aircraft'].weight_arrow}}).
4. **Never tuck a second job into a card** ("make the other arrows the same way" became its own card).

Length is fine when it is built this way: the learner has a Listen button. Long and unstructured is not. The model card is the weight-arrow card in step 5 of `tasks0.ts` (search for "Make the weight arrow").

## The shape of a task

```ts
{ task, goal?, how?, where?, pattern?, patternNote?, names?, check?, hints?, mistakes? }
```

| field | what it is |
|---|---|
| `task` | **one small change**, in plain words, one short sentence. If it needs "and then", it is two tasks. |
| `goal` | **What we want**: the purpose of this change in plain words, with the real numbers. Needed on every card except pure setup (imports, Git, pasting a test file). |
| `how` | **How it works**: 2 to 5 numbered ideas, each one or two sentences, in the order the learner needs them. Explain every code slot, every hidden catch, and where every number comes from. |
| `names` | `[name in the pattern, what it is in their code]` for every placeholder in the pattern (`bar`, `value`, `ball`...). |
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
