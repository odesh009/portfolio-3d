---
title: "Five Questions That Decide Whether an AI Agent Actually Gets Funded"
date: "2026-12-09"
excerpt: "Every agent demo looks impressive. Almost none answer the five questions a buyer asks before signing."
author: "Om Deshmukh"
authorLink: "https://www.linkedin.com/in/odesh009"
tags: ["AI Agents", "Agentforce", "Enterprise AI", "Architecture", "Consulting"]
featured: false
---

Think about a magic show. The trick works, the room claps, everyone is happy. Then the magician says something different. Buy this trick, and it will work in your house, with your hands, every night, when the lights are bad and nobody is watching.

The questions change at that moment. Nobody asks "can you do the trick". Everybody asks "what happens when it goes wrong, and who fixes it".

Software agents are still bought at the first kind of moment. Somebody shows a trick. The agent reads an email, finds the order, updates the record and replies. It works. People nod. Then someone from finance asks what it costs to run, and the room goes quiet.

That silence is where agent projects die. Not in the build. In the gap between a trick that worked once and a machine a business can own.

Here are the five questions I ask now, whether I am buying or selling. Each one has an artifact behind it, one page at most. A seller who cannot produce the artifact is not selling an agent. They are selling hope with a user interface.

## One: what does one finished job cost?

Not one model call. One finished job. The thing the business actually wanted, done correctly, without a person quietly rescuing it at the end.

It sounds like a small difference. Here is a story that shows why it is not.

Imagine a delivery service that charges you per trip. Some trips arrive. Some get lost and are sent again. Some are abandoned after three tries, and a person finishes the delivery in their own car. If you count trips, the service looks cheap. If you count pizzas that arrived hot, it looks different.

Agents work the same way. A job that works first time costs one attempt. A job that works after two retries costs three attempts, and it stole a person's attention in between. A job that fails costs everything it spent and delivers nothing.

Say an agent gets it right the first time ninety times out of a hundred. That is a good number, and most teams would be happy with it.

| | Per 100 jobs |
|---|---|
| Right first time | 90 |
| Right after a retry | 6 |
| Given up after three attempts, sent to a person | 4 |
| Model calls for those 100 jobs | 114 |
| Attempts per finished job | 1.19 |
| Jobs of a person's day given back | 96 |

Read the last two rows together. The agent made fourteen percent more calls than the simple sum of one per job, and it still gave back ninety-six jobs of a person's day. That is a good deal. But you can only make that argument if somebody counted.

Ask for: attempts per finished job, and how often a human has to review. Those two numbers are the real price. The headline model cost describes the agent's best day, not its average one.

## Two: show me one run, start to end

This is the question that separates a team that has run an agent from a team that has only built one.

Ask to see one real run. Not a dashboard. Not a summary. One run, with every step in order. Which tool was called, with what words, what came back, where it decided to try again, and how it ended.

Almost nobody can produce this, because they have logs. A log is not a trace.

Picture a kitchen at the end of a busy night. A log is the till receipt. It says the kitchen served forty dishes and one order was refunded. A trace is the recipe card for the dish that went wrong, with every step timed, and a red circle around the moment the salt went in twice.

![Animated comparison: flat log lines vs. a timed trace tree that pinpoints the broken tool span](/blog/images/agent-trace-vs-log-animated.png)

Both describe the same night. Only one tells you which step to fix.

A log is a flat list of things that happened, in the order the machine wrote them. It can tell you a request failed. It cannot tell you which step in a five step run failed, what the agent was trying to do at that moment, or whether the same failure happened four times this week under a different request.

A trace is the run drawn as a tree. The whole job sits at the top. Under it, each model call and each tool call sits nested, with its own time and its own result. The search problem becomes a branch. This part, this tool, this argument.

Ask for: one trace from a bad run, with the tool call that caused it highlighted. If the seller goes quiet, you have your answer.

## Three: how does it break, and who catches it?

Every agent breaks. The useful question is what happens in the ninety seconds after it breaks.

There are three things to write down before a build starts. A good design states all three for every action the agent can take.

- **Reach.** What is the worst thing this action can do if it is wrong once? Reading a record and drafting an email do little harm. Sending a refund, deleting an account, or posting a contract do more.
- **Undo.** How long until the mistake is reversed? A wrong draft is one edit. A wrong payment is a month of paperwork.
- **Gate.** Who says yes before the action happens? A person, a rule, or nobody.

Here is the picture I use with clients. Give a child a small sheet of paper and a paintbrush. Mess is fine, the paper is cheap, you throw it away. Now give the same child a paintbrush and a white wall in a hotel lobby. Same child, same paintbrush, a very different decision about who holds the brush.

The action decides the gate. Not the quality of the agent. An action with small reach and cheap undo can run free. Everything else waits for a person.

A proposal that says "the agent will be reviewed before taking any action" has not answered this question. It has skipped the work of sorting actions into safe and dangerous, and that sorting is the whole design.

Ask for: a list of every action the agent can take, with its reach, its undo and its gate. It fits on one page. An empty page means the design is not done.

## Four: what happens to our data?

This question gets skipped in the excitement, and then it blocks the project in security review three weeks later.

The honest version is one drawing of the data flow, answering four things. What the agent reads. What leaves your systems. What the provider keeps. How long anything stays.

Here is a way to think about it that a nine year old would follow. Posting a letter is not the same as renting a box at the post office. Posting means the letter is handled and gone. Renting a box means a copy sits in a building far away, and somebody has to decide for how long, and who is allowed to open it.

Most teams can describe what they send. They are vague about what is kept, which is exactly the question a reviewer asks second.

The expensive confusion: an agent that sends data to a model so the model can think about it is not the same as an agent that stores that data with the provider. One is a processing arrangement. The other is a residency question with a legal owner. Mixing them up either kills a safe project or ships an unsafe one.

Two cheap habits. Keep the line clear about which records can reach the model at all. And assume anything that reaches the model should be treated as disclosed, because that is the safe reading, and it is usually the true one.

Ask for: a one page data flow showing every boundary a record crosses, and the rule on the far side of each boundary.

## Five: will it still work in month three?

Every agent gets worse over time. The provider updates a model. The business changes a process. A field quietly starts meaning something different. An agent that scored well in week one starts making a new mistake, and nobody notices because nobody is counting.

Watching the service does not help. Monitoring tells you the lights are on. It does not tell you the answers got worse.

Think of a bicycle. You cannot check it once and ride it forever. You check the brakes every Sunday, the same way, and you notice the day the brake stops working before the hill does.

For an agent, that Sunday check is a small frozen set of real jobs. Thirty to fifty of them, with known correct answers, that anyone can run in minutes. Not a benchmark. Not a research project. The same fifty jobs, every week, scored the same way, so a problem shows up as a number going down instead of an angry email going up.

![An evaluation set turns drift into a number: same tasks, weekly, scored](/blog/images/agent-eval-loop.svg)

The value of that set is much bigger than its cost. It turns "we think it is fine" into evidence. That is the difference between an agent the business trusts with more work and an agent that gets switched off after the first bad month.

Ask for: the set, its pass rate today, and the name of the person who will run it next month. If the last answer is "nobody yet", the project has an expiry date.

## What these five add up to

Five answers make one gate. A demonstration proves an agent is possible. The gate proves it can be owned.

![Animated walk through the five one-page readiness gates from working demo to funded production build](/blog/images/agent-readiness-gates-animated.png)

That changes how this work should be sold. A two week readiness check before a build is not delay, and it is not a consultancy invention. It is the cheapest way to find out whether the expensive part is worth starting. Five artifacts, one page each, scored honestly.

Half the failed projects I have seen would have failed inside those two weeks, for a tenth of the money and none of the reputational damage.

The build gets easier after that, almost embarrassingly so. Every line in the contract traces back to something already measured, so arguments about scope become arguments about numbers.

## Where this breaks

Two honest weaknesses.

First, there is no agreed standard for testing agents. The gate is only as good as the person who designs it, and a team that wants to pass will pick fifty easy jobs and pass. The defence is not a stricter rubric. It is letting the buyer's own people choose the jobs.

Second, these five questions favour agents that do repeatable, countable work. For an agent whose value is exploring, like research or triage or ideas, attempts per finished job is a poor measure, and a frozen test set punishes the thing that makes it useful. In that case the honest answer is that the gate needs a different fifth question, and pretending otherwise would just flatter the framework.

Still, the direction holds. The question is never whether the agent can do the thing once, in front of an audience. It is whether, six months from now, on an ordinary Tuesday, somebody can show you what it did, what it cost, and what it got wrong.
