'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, ShieldCheck } from 'lucide-react';
import { UserRole } from '@yatri/types';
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
  useToast,
} from '@yatri/ui';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { apiRequest } from '@/lib/api-client';
import { getRoleLandingRoute, useAuthStore, type AuthSessionUser } from '@/store/auth-store';

export default function LoginPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const setSession = useAuthStore((s) => s.setSession);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const isEmail = identifier.includes('@');
      const payload = isEmail
        ? { email: identifier.trim(), password }
        : { phone: identifier.trim(), password };
      const data = await apiRequest<{
        accessToken: string;
        refreshToken: string;
        user: AuthSessionUser;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSession(data);
      pushToast({ title: `Welcome back, ${data.user.fullName}`, tone: 'success' });
      const target = getRoleLandingRoute(data.user.role);
      if (target.startsWith('http')) {
        window.location.href = target;
      } else {
        router.push(target);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleLocalDemoLogin = (role: UserRole) => {
    const demoUser: AuthSessionUser = {
      id: `demo_${role.toLowerCase()}`,
      email: `${role.toLowerCase()}@yatri.local`,
      phone: '+919800000001',
      fullName: `Demo ${role.replace('_', ' ')}`,
      role,
      isEmailVerified: true,
      isPhoneVerified: true,
    };
    setSession({
      user: demoUser,
      accessToken: 'demo-local-session-token',
      refreshToken: 'demo-local-refresh-token',
    });
    pushToast({
      title: 'Local Demo Session Active',
      description: `Signed in as ${demoUser.fullName} (offline demo mode).`,
      tone: 'info',
    });
    const target = getRoleLandingRoute(role);
    if (target.startsWith('/')) {
      router.push(target);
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
            <Badge variant="lime" className="w-fit">
              Secure Sign In
            </Badge>
            <CardTitle className="pt-2 text-2xl">Login to YATRI</CardTitle>
            <CardDescription>
              Use your registered email or mobile number and password.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="login-identifier">Email or Mobile (+91...)</Label>
                <Input
                  id="login-identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="passenger@yatri.local"
                  required
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password">Password</Label>
                  <Link href="/forgot-password" className="text-xs text-[#C4FA45] hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              {error && (
                <p role="alert" className="text-xs text-[#EF4444]">
                  {error}
                </p>
              )}
              <Button type="submit" className="w-full" isLoading={loading}>
                <LogIn className="h-4 w-4" /> Sign In
              </Button>
            </form>

            {process.env.NEXT_PUBLIC_DEMO_MODE !== 'false' && (
              <div className="space-y-2 rounded-xl border border-[var(--yatri-border)] bg-[var(--yatri-surface-elevated)] p-3 text-xs">
                <p className="flex items-center gap-1.5 font-semibold text-[#C4FA45]">
                  <ShieldCheck className="h-4 w-4" /> Offline Demo Preview Sessions
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleLocalDemoLogin(UserRole.PASSENGER)}
                  >
                    Passenger Demo
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleLocalDemoLogin(UserRole.SUPPORT_AGENT)}
                  >
                    Support Agent Demo
                  </Button>
                </div>
              </div>
            )}

            <p className="text-center text-xs text-[var(--yatri-muted)]">
              New to YATRI?{' '}
              <Link href="/register" className="text-[#C4FA45] hover:underline">
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
