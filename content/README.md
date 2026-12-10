# Content Management Guide

This portfolio uses a markdown-based content management system. All content is stored in files and deployed with your site.

## Adding Blog Posts

### 1. Create a Markdown File

Create a new `.md` file in `/content/blog/` with a URL-friendly filename:

```bash
content/blog/my-new-post.md
```

### 2. Add Frontmatter

Every blog post must start with frontmatter (metadata) between `---` markers:

```markdown
---
title: "Your Post Title"
date: "2024-01-15"
excerpt: "A brief summary of your post (1-2 sentences)"
author: "Om Deshmukh"
tags: ["AgriTech", "Cloud", "AI"]
featured: true
---

# Your content starts here...
```

### 3. Write Content

After the frontmatter, write your content in markdown:

```markdown
## Heading 2

Regular paragraph text with **bold** and *italic*.

- Bullet point 1
- Bullet point 2

### Heading 3

More content here...

\```javascript
// Code blocks supported
const example = "Hello World";
\```
```

### 4. Deploy

After creating or editing a blog post:

1. Commit your changes: `git add content/blog/my-new-post.md`
2. Push to GitHub: `git push`
3. Deploy to Firebase: `npm run build && firebase deploy`

## Managing Projects

Projects are stored in `/content/projects/projects.json`.

### Adding a Project

Edit `content/projects/projects.json` and add a new object to the array:

```json
{
  "id": "7",
  "title": "My New Project",
  "description": "Brief description of what this project does",
  "category": "it",
  "technologies": ["React", "Node.js", "AWS"],
  "featured": false
}
```

### Project Categories

- `"it"` - Technology/IT projects (blue theme)
- `"agriculture"` - Farming/AgriTech projects (green theme)
- `"hybrid"` - Projects combining both (purple theme)

### Featured Projects

Set `"featured": true` to display the project prominently.

## File Structure

```
chapter-portfolio/
├── content/
│   ├── blog/
│   │   ├── future-of-agritech.md
│   │   ├── scalable-cloud-architecture.md
│   │   └── your-new-post.md
│   └── projects/
│       └── projects.json
├── src/
│   └── lib/
│       ├── markdown.ts  (blog parsing utilities)
│       └── projects.ts  (project utilities)
└── ...
```

## Deployment Workflow

### Option 1: Manual Deployment

```bash
# 1. Make your content changes
# 2. Build the site
npm run build

# 3. Deploy to Firebase
firebase deploy
```

### Option 2: Automated with GitHub Actions (Recommended)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Firebase

on:
  push:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm install
      - run: npm run build
      - uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '${{ secrets.GITHUB_TOKEN }}'
          firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT }}'
          channelId: live
```

Now every push to `main` automatically deploys your site!

## Tips

### Blog Post Slugs

The filename becomes the URL slug:
- `future-of-agritech.md` → `/blog/future-of-agritech`
- Use lowercase and hyphens
- Keep it short and descriptive

### Read Time

Read time is automatically calculated based on word count (200 words per minute).

### Tags

Use consistent tag names across posts for better organization:
- "AgriTech" not "agritech" or "Agri-Tech"
- "Cloud" not "cloud computing"
- "AI" not "Artificial Intelligence"

### Images

Images are fully supported in blog posts!

**Step 1: Add images to the public directory**

```bash
public/
  └── images/
      └── blog/
          ├── my-screenshot.png
          ├── diagram.jpg
          └── photo.webp
```

**Step 2: Reference in markdown**

```markdown
![Alt text describing the image](/images/blog/my-screenshot.png)
```

**Example in a blog post:**

```markdown
---
title: "My Blog Post"
date: "2024-01-20"
excerpt: "A post with images"
author: "Om Deshmukh"
tags: ["Tutorial"]
featured: false
---

# My Blog Post

Here's a screenshot of the dashboard:

![Dashboard showing user analytics](/images/blog/dashboard.png)

The image will be automatically styled with rounded corners and shadows!
```

**Image Best Practices:**

- Use descriptive alt text for accessibility
- Optimize images before uploading (use WebP format for best compression)
- Recommended max width: 1200px
- Place images in `/public/images/blog/` directory
- Use lowercase filenames with hyphens: `my-image.png` not `My Image.png`

**Supported formats:** PNG, JPG, JPEG, WebP, GIF, SVG

## Troubleshooting

### "Post not found" error

- Check that the markdown file exists in `/content/blog/`
- Verify the frontmatter is properly formatted
- Ensure there are no syntax errors in the markdown

### Projects not showing

- Verify `projects.json` is valid JSON
- Check that category is one of: "it", "agriculture", or "hybrid"
- Ensure all required fields are present

### Build errors

Run `npm run build` locally to see detailed error messages before deploying.

## Need Help?

This system is completely free and runs on:
- ✅ Next.js static generation
- ✅ Markdown files (no database needed)
- ✅ Firebase Hosting (free tier)
- ✅ GitHub for version control

No ongoing costs, ever!
