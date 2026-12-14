import { siteContent } from '@/lib/siteContent';
import { ContactClient } from '@/components/contact/ContactClient';

export default function ContactPage() {
  return <ContactClient contact={siteContent.contact} meta={siteContent.meta} />;
}
