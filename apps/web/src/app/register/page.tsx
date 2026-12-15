'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus } from 'lucide-react';
import { UserRole } from '@yatri/types';
import { registerSchema } from '@yatri/validation';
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
import { apiRequest } from '@/lib/api-client';
import { useAuthStore, type AuthSessionUser } from '@/store/auth-store';

export default function RegisterPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const setSession = useAuthStore((s) => s.setSession);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.PASSENGER);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = registerSchema.safeParse({
      fullName,
      email,
      phone,
      password,
      role,
      acceptedTerms,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check registration fields');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest<{
        accessToken: string;
        refreshToken: string;
        user: AuthSessionUser;
        devOtpPreview?: string;
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setSession(data);
      pushToast({
        title: 'Account created',
        description: data.devOtpPreview
          ? `Dev OTP preview: ${data.devOtpPreview}`
          : 'Verify your OTP.',
        tone: 'success',
      });
      router.push(`/verify?target=${encodeURIComponent(phone)}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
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
            <Badge variant="violet" className="w-fit">
              Join YATRI
            </Badge>
            <CardTitle className="pt-2 text-2xl">Create Account</CardTitle>
            <CardDescription>Register as a Passenger, Captain, or Fleet Manager.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="reg-name">Full Name</Label>
                <Input
                  id="reg-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="reg-email">Email</Label>
                <Input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="reg-phone">Mobile (+91XXXXXXXXXX)</Label>
                <Input id="reg-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="reg-role">Account Role</Label>
                <Select
                  id="reg-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                >
                  <option value={UserRole.PASSENGER}>Passenger</option>
                  <option value={UserRole.DRIVER}>Driver / Captain</option>
                  <option value={UserRole.FLEET_MANAGER}>Fleet Manager</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="reg-password">Password (min 8 chars, upper/lower/digit)</Label>
                <Input
                  id="reg-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[var(--yatri-muted)]">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="accent-[#C4FA45]"
                />
                <span>
                  I agree to the{' '}
                  <Link href="/legal/terms" className="text-[#C4FA45] underline">
                    Terms
                  </Link>{' '}
                  and{' '}
                  <Link href="/legal/privacy" className="text-[#C4FA45] underline">
                    Privacy Policy
                  </Link>
                </span>
              </label>
              {error && (
                <p role="alert" className="text-xs text-[#EF4444]">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full" isLoading={loading}>
                <UserPlus className="h-4 w-4" /> Register
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
