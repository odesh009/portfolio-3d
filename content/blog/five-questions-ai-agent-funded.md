---
title: "Five Questions That Decide Whether an AI Agent Actually Gets Funded"
date: "2026-12-09"
excerpt: "Every agent demo looks impressive. Almost none answer the five questions a buyer asks before signing."
author: "Om Deshmukh"
authorLink: "https://www.linkedin.com/in/odesh009"
tags: ["AI Agents", "Agentforce", "Enterprise AI", "Architecture", "Consulting"]
featured: false
---

Nobody buys a car from a test drive alone. The drive tells you it moves. Then you ask for the service history, the real mileage, what happens when the gearbox fails and who pays for it. The drive is the easy part, and everyone knows it.

Software agents are still bought on the test drive.

I have sat in enough of these rooms to know the shape of the meeting. Someone demonstrates an agent that reads an email, finds the order, updates the record and replies. It works. People nod. Then someone from finance asks what it costs to run, and the room goes quiet, because the demo answered a question nobody asked: *can this work at all?* The question that decides the budget is *will this work next month on our data, at our volume, when it is wrong?*

That gap is where agent projects die. Not in the build — in the gap between a convincing demonstration and a fundable decision.

So here is the version I use now, whether I am the one asking or the one answering. Five questions, each with an artifact behind it. A buyer who cannot get these answered is not being sold an agent. They are being sold hope with a user interface.

## Question one: what does one completed task cost?

Not one model call. One *completed* task — the thing the business actually wanted to happen, finished, correctly, without a human quietly rescuing it.

The difference is brutal, because failure is not free. A task that succeeds on the first attempt costs one attempt. A task that succeeds after two retries costs three, and it consumed a person's attention in between. A task that fails costs everything it spent and produces nothing.

Here is the arithmetic that changes minds in procurement meetings. Take an agent that succeeds on the first try 90% of the time — a genuinely good number, and one most teams would be pleased with.

| | Per 100 tasks |
|---|---|
| First-attempt successes | 90 |
| Retried successes | 6 |
| Abandoned, escalated to a human | 4 |
| Model calls for those 100 tasks | ~112 |
| Attempts per *completed* task | 1.24 |
| Review time bought back | 90 tasks |

Read the second-to-last row and then the last one. The agent made 12% more calls than the naive sum, and it still returned 90 tasks of a person's day. That is a good trade — but you can only make the argument if you measured it. Most proposals skip the measurement and quote the price of a single call, which is a number that describes the agent's best day rather than its average one.

Ask for: attempts per completed task, and the human review rate. Those two numbers, not the headline model price, are the unit economics.

## Question two: show me one run, end to end

This is the question that separates a team that has operated an agent from a team that has only built one.

Ask to see a single real run — not a dashboard, not a summary, one run — with every step in order: which tool was called, with what arguments, what came back, where it decided to try again, and how it ended. Almost nobody can produce this, because they have *logs*, and a log is not a trace.

![A log records events; a trace records a run as a tree of timed spans](/blog/images/trace-not-log.svg)

A log is a flat list of things that happened, in the order the machine wrote them. It can tell you a request failed. It cannot tell you which step in a multi-step run failed, what the agent was trying to do when it failed, or whether the same failure has happened four times this week under a different request.

A trace is the run expressed as a tree: the whole task at the top, then each model call and each tool call nested underneath with its own timing and its own outcome. Same events, different structure, and the structure is the whole point. When a run goes wrong, a log gives you a search problem across thousands of lines. A trace gives you a branch — this subtree, this tool, this argument — and the failure is usually visible in seconds.

That is why tracing has become a product category inside a year. It is also why the first serious question to ask any agent vendor is not "does it work" but "show me the trace of the time it didn't".

Ask for: one trace from a bad run, with the tool call that caused it highlighted. If the vendor blushes, you have your answer.

## Question three: how does it fail, and who catches it?

Every agent fails. The useful question is what happens in the ninety seconds afterwards.

There are three properties worth writing down before a build starts, and a good agent design states all three for every action it can take:

- **Blast radius.** What is the worst thing this specific action can do if it is wrong once? Reading a record and drafting an email have small radii. Issuing a refund, deleting an account, or sending a contract to a customer have large ones.
- **Reversibility.** Can the consequence be undone, and how long does that take? A wrong draft is undone in one edit. A wrong payment is a reconciliation project.
- **Gate.** Who or what has to approve before the action executes — and is that gate designed in, or bolted on after the first incident?

The pattern that works is boring: let the agent act freely where the radius is small and the action is reversible, and put a human gate in front of everything else. Not because the agent is untrustworthy in general, but because the two properties that matter — small radius, cheap undo — are properties of the *action*, not of the agent's quality.

A proposal that says "the agent will be reviewed before taking any action" has not answered this question. It has avoided the work of classifying actions, which is the entire design.

Ask for: a list of every action the agent can take, with its radius, its reversibility and its gate. It fits on one page. If the page is empty, the design is not done.

## Question four: what happens to our data?

This question gets skipped in the excitement and then blocks the project in security review three weeks later.

The honest version is a data flow, drawn once, that answers four things: what the agent reads, what leaves the perimeter, what the provider can retain, and how long anything persists. Most teams can answer the first and are vague on the other three, which is exactly the order in which a security reviewer will ask them.

The distinction that matters commercially: an agent that sends data to a model provider to reason about it is not the same as an agent that stores that data with the provider. The first is a processing relationship. The second is a data residency question with a legal owner. Teams conflate them constantly, and the conflation is expensive — it either kills a safe project or ships an unsafe one.

Two habits make this cheap. Keep the retrieval boundary explicit, so it is obvious which records can even reach the model. And assume anything that reaches the model should be treatable as disclosed, because that is the conservative reading and it is usually correct.

Ask for: a one-page data flow showing every boundary a record crosses, and the retention rule on the other side of each one.

## Question five: will it still work in month three?

Every agent degrades. The model provider updates a version, the business changes a process, a data field quietly changes meaning, and an agent that scored well in week one starts making a specific new mistake that nobody notices because nobody is measuring.

The answer to this is not monitoring. Monitoring tells you the service is up. It does not tell you the answers got worse.

The answer is a small, boring, frozen evaluation set: thirty to fifty real tasks, with known correct outcomes, that anyone can run in minutes. Not a benchmark, not a research harness — the same fifty tasks every week, scored the same way, so that a regression is a number going down rather than an angry email going up.

![An evaluation set turns drift into a number: same tasks, weekly, scored](/blog/images/agent-eval-loop.svg)

The commercial value of that set is disproportionate to its cost. It converts "we think it is fine" into evidence, which is the difference between an agent the business trusts with more work and an agent that gets quietly switched off after the first bad month.

Ask for: the evaluation set, its pass rate today, and who is responsible for running it next month. If the answer to the last part is "nobody yet", the project has an expiry date.

## What this means commercially

Put together, those five answers are a gate. A demonstration proves possibility; the gate proves the thing can be owned.

![Five gates between a working demo and a funded build](/blog/images/agent-readiness-gates.svg)

Which reframes how this work should be sold. A two-week readiness assessment ahead of a build is not a delay and not a consultancy invention. It is the cheapest possible way to find out whether the expensive part is worth starting — five artifacts, one page each, scored honestly. Half the projects I have seen fail would have failed inside that fortnight, for a tenth of the money and none of the reputational cost.

The build then gets easier in a way that is almost embarrassing. Every requirement in the statement of work traces back to a gate that has already been measured, so the arguments about scope become arguments about numbers.

## Where this breaks down

Two honest weaknesses.

First, there is no accepted standard for agent evaluation, so the gate is only as good as the person designing it — and it can be gamed. A team that wants to pass will pick fifty easy tasks and pass. The defence is not more rigour in the rubric; it is having the buyer's own people choose the tasks.

Second, the five questions are biased towards agents that do discrete, re-doable work. For an agent whose value is exploration — research, triage, ideation — attempts per completed task is a bad metric and a frozen eval set will punish the thing that makes it useful. In that case, the honest answer is that the gate needs a different fifth question, and pretending otherwise flatters the framework.

Still, the direction holds. The question is never whether the agent can do the thing once, in front of an audience. It is whether, six months from now, on a Tuesday, someone can show you what it did, what it cost, and what it got wrong.
