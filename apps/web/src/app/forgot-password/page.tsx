'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from '@yatri/ui';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { apiRequest } from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [previewToken, setPreviewToken] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string; devResetTokenPreview?: string }>(
        '/auth/forgot-password',
        { method: 'POST', body: JSON.stringify({ email }) },
      );
      setStatus(res.message);
      if (res.devResetTokenPreview) setPreviewToken(res.devResetTokenPreview);
    } catch (err) {
      setStatus((err as Error).message);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12"
      >
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Forgot Password</CardTitle>
            <CardDescription>Request a time-limited password reset token.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="fp-email">Registered Email</Label>
                <Input
                  id="fp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full">
                Request Reset Token
              </Button>
            </form>
            {status && (
              <p role="status" className="text-xs text-[#22C55E]">
                {status}
              </p>
            )}
            {previewToken && (
              <div className="rounded-xl border border-[var(--yatri-border)] p-3 text-xs">
                <p className="font-semibold">Dev Reset Token Preview:</p>
                <p className="break-all text-[var(--yatri-muted)]">{previewToken}</p>
                <Link
                  href={`/reset-password?token=${encodeURIComponent(previewToken)}`}
                  className="mt-2 inline-block text-[#C4FA45] underline"
                >
                  Proceed to Reset Password
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
