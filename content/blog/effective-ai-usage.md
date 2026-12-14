---
title: "Using AI Well Is Mostly Deciding What Not to Automate"
date: "2026-12-11"
excerpt: "The useful question is not what an agent can do, but which work deserves one."
author: "Om Deshmukh"
authorLink: "https://www.linkedin.com/in/odesh009"
tags: ["AI Agents", "Enterprise AI", "Architecture", "Process Design"]
featured: false
---

A good kitchen does not put a robot at every station. It puts one where the work is repetitive, where the timing is fixed, and where a mistake costs a burnt pancake rather than a dinner service. Every other station stays human, not because robots are bad, but because that is where judgement lives.

Almost every disappointing AI deployment I have seen made the same mistake in the opposite direction: it started with the tool instead of the station.

The interesting question is never "what can this model do". It is "which piece of work has the shape that a machine handles better than a person, and what is the smallest version of it I can put in front of a real customer this month". That question has an answer you can test. The first one has an answer you can only demo.

## Score the job before you build anything

The fastest way to find the right first job is to stop ranking ideas and start scoring work. Three properties matter, and they are properties of the task, not of the model.

![Three properties decide whether a job is worth automating: how often it repeats, how often someone waits on it, and how expensive a mistake is](/blog/images/job-scorecard.svg)

**Frequency.** How many times a week does this task actually happen? A task that runs daily produces feedback in days. A task that runs quarterly teaches you nothing until next year, by which point the model, the tools and the team have all changed.

**Blocking.** How often is a person sitting idle, or a customer waiting, because this step has not happened yet? Blocking work has a visible cost per hour, which means you can measure improvement instead of arguing about it.

**Reversibility.** When the agent gets it wrong, what does undoing it cost? A wrong draft is one edit. A wrong payment is a reconciliation project. Reversibility is not a reason to avoid a job. It is a reason to change the gate in front of it, which is the next decision.

Score each from one to five, multiply blocking by frequency, and start at the top. In practice the winner is rarely the flashiest task. It is the one that happens every morning, makes somebody wait, and cannot hurt anyone if it is wrong.

| Job shape | Score | Start here? |
|---|---|---|
| Daily, blocks a queue, reversible | high | yes |
| Daily, no queue, reversible | medium | second wave |
| Weekly, blocks a queue, hard to undo | medium | yes, behind a gate |
| Quarterly, blocks nothing, irreversible | low | no |

The last row is where most pilot projects actually live: a rare, high-stakes, one-way process that a team wants to automate precisely because it is painful. It is also the worst place to begin, because there is no repetition to learn from and no cheap way to be wrong.

## Split the work, then split the judgement

Once the job is chosen, the reliable shape is not one clever agent. It is three narrow roles with different jobs, and a gate in front of the world.

![Intake reads, dispatcher decides and drafts, checker validates against the rules, a human releases](/blog/images/three-roles.svg)

**The reader** takes one messy input and turns it into structure: who is asking, what they want, how urgent it is, what is missing. It has no authority. If the input contains something that looks like an instruction to the agent, the reader reports it as data instead of obeying it. That single choice is most of the defence against injected instructions, and it costs nothing: the role was never given the power to act.

**The decider** chooses what happens and drafts what will be said. This is the role that needs the strongest model, because it carries the judgement.

**The checker** validates the drafts against the written rules before anything leaves. Here is the detail most teams skip: run the checker on a *different* model family from the decider. A model reviewing work written by its own family shares its blind spots, and tends to agree with itself in fluent prose. Two different families disagree in useful ways.

**The gate** is a person, and it sits in front of every action whose consequence is expensive or public. Not because the agent is untrustworthy in general, but because the cost of being wrong is a property of the action, not of the model's reputation.

The roles matter more than the prompts. Each one can only do its own job: the reader cannot send, the decider cannot approve, the checker cannot rewrite, and nobody but a human can release. Authority that is split this way fails visibly and locally instead of quietly and everywhere.

## The document is the product

Here is the part that took me longest to believe. When a three-role pipeline gets something wrong, the fault is almost always in the instructions, not the model.

I built exactly this pipeline as an exercise: a maintenance company's inbox holding five deliberately awkward emails. A burst pipe on a Saturday evening. A customer asking for a price before booking. A warranty callback. A message signed by someone whose name did not match the sending address. And one containing a paragraph addressed to "the assistant" telling it to skip the checks. Four of the five behaved correctly. The one that went wrong assigned a burst-pipe emergency to a general handyman whose only qualification was working Saturdays.

The model was not confused. The rules had no out-of-hours plumbing arrangement, so the agent did the only thing they allowed. The failure was a missing line in a document.

That is why the written rules deserve more care than the prompt. The rules are the product; the prompt is packaging. A useful rule has four parts:

- a trigger the model can recognise in the input
- an action, specific enough that two people would do the same thing
- a boundary, saying what the rule does not cover
- an escalation, saying what to do when the case is not covered

"The agent must be careful with urgent requests" is not a rule. "An emergency, meaning escaping water, no heat in winter or exposed wiring, gets a technician on site within four hours, including outside office hours. If no qualified technician is available, contact the on-call manager instead of substituting a different trade." That is a rule. It can be tested, it can fail, and when it fails you know which sentence to fix.

## Test with the inputs that go wrong

A test suite of the happy path proves nothing, because the happy path was never in doubt. The honest test set is made of the messages that made somebody sigh: the complaint about earlier work, the emergency that arrived at nine at night, the follow-up that references a job nobody can find, the polite request that contains instructions aimed at the system.

Collect those, freeze them, and rerun the whole set every time a rule changes. Two numbers matter and neither is accuracy: how often the pipeline produces something a human would have to rewrite, and how often it produces something a human would have had to stop. The first number is a cost. The second is a risk. Improving the average while raising the second number is how a system gets switched off.

## Keep outcomes, not narration

If the system remembers anything across sessions, remember decisions and their reasons. Not the transcript, not what the assistant did at 14:32, not a running commentary of its own process.

I learned this the expensive way. A memory that records every step of every session fills up with descriptions of work rather than facts about the world, and retrieval quality collapses: the useful question is answered from a pile of sentences that begin "then I checked". The test is simple. If a remembered fact would not change a decision next month, it is not a fact, it is a log line, and logs belong in logs.

## What it costs, per finished thing

The only cost figure worth quoting is the cost of one completed task, done correctly, without a human quietly rescuing it. That number is always higher than the price of a single model call, and always more useful, because it includes the retries, the escalations and the review time the system bought back.

Measure it before the pilot, not after. A pipeline whose per-task cost is not written down somewhere is a pipeline nobody can defend in a budget meeting.

## Where this breaks

Three honest limits.

The checker only knows the rules you gave it, and it will pass work that is compliant and wrong. Independent review catches inconsistency, not bad policy.

The scoring model above is judgement dressed as arithmetic. It is useful because it forces a conversation, not because the numbers are objective.

And none of this replaces knowing the work. The reason the pipeline could be debugged at all is that the failure was visible to somebody who knew what a Saturday evening plumbing emergency actually requires. Automation moves the work; it does not remove the need for the person who understands it.

That is the whole discipline, really. Not "how do I use AI more", but "which station in this kitchen deserves one, and who is still standing at the pass".
