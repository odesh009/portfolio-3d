import { GoogleAnalytics } from '@next/third-parties/google';

export default function Analytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  if (!gaId) {
    console.warn('Google Analytics Measurement ID not found. Set NEXT_PUBLIC_GA_MEASUREMENT_ID in .env.local');
    return null;
  }

  return <GoogleAnalytics gaId={gaId} />;
}
