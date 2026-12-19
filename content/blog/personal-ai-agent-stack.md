---
title: "Anatomy of a Personal AI Agent: Hermes, Claude Code, Hindsight and an Obsidian Wiki That Remembers"
date: "2026-12-07"
excerpt: "One small agent stack that had to learn to remember, told as the story of what broke and what got rebuilt."
author: "Om Deshmukh"
authorLink: "https://www.linkedin.com/in/odesh009"
tags: ["AI Agents", "Hermes", "Hindsight", "Obsidian", "Claude Code", "Infrastructure", "Memory"]
featured: true
---

At 11:52pm I asked the agent what we had settled on for the reporting service. It answered in four seconds with total confidence. The answer was wrong.

It quoted a decision we had reversed two weeks earlier. That decision was the only one still in its memory. Everything after it was gone, and nothing else had been written down.

That was the night I stopped treating agent memory as a feature. It is the actual engineering problem. What follows is the architecture that came out of it, written as the story of what broke. Almost nothing here was designed correctly the first time. Most pieces exist because the simpler version failed in a way I could reproduce.

## What I actually wanted

I wanted five things, and they pull against each other:

1. Reach me where I already am, at midnight, from a phone.
2. Remember what we decided three weeks ago without me explaining it again.
3. Change code in real repositories, safely, without me watching a terminal.
4. Cost cents a day, not dollars per conversation.
5. Stay inspectable when it goes wrong.

A short way to say all five: I wanted something with the knowledge of a brilliant colleague and the memory of an amnesiac. Knowledge is the easy part now. Memory is the hard part.

## What it actually does all week

Before the design, the job. A personal assistant is only worth its wiring if it takes real work off a real week.

Mine does six things, and none of them are clever on their own:

- **It writes the work order.** I describe a change in one messy paragraph. It turns that into a brief for a coding agent: the goal, the acceptance test, the branch to start from, and the files not to touch.
- **It reads the diff back.** When the coder is done, it looks at what changed, runs the checks, and tells me what to look at. It does not merge anything I have not seen.
- **It remembers the decisions.** Which database we picked for the reporting service. What a hosting bill actually is. Why a plan was dropped two weeks ago. This is the part that made me build the stack.
- **It keeps a knowledge base.** Notes, sources and open questions live in a wiki. The assistant files new material, lints the pages, and answers "where does this stand" from it.
- **It runs the clock.** A morning check in, dated reminders, and a weekly review that looks at what is stuck.
- **It drafts writing.** Blog posts, short posts, replies. It keeps my voice rules, and it flags the sentences that sound like a machine wrote them.

The week this replaced looked different. Two half finished side projects, a notes folder I never reopened, and a coding agent that started each session knowing nothing about the last one. The work was not the bottleneck. Remembering the work was.

One line describes the whole thing better than a feature list: it holds the plan, it hands the tools to someone else, and it never forgets a decision that took an evening to reach. Everything below is the machinery needed to make that true.

## One worker doing everything: the single counter kitchen

My first version was one process, one context window, one agent doing the whole job.

Picture a small kitchen with one counter. The same person takes the order, cooks and plates. That works for one table. It falls apart when three orders arrive at once, because the plate goes cold while you reach for the salt.

That counter is the **context window**. It is the fixed amount of text the model can see at once. Everything the agent knows in that moment has to fit on it: the conversation, the plan, the file contents it is editing, the diffs, the test output.

The failure I hit was not a crash. It was code that looked right. It compiled, it passed the two tests we happened to run, and it quietly broke a rule nobody was checking. An agent with a full counter starts making confident, plausible, wrong moves, because there is no room left to be careful.

![Animated view of the two planes: a brief goes down, a diff and test log come back up](/blog/images/control-data-plane-animated.png)

So the system split into two processes. The interesting question is not that it split. It is where the cut goes.

**The cut is a git diff.** There is a **control plane** that holds intent, judgment and my context. There is a **data plane** that holds tools, files and test output. What crosses between them is deliberately narrow:

- Downward: a task brief. The goal, the acceptance criteria, the constraints, the paths not to touch, the branch to start from. No chat history and no abandoned plans.
- Upward: a diff and the test log. Not a story about what the coder thinks it did.

A site foreman does not lay bricks. He writes the work order and inspects the finished wall. That is the control plane. The mason does not decide what the building is for. He builds to the drawing. That is the data plane. The drawing and the inspection are the cut, and both are things a person can review. A brief can be argued with before any code exists. A diff can be rejected after.

Three choices inside that cut carry most of the weight.

**A fresh worktree per task.** A **worktree** is a separate checkout of the repository on its own branch. It is a clean bench for one job. Isolation is cheaper than discipline. It makes a whole class of bugs impossible instead of merely discouraged: stale state from the last job, half finished edits, and refactors nobody asked for. The price is that the brief must stand alone. That is a feature. A task you cannot state without a conversation is usually a task that is not ready.

**The planner never edits.** A dedicated coding agent has a map of the repository, so it finds the right file before touching one. It runs the test suite inside its own loop and fixes what it broke. It outputs a diff, which can be reviewed at a glance. Give that job to the generalist and you get improvisation with a full counter.

**Delivery is boring on purpose.** The coder opens a pull request. **CI**, which is a robot that builds and tests every change, checks it. The planner reads the diff and the check results. Merging is what deploys. Nothing ships that has not been seen as a diff.

## Memory is not a desk, it is a warehouse

The second thing I got wrong was thinking memory meant putting more in the prompt.

Your context window is a desk. It is not a warehouse. Anything on the desk is gone when the day ends. Anything you leave there permanently takes up space every day, and **tokens** are that space. You pay for them on every turn. A prompt is not a database. It is the sheet of paper in front of the model right now.

So the stack keeps three layers, each with a different job:

- An injected block. About a dozen stable facts, always on the desk. Capped hard, around a thousand tokens.
- A profile. Who the user is and how he wants to be answered. It changes slowly and must never be guessed away.
- A retrieval backend. The warehouse, holding everything else. It can grow without limit and costs nothing while nobody fetches from it.

![Animated view of the three memory layers: a capped block on the desk, the profile, and a warehouse that is only read on demand](/blog/images/memory-layers-animated.png)

The warehouse is the layer people underestimate, usually because they model it as a vector index and stop thinking.

A **vector embedding** is what makes the shelves work. Text is turned into a long list of numbers, here 384 of them, that captures meaning instead of spelling. Two sentences about the same idea land close together even when they share no words. The librarian files a book by what it is about, not by its title. When you ask for something, she walks to the shelf where that kind of thing lives.

That is genuinely useful and it is not enough on its own. Meaning similarity cannot tell you that a fact was superseded, or that two facts are about the same person, or that one decision caused another. So the store is not an index. It is a small relational schema with an embedding column, and a graph next to it.

## The ledger: facts, referents, and one card per person

![Animated walk through the memory model: a fact row, four duplicate cards collapsing into one, links, a rebuilt summary, and a correction appended](/blog/images/memory-data-model-animated.png)

Read the schema as decisions, not tables.

**Facts are immutable.** A fact is a row: text, a type (something true about the world, something that happened, or a derived summary), an event date, a proof count, a 384 dimension embedding, and a validity state. You never rewrite history. A correction arrives as a new fact, and the old one is marked **invalidated** with a reason. That is how "when did I change my mind, and why" becomes a question with an answer instead of an argument.

**An entity is a referent, not a keyword.** This is where most memory systems quietly die.

Imagine a library where every person gets a name card, and the cards are filed under whatever name appeared in the text. One day you have three cards: user, Om, Om Deshmukh. Every book about that person sits on three shelves. Ask about him and you get a third of the answer, stated with confidence.

I hit exactly this, at a scale I did not expect. After a few days of conversations the store held 450 entity cards. It included file paths, ports, commit hashes and words like "business". The person I ask about most had four of them.

The fix has two halves. The cheap half is a rule at write time: a person is always named the same way, an entity is only created for something durable that facts will refer to again, and nothing that is really an address, a hash or a passing value becomes a card.

The hard half is **entity resolution**, which is deciding whether a new name means an existing card. The test has two parts. Does the name look alike? That is **trigram similarity**: break both names into overlapping three letter chunks and compare. And do they keep the same company? Facts that mention both share neighbours in the graph, and a shared neighbour is evidence that two names are one referent. That evidence is weighted by how common the neighbour is. A hub that appears next to everything votes almost nothing. A rare shared colleague votes loudly. Without that damping, the most connected entity in the store pulls every new name onto itself.

The opposite failure needs handling too: two different people with similar names. Matching on spelling alone would fuse them, and a wrong merge is worse than a duplicate. It silently gives one person's facts to another. So the gates are uneven. A new card is created on weak evidence. A merge needs proof beyond the name.

**The graph earns its keep at retrieval time.** Two facts that share no words can still be neighbours, because they mention the same people and systems. That is how a question about one project finds a decision recorded while talking about another.

**Derived facts are regenerated, never edited.** A consolidation pass reads source facts and writes a summary observation. It carries the ids of what it read. When the sources change, the summary is rebuilt. Edit the summary directly and it splits from its evidence, so the system refuses and makes you invalidate the source instead.

## Two crews: receivers and pickers

![Animated memory split: async Write Crew distills facts into cards while Read Crew picks a budgeted context shortlist](/blog/images/memory-paths-animated.png)

A warehouse has two crews that never meet. Some people take deliveries in. Others fetch things out. Memory works the same way, and treating the two as one pipeline is how you get surprised.

**On write:** a conversation turn is cut into **chunks**. They are small enough to process and whole enough to keep one message together. An extraction pass reads each chunk and fills in a fixed form: the facts, who and where and when, and the entities each fact mentions. A fixed form is not a style choice. It is a **JSON schema**, so a malformed answer is rejected instead of stored. Entities are resolved against the cards. The text is embedded locally. The fact is stored with its links. This is the only step that calls a remote model, at roughly three thousand tokens in and a few hundred out per turn, about a tenth of a cent. Summaries come later, in the background, from **consolidation**.

**On read:** the query is built from the current message plus a little recent context. Then four searches run in parallel: **vector similarity**, **keyword match**, **graph expansion** from matched entities, and raw chunk lookup. Four ranked lists come back, and now you need one.

The elegant part is **reciprocal rank fusion**, or RRF. Instead of comparing scores, which are not comparable across search methods, you compare ranks. First place in a list is worth a fixed amount, second place a little less, and so on. Add up each item's places across all lists, then sort again. It needs no model call, no normalisation, and no belief that one method's 0.83 means the same as another method's 0.83. Ask four people to rank the same photos, then average the rankings. That is RRF.

Then a **cross-encoder reranker** reads the shortlist properly. A cross-encoder looks at the query and a candidate together, instead of comparing two vectors computed separately, so it can judge real relevance. That judgment is expensive, so it only sees a capped number of candidates. That is the **candidate cap**. Reranking is the one step whose time and cost grow with the pool. A final **token cap** decides what actually reaches the model.

Two things follow, and both bit me:

- **Fusion and reranking are not the same tool.** Fusion is a consensus between cheap signals. A cross-encoder is a judgment about relevance. Switch reranking off and you have not optimised anything. You have changed the product from ranked to plausible. Both can be fair choices. You should know which one you are running.
- **Every gate fails silently.** A candidate cap that is too small drops the right answer with no error. A token cap that is too small cuts a fact in half. A reranker that fails can take down the whole retrieval, and the fallback is to inject nothing at all.

## Why Hindsight, and not Holographic

There are two honest options for this layer on a Hermes setup, and they are built on different assumptions. Holographic keeps everything in one SQLite file on the machine. Hindsight runs as a small Postgres service with a graph beside the vectors. Both store facts about a person and both can inject a block into a turn, so the choice comes down to who does the writing and what the reading needs to do.

| | Holographic | Hindsight |
|---|---|---|
| Storage | one SQLite file per profile | Postgres with the pgvector extension, in two containers |
| Who writes | the agent, through a tool call, one fact at a time | an extraction pass over the conversation, in the background |
| Search | keyword first, with word form dictionaries; embeddings optional | four arms in parallel: vector, keyword, graph expansion, raw chunks |
| Synthesis | facts and their versions | facts, a graph, plus derived summaries rebuilt from sources |
| Trust and history | explicit: trust scores, duplicate flags, fact history, as of dates | validity state only: a fact is current or invalidated |
| Footprint | no dependencies, no network by default | about 1.5 GB of RAM and a database to keep alive |
| Backup | copy one file | dump the database |

The first row is the decision. Holographic assumes the agent decides what is worth keeping and writes it deliberately. That is a good default: it is auditable, it never invents a fact during extraction, and the store stays small because nothing goes in by accident. It also means memory only exists where somebody spent a tool call. When the agent is busy solving the thing you asked for, remembering is a second job it can skip.

Hindsight assumes the opposite. Every conversation is written in the background, and a cheap model turns it into facts. Nothing needs a tool call. The cost is that the store fills with whatever the extractor thought was important, which is exactly the entity mess described above, and you have to clean up after it.

The second difference is retrieval. Holographic is strong on words: it matches word forms across a dozen languages, and it can turn on embeddings if you want search by meaning. Hindsight always searches by meaning and by keywords and by graph, then merges the four ranked lists. For a question worded differently from the note that answers it, that matters. The graph arm is what finds a fact that shares no words with the question but shares a person.

The third is synthesis. Hindsight can build a summary from a set of facts and rebuild it when the sources change. Holographic keeps the facts and their history. If you want "what do we currently know about this project", the first gives you an answer; the second gives you the material to write one.

Holographic wins on things I gave up: one file to copy, no container to keep alive, a trust score per fact, duplicate and conflict flags at write time, and full history so you can ask what you believed on a given date. Those are real features, and if the goal were a curated notebook I would pick it.

I did not want a notebook. I wanted the system to remember without being asked, from conversations that were often about something else, and I wanted questions to work when my wording did not match. That combination is what Hindsight is built for, and it is why the rest of this post is about getting its extraction and its graph under control.

## The smoke alarm with no battery

Writing is asynchronous, so a fact saved on this turn may not be visible to this turn's retrieval. That is not a bug. It is what asynchronous means.

The tempting fix is to make retrieval wait for the write. That fix is how the system spent an evening remembering nothing.

![Animated failure chain: a dead component, a prefetch still waiting, an expired wait, and a result dropped in silence](/blog/images/failure-chain-animated.png)

A component that failed to start. A prefetch step that still waited for the previous turn's write. A bounded wait that expired. And a result that was dropped, logged at a level nobody reads.

Every link in that chain is reasonable. Put together, it is a system that answers in milliseconds, reports no errors and remembers nothing. It is a smoke alarm with no battery in it. It looks exactly like a smoke alarm.

The lesson is bigger than memory. Any wait on state that lands later needs a visible failure state. A timeout must never be the thing that decides to skip work in silence. A crash gets fixed. A silent drop gets shipped.

## The backpack problem

![Animated token budget: a 3,444 token block cut back to 1,046 tokens by a hard cap](/blog/images/context-budget-animated.png)

Here is what happens when you treat the desk as a warehouse.

The injected block had no limit, so it grew. It reached 12,399 characters, about 3,444 tokens, for a four character message. Fifty odd near duplicate facts, most of them plumbing, telling the same directory in three different ways.

Every turn is a hike, and the injected block is what you carry. Carrying seventy times what you need does not make you stronger. It makes you slow, tired, and unable to pick anything else up on the way. A block that large is not just expensive. It is noise. When everything is highlighted, nothing stands out, and the model recites a bind mount instead of answering the question.

Capping the retrieved part at about seven hundred tokens, with the cap as a hard ceiling, brought the whole block to 3,764 characters, about 1,046 tokens. It now carries identity and active projects instead of duplicate plumbing.

The rule underneath: retrieval decides what the model sees. Accumulation must never decide it. A memory system with no budget is a system where the loudest fact wins.

## The experiment I got wrong

Recall took about 7.5 seconds. I switched off the cross-encoder reranker and recall fell to 0.21 to 0.25 seconds, a speedup of about 30 times. I almost published that as a finding.

It was not a clean test. Three other things changed: a cold model load, CPU contention from a consolidation job running at the same time, and a restart in between. The honest conclusion is not that the reranker is too slow. It is that I had one observation, three confounds and no control. With reranking off, ranking falls back to fusion order over about a hundred candidates. It is fast, and nothing judges relevance.

The habit this forced is now standard here. Change one variable. Hold the machine state. Report the confound in the same breath as the number. A number without an experimental condition is a rumour.

## The blueprint, not the inventory

Retrieval answers "what did we say about X". It is bad at "what is the complete, current state of X", because retrieval returns fragments ranked by similarity, and completeness is not a similarity property.

A warehouse can tell you every box that mentions a word. It cannot tell you the floor plan.

That gap is filled by a wiki kept in Obsidian. It is a knowledge base with a schema, split into sources, entities, concepts, topics, analyses and meta. It is linted the way code is linted.

**Why a wiki when retrieval exists?** Because they solve different problems. Retrieval works out an answer from chunks every time. That is fine for "what does the documentation say about X". It is hopeless for "did we settle on Postgres or DynamoDB for the reporting service, and when did the decision change". Reconciling five statements made on four dates, two of which replaced the others, is not a similarity search. A page can hold that reconciliation. A cross link can show why it changed.

The value is not the prose, since a model can write prose. It is the structure: links that show what relates to what, a log that shows what changed and when, and a list of open questions that refuses to quietly pick a winner.

**Sources are immutable, and that is enforced.** Every claim in the wiki traces back to a raw source that is never rewritten. The alternative is a model quietly cleaning up its own source material, which destroys the record of where a belief came from. When the wiki and reality disagree later, the original tells you which one drifted.

**Lint is what makes it a system.** Broken links, orphan pages, a stale index, missing frontmatter, duplicate names and old pages all fail the check. Without it a wiki rots quietly. Pages get added but never linked. Numbers drift. You end up with fifty nine pages and an index that advertises fifty two. Lint is the difference between a folder and a set of rules.

**Why files and not a database?** Because this layer is for human reading too. Markdown can be read, searched, compared and will still open in twenty years. A database would be more efficient and completely opaque, and the point of the blueprint is that I can still think in it.

## Recipe cards

A **skill** is a document that says how to do a thing here. It holds the order of operations, the traps, and the rules that took an evening to learn. There are several dozen of them in this setup.

The useful split is this: memory stores what is true, skills store how to do. "The knowledge base is a wiki under git" is memory. "Read the schema contract first, run lint before saying a page is done, and never write a file half way because the sync layer watches modification times" is a skill.

Skills load only when the task needs them, which is the whole point. Instructions parked in always on memory spend the token budget on jobs that are not happening. In a skill they cost nothing until the task appears, and then they arrive complete, with the scars attached.

## The night watchman

The heartbeat is three jobs. A nightly pass ingests new sources and fixes lint. A morning check in reads the open questions. Dated reminders fire when they are due.

Two choices matter more than the schedule itself.

**Gate on output, not on the clock.** The nightly job starts with a cheap check that lists unprocessed sources and current lint problems. If that output is byte for byte identical to the last run, the job never wakes the model. A night watchman who reads the door list before waking the house is worth keeping. One who wakes everybody every night is a problem. An agent that runs "just in case" spends real money doing nothing.

**A timezone is part of the schedule.** A scheduled job pins the zone it was created in. Change the host zone and the old jobs keep firing at the old wall clock time in silence. The check in arrives an hour late forever and nothing logs an error.

## The honesty section: what is still fragile

A write up that only lists wins is advertising.

- **The graph is only as good as extraction.** A fact whose entities were missed or mistyped cannot be reached by graph expansion, and the failure hides because retrieval still returns something. Every improvement to retrieval so far has been smaller than the improvement to extraction.
- **Entity resolution is a judgment call with no test set.** Duplicate cards split the graph. Eager merging corrupts it. The thresholds are tuned on one store of a few hundred facts, which is not a sample.
- **The reranker question is open.** Fast and unranked is a different product from slow and judged, and I do not know which is better without a relevance set.
- **Retrieval has no evaluation set.** Every claim about memory quality above is an anecdote. The right next step is twenty labelled queries, each with a known answer and a known source, so ranking changes can be measured instead of guessed.
- **Local embeddings are a fixed bet.** 384 dimensions from a small 33 million parameter model is fair at personal scale. It will not hold at ten times the corpus.

## What this actually cost

- Hosting: $80 a year, about $6.70 a month
- Model usage across planner, coder and extraction: $3 to $8 a month
- Embeddings: $0, local
- Reranking: $0, local cross-encoder, currently off
- Storage and site hosting: included

Call it under $15 a month for a system that plans, writes code, remembers, maintains a knowledge base and messages you without being asked.

## What I would tell someone building this

Five rules that survived contact with reality:

1. **Split planning from execution at a process boundary, not in a prompt.** Two workers with a written work order between them beat one worker with a careful reminder.
2. **Treat memory as a schema, not a vector index.** Facts, referents, links and derivations. The graph is what makes retrieval work when the words do not match, and entity resolution is where quality lives.
3. **Cap what reaches the model, and make the cap a hard ceiling.** Unbounded injection hurts quality and cost at the same time, and you cannot see it until you count tokens.
4. **Make every wait fail loudly.** Silent timeouts on state that lands later produce systems that look healthy and do nothing.
5. **Put facts in retrieval, procedures in files, and current state in a wiki.** Three different storage problems. Mixing them up is why most personal agents feel forgetful.

The stack is not finished. It is running, it can be inspected, and every piece of it earns its place by replacing something that broke.
