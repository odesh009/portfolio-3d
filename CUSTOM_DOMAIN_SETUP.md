# Custom Domain Setup Guide - omdeshmukh.com

## Current Issue
- Visiting `https://www.omdeshmukh.com/` shows old website
- Clicking contact link shows new contact page
- **Cause:** Partial DNS configuration or old site still active

---

## Solution: Complete Firebase Custom Domain Setup

### Step 1: Add Custom Domain in Firebase Console

1. Go to [Firebase Hosting Console](https://console.firebase.google.com/project/circuits-to-soil-portfolio/hosting)
2. Click on **"Add custom domain"**
3. Enter: `omdeshmukh.com`
4. Click **"Continue"**
5. Firebase will provide DNS records - **COPY THESE**

### Step 2: Configure DNS in Squarespace

#### For Root Domain (`omdeshmukh.com`):

Firebase will provide **A records** (IP addresses). Add these in Squarespace:

```
Type: A
Host: @
Value: [IP from Firebase - usually 4 different IPs]
TTL: 3600
```

Example IPs (yours may differ):
- `151.101.1.195`
- `151.101.65.195`  
- `151.101.129.195`
- `151.101.193.195`

#### For WWW Subdomain (`www.omdeshmukh.com`):

```
Type: CNAME
Host: www
Value: circuits-to-soil-portfolio.web.app
TTL: 3600
```

### Step 3: Remove Old Squarespace Site (IMPORTANT!)

If you had a Squarespace website before:

1. Go to Squarespace dashboard
2. **Disconnect the domain** from the old site
3. Or **delete the old Squarespace site** entirely
4. This prevents conflicts between old and new content

### Step 4: Wait for DNS Propagation

- **Time:** 24-48 hours (usually faster, often 1-2 hours)
- **Check status:** Use https://dnschecker.org
  - Enter: `omdeshmukh.com`
  - Should show Firebase IPs globally

### Step 5: Verify SSL Certificate

1. In Firebase Console, check custom domain status
2. Should show: ✅ **"Connected"** with SSL certificate
3. If pending: Wait for DNS propagation
4. Firebase auto-provisions SSL (free, automatic)

---

## Troubleshooting

### Issue: Still seeing old website

**Solution 1: Clear Cache**
```bash
# Chrome/Edge
Cmd+Shift+Delete → Clear browsing data → Cached images and files

# Or use Incognito mode
Cmd+Shift+N
```

**Solution 2: Flush DNS Cache**
```bash
# Mac
sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder

# Windows
ipconfig /flushdns
```

**Solution 3: Use Google DNS**
1. System Preferences → Network
2. Advanced → DNS
3. Add: `8.8.8.8` and `8.8.4.4`

### Issue: Mixed content (some pages old, some new)

**Cause:** Old Squarespace site still active

**Solution:**
1. Log into Squarespace
2. Settings → Domains
3. **Disconnect** `omdeshmukh.com`
4. Or cancel Squarespace subscription

### Issue: "Not Secure" warning

**Cause:** SSL certificate still provisioning

**Solution:**
- Wait 15-30 minutes after DNS propagation
- Firebase auto-provisions Let's Encrypt SSL
- Check Firebase Console for certificate status

### Issue: DNS records not updating

**Cause:** Squarespace DNS cache

**Solution:**
1. In Squarespace, **remove ALL old DNS records** for omdeshmukh.com
2. Add ONLY the new Firebase records
3. Save and wait 1 hour

---

## Verification Checklist

Once DNS propagates, verify:

- [ ] `http://omdeshmukh.com` → Redirects to `https://omdeshmukh.com` ✅
- [ ] `https://omdeshmukh.com` → Shows new portfolio ✅
- [ ] `https://www.omdeshmukh.com` → Shows new portfolio ✅
- [ ] SSL certificate valid (green padlock) ✅
- [ ] All pages work (home, projects, blog, contact) ✅
- [ ] Images load correctly ✅

---

## Quick Test Commands

### Check DNS Resolution
```bash
# Check A records
dig omdeshmukh.com

# Check CNAME for www
dig www.omdeshmukh.com

# Check from different DNS servers
dig @8.8.8.8 omdeshmukh.com
```

### Check SSL Certificate
```bash
# View certificate details
openssl s_client -connect omdeshmukh.com:443 -servername omdeshmukh.com
```

### Test from Different Locations
Use online tools:
- https://dnschecker.org
- https://www.whatsmydns.net
- https://www.ssllabs.com/ssltest/

---

## Expected Timeline

| Step | Time |
|------|------|
| Add custom domain in Firebase | 2 minutes |
| Update DNS in Squarespace | 5 minutes |
| DNS propagation starts | Immediate |
| DNS fully propagated | 1-48 hours |
| SSL certificate issued | 15-30 minutes after DNS |
| Site fully live | 1-2 hours typically |

---

## Current Deployment URLs

- **Firebase Default:** https://circuits-to-soil-portfolio.web.app ✅ (Always works)
- **Custom Domain:** https://omdeshmukh.com (Pending DNS)
- **WWW Subdomain:** https://www.omdeshmukh.com (Pending DNS)

---

## Support

If issues persist after 48 hours:

1. **Check Firebase Console:**
   - Hosting → Custom domains
   - Look for error messages

2. **Verify Squarespace DNS:**
   - Settings → Domains → DNS Settings
   - Ensure ONLY Firebase records exist
   - No conflicting A or CNAME records

3. **Contact Support:**
   - Firebase Support: https://firebase.google.com/support
   - Squarespace Support: https://support.squarespace.com

---

## Pro Tips

1. **Always use HTTPS:** Firebase auto-redirects HTTP to HTTPS
2. **WWW vs non-WWW:** Firebase handles both automatically
3. **Backup old site:** Export Squarespace content before disconnecting
4. **Test before switching:** Use `circuits-to-soil-portfolio.web.app` first
5. **Monitor analytics:** Check Google Analytics after switch

---

## Next Steps

1. ✅ Deploy to Firebase (DONE)
2. ⏳ Add custom domain in Firebase Console
3. ⏳ Update DNS in Squarespace
4. ⏳ Disconnect old Squarespace site
5. ⏳ Wait for DNS propagation (1-48 hours)
6. ⏳ Verify site works on omdeshmukh.com
7. ✅ Celebrate! 🎉
