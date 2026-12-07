import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { homeRouteFor, resolveConsoleUser, type AuthAdapter } from '@store-app/auth';
import { Store } from 'lucide-react';

import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@store-app/ui';

export function LoginPage({ auth }: { auth: AuthAdapter }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Hands off to Keycloak's registration form.
   *
   * <p>Where the new account should land afterwards. `/shop` rather than `/`, because the app
   * shell reads the profile and forwards an unfinished owner to the wizard on its own -- routing
   * to `/` here would duplicate that decision in a second place, and the two would eventually
   * disagree.
   */
  async function startRegistration() {
    setBusy(true);
    setError(null);
    try {
      await auth.register('/shop');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? `Could not reach the sign-up page: ${cause.message}`
          : 'Could not reach the sign-up page.',
      );
      setBusy(false);
    }
  }

  useEffect(() => {
    void auth.init().then((authenticated) => {
      if (authenticated) {
        navigate(homeRouteFor(resolveConsoleUser(auth.getSession())), { replace: true });
      }
    });
  }, [auth, navigate]);

  async function signIn() {
    setBusy(true);
    setError(null);
    try {
      await auth.login(window.location.origin + '/');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not reach Keycloak. Check the console client exists and allows this origin.',
      );
      setBusy(false);
    }
  }

  return (
    <div className="console-shell console-canvas flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-[430px]">
        <div className="mb-6 flex items-center gap-3">
          <span className="console-brand-mark grid size-10 shrink-0 place-items-center rounded-[12px] text-white">
            <Store className="size-5" aria-hidden />
          </span>
          <div>
            <p className="font-heading text-lg font-semibold tracking-tight">store.app</p>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Operator console
            </p>
          </div>
        </div>

        <Card>
          <CardHeader className="gap-1.5">
            <CardTitle className="text-[22px]">Welcome back</CardTitle>
            <CardDescription>Sign in to manage your shop, orders and storefront.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
              >
                {error}
              </p>
            )}

            <Button className="h-11 w-full" onClick={signIn} disabled={busy}>
              {busy ? 'Redirecting…' : 'Continue with Keycloak'}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              You will sign in to the <code className="console-numeric">ops</code> realm, which
              issues the SHOP and ADMIN roles.
            </p>

            <div className="space-y-2 border-t pt-4">
              <p className="text-sm font-medium">New to store.app?</p>
              <p className="text-xs text-muted-foreground">
                Open your shop in a few minutes. You will be asked for its name and what you sell.
              </p>
              {/* Registration lives in Keycloak, not here. Going through the adapter rather than a
                  hand-built link is what makes it work: the realm requires PKCE, so Keycloak refuses
                  a URL with no code_challenge and bounces straight back here with an error instead
                  of showing a form. `auth.register()` mints the challenge and keeps the verifier
                  for the token exchange. Linking Keycloak's own form rather than reimplementing it
                  keeps password policy and email verification in one place instead of two. */}
              <Button
                variant="outline"
                className="w-full"
                onClick={() => void startRegistration()}
                disabled={busy}
              >
                Start a new shop
              </Button>
            </div>
          </CardContent>
        </Card>

        <p className="mt-5 text-center text-[11px] leading-relaxed text-muted-foreground">
          Customers use the storefront. This console is for shop owners and platform operators.
        </p>
      </div>
    </div>
  );
}
