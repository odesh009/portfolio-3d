# Google Analytics Setup Guide

## Step 1: Create Google Analytics 4 Property

1. Go to [Google Analytics](https://analytics.google.com)
2. Click **Admin** (gear icon in bottom left)
3. Click **Create Property**
4. Fill in:
   - Property name: "Circuits to Soil Portfolio"
   - Time zone: Your timezone
   - Currency: Your currency
5. Click **Next**
6. Fill in business details and click **Create**
7. Accept the Terms of Service

## Step 2: Set Up Data Stream

1. Click **Web** under "Choose a platform"
2. Enter:
   - Website URL: Your deployed URL (e.g., `https://your-site.web.app`)
   - Stream name: "Portfolio Website"
3. Click **Create stream**
4. **Copy your Measurement ID** (format: `G-XXXXXXXXXX`)

## Step 3: Add Measurement ID to Your Project

Create a `.env.local` file in the project root:

```bash
# .env.local
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

Replace `G-XXXXXXXXXX` with your actual Measurement ID.

## Step 4: Test Locally

1. Restart your dev server:
   ```bash
   npm run dev
   ```

2. Visit `http://localhost:3000`

3. Check browser console - you should NOT see the warning:
   ```
   Google Analytics Measurement ID not found
   ```

4. In Google Analytics, go to **Reports** → **Realtime**
   - You should see your visit appear within 30 seconds

## Step 5: Deploy

```bash
npm run build
firebase deploy
```

## What Gets Tracked

Google Analytics will automatically track:

- ✅ **Page views** - Every page visit
- ✅ **User sessions** - How long users stay
- ✅ **Traffic sources** - Where visitors come from
- ✅ **Device types** - Desktop, mobile, tablet
- ✅ **Geographic location** - Country, city
- ✅ **User engagement** - Scroll depth, time on page

## Viewing Analytics

1. Go to [Google Analytics](https://analytics.google.com)
2. Select your property
3. View reports:
   - **Realtime** - See current visitors
   - **Reports** → **Life cycle** → **Acquisition** - Traffic sources
   - **Reports** → **Life cycle** → **Engagement** - Page views, events
   - **Reports** → **User** → **Demographics** - Age, gender, location

## Privacy & GDPR Compliance

The implementation:
- ✅ Uses Google's official Next.js integration
- ✅ Respects Do Not Track settings
- ✅ No personal data collected without consent
- ⚠️ Consider adding a cookie consent banner for EU visitors

## Troubleshooting

### Not seeing data in Google Analytics?

1. **Check Measurement ID**
   - Verify it's in `.env.local`
   - Format should be `G-XXXXXXXXXX`
   - Restart dev server after adding

2. **Check browser console**
   - Should NOT see GA warning
   - Look for GA network requests in DevTools

3. **Check Realtime reports**
   - Data appears within 30 seconds
   - Standard reports take 24-48 hours

### Data showing in Realtime but not in Reports?

- Standard reports have a 24-48 hour delay
- Realtime shows immediate data
- Be patient for historical reports

## Advanced: Custom Events (Optional)

To track custom events (button clicks, form submissions, etc.):

```typescript
// Example: Track blog post reads
declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
  }
}

// In your component
const trackBlogRead = (postTitle: string) => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', 'blog_post_read', {
      post_title: postTitle,
    });
  }
};
```

## Security Notes

- ✅ `.env.local` is gitignored (not committed to repo)
- ✅ Measurement ID is public (safe to expose)
- ✅ No sensitive data in analytics
- ✅ Uses official Google integration

## Next Steps

1. Get your Measurement ID from Google Analytics
2. Add it to `.env.local`
3. Test locally
4. Deploy to production
5. Monitor your analytics dashboard!
