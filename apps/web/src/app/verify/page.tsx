'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  useToast,
} from '@yatri/ui';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { apiRequest } from '@/lib/api-client';

export default function VerifyOtpPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [target, setTarget] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({
          target,
          channel: target.includes('@') ? 'EMAIL' : 'PHONE',
          otp,
        }),
      });
      pushToast({ title: 'OTP verified', tone: 'success' });
      router.push('/dashboard');
    } catch (err) {
      setError((err as Error).message);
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
            <CardTitle>Verify OTP</CardTitle>
            <CardDescription>
              Enter the verification code sent to your email or phone.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="otp-target">Phone or Email</Label>
                <Input
                  id="otp-target"
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="otp-code">4–6 Digit Code</Label>
                <Input
                  id="otp-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                />
              </div>
              {error && (
                <p role="alert" className="text-xs text-[#EF4444]">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full">
                Verify Account
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
