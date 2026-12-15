'use client';

import { useState, type FormEvent } from 'react';
import { Mail, Send } from 'lucide-react';
import { YATRI_BRAND } from '@yatri/config';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  useToast,
} from '@yatri/ui';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export default function ContactPage() {
  const { pushToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('RIDE_SUPPORT');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !email.includes('@') || message.trim().length < 10) {
      setError('Please enter your name, a valid email, and a message of at least 10 characters.');
      return;
    }
    setError('');
    setSubmitted(true);
    pushToast({
      title: 'Inquiry recorded',
      description: 'Our support desk team will follow up via your registered email.',
      tone: 'success',
    });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-4 py-12 sm:px-6"
      >
        <div className="space-y-2">
          <Badge variant="lime">Support &amp; Inquiries</Badge>
          <h1 className="font-display text-4xl font-bold tracking-tight">Contact YATRI</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Reach our operations desk at{' '}
            <strong className="text-[var(--yatri-fg)]">{YATRI_BRAND.supportEmail}</strong> or send a
            structured inquiry below.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-[#C4FA45]" /> Send a Message
            </CardTitle>
            <CardDescription>
              Registered passengers and captains can also manage live tickets in their dashboards.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {submitted ? (
              <div
                role="status"
                className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/10 p-4 text-sm"
              >
                Thank you, <strong>{name}</strong>. Your inquiry under <strong>{topic}</strong> has
                been logged.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="contact-name">Full Name</Label>
                    <Input
                      id="contact-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Sharma"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="contact-email">Email</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="contact-topic">Topic</Label>
                  <Select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  >
                    <option value="RIDE_SUPPORT">Ride or Fare Inquiry</option>
                    <option value="CAPTAIN_ONBOARDING">Captain Onboarding</option>
                    <option value="CAMPUS_PARTNERSHIP">Campus / University Partnership</option>
                    <option value="FLEET_PARTNER">Fleet Partner Inquiry</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="contact-message">Message</Label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your question or ride reference..."
                    className="w-full rounded-xl border border-[var(--yatri-border)] bg-[var(--yatri-surface-elevated)] p-3 text-sm text-[var(--yatri-fg)] placeholder:text-[var(--yatri-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4FA45]"
                  />
                </div>
                {error && (
                  <p role="alert" className="text-xs text-[#EF4444]">
                    {error}
                  </p>
                )}
                <Button type="submit">
                  <Send className="h-4 w-4" /> Submit Inquiry
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
