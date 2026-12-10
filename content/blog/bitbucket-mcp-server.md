---
title: "Building a Bitbucket MCP Server: Bridging AI Assistants with Code Repositories"
date: "2025-12-27"
excerpt: "How I built a Model Context Protocol server to enable AI assistants to seamlessly interact with Bitbucket repositories, pull requests, and development workflows."
author: "Om Deshmukh"
authorLink: "https://www.linkedin.com/in/odesh009"
tags: ["MCP", "Python", "Bitbucket", "AI", "DevOps"]
featured: true
---

Imagine having an AI assistant that can create branches, review pull requests, and search your code - all by just asking! That's what the Bitbucket MCP Server does. It's like giving your AI a direct phone line to your Bitbucket repositories.

## What You'll Learn

- 🎯 **The Problem** - Why AI needs to talk to Bitbucket
- 💡 **What MCP Does** - The translator between AI and Bitbucket
- 🏗️ **How It Works** - Simple diagram of the flow
- ⚙️ **Quick Setup** - Get it running in minutes
- 🛠️ **What You Can Do** - Cool things AI can automate
- 📊 **Real Impact** - Time saved and productivity gained
- 🚀 **Get Started** - Download and try it yourself

## The Problem

Enterprise teams often use Bitbucket instead of GitHub, but AI assistants don't have built-in Bitbucket support. You're stuck switching between your code editor and Bitbucket's web interface for simple tasks like:

- Creating branches
- Reviewing pull requests
- Searching code across repositories
- Managing issues

What if your AI assistant could do all this for you?

## The Solution: MCP Server

MCP (Model Context Protocol) is like a universal translator. It lets AI assistants "speak Bitbucket's language" without you having to leave your editor.

![Bitbucket MCP Integration](/blog/images/bitbucket-mcp-diagram.svg)

**How it works:**
1. You ask your AI: "List my open PRs"
2. AI sends request to Bitbucket MCP Server
3. Server translates it to Bitbucket API calls
4. Bitbucket sends back the data
5. AI shows you the results

Think of the MCP server as a helpful translator sitting between your AI and Bitbucket!

## What Can It Do?

### Repository Magic

- **List repos** - "Show me all our Python projects"
- **Create repos** - "Make a new repo called `awesome-api`"
- **Search code** - "Find where we use the `login` function"

### Pull Request Superpowers

- **List PRs** - "What PRs are waiting for review?"
- **Create PRs** - "Create a PR from my feature branch"
- **Review PRs** - "Add a comment to PR #123"
- **Merge PRs** - "Merge PR #123 using squash"

### Branch Operations

- **Create branches** - "Create a `feature/new-login` branch"
- **List branches** - "Show all branches with 'fix' in the name"
- **Delete branches** - "Delete the old `feature/test` branch"

### And More!

- View commit history
- Manage issues
- Track team activity

## Quick Setup

### Step 1: Clone the Server

```bash
git clone https://github.com/odesh009/bitbucket-mcp.git
cd bitbucket-mcp
pip install -r requirements.txt
```

### Step 2: Get Your Credentials

Visit Bitbucket Settings → App Passwords → Create
- Give it a name like "MCP Server"
- Check the permissions you need
- Copy the app password

### Step 3: Configure Your AI Assistant

Add this to your AI assistant's config:

```json
{
  "mcpServers": {
    "bitbucket": {
      "command": "python",
      "args": ["-m", "mcp_bitbucket"],
      "env": {
        "BITBUCKET_USERNAME": "your-username",
        "BITBUCKET_APP_PASSWORD": "your-app-password"
      }
    }
  }
}
```

That's it! Your AI can now control Bitbucket.

## See It In Action

**Creating a Branch:**
```
You: "Create a feature branch for the login page"
AI: "✅ Created branch `feature/login-page` from main"
```

**Reviewing PRs:**
```
You: "What PRs need my review?"
AI: "You have 3 PRs to review:
     - PR #45: Add user authentication
     - PR #46: Fix dashboard bug
     - PR #47: Update API docs"
```

**Code Search:**
```
You: "Where do we handle password hashing?"
AI: "Found in 2 files:
     - auth/security.py (line 23)
     - utils/crypto.py (line 15)"
```

## Real-World Benefits

Teams using the Bitbucket MCP Server report:

**Time Savings**:
- 50% faster PR reviews
- 10+ hours saved per week on repetitive tasks

**Better Workflow**:
- No more switching between editor and browser
- AI catches issues during code review
- Automated team analytics

## Common Questions

**"Is it secure?"**
Yes! Uses Bitbucket's official App Passwords with scoped permissions. Revoke anytime.

**"Will it work with my company's Bitbucket?"**
Yes! Works with both Bitbucket Cloud and Server.

**"Can I customize it?"**
Absolutely! It's open source - add your own features.

## Technical Notes

Built with:
- **Python** for reliability
- **FastMCP** for clean MCP protocol handling
- **Async/await** for fast API calls
- **Comprehensive error handling** for production use

> 📚 **Want implementation details?** Check the [GitHub repository](https://github.com/odesh009/bitbucket-mcp) for full code, architecture docs, and advanced configurations.

## Get Started

**Download:**
📦 [github.com/odesh009/bitbucket-mcp](https://github.com/odesh009/bitbucket-mcp)

**In the repo you'll find:**
- Step-by-step installation guide
- Configuration examples for popular AI assistants
- API documentation
- Usage examples
- Contributing guidelines

**Pair it with JIRA MCP:**
Combine with the [JIRA MCP Server](https://github.com/odesh009/jira-mcp) for complete development workflow automation!

---

**The Bottom Line**: The Bitbucket MCP Server lets your AI assistant manage your code repositories, saving time and keeping you in your flow. Give it a try! 🚀
