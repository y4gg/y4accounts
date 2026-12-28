"use client";

import { useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ApplicationSummary } from "@/lib/db/schema";

function ApplicationAccessFields({ app }: { app: ApplicationSummary | null }) {
  const [restricted, setRestricted] = useState(app?.restricted ?? false);

  return (
    <div className="grid gap-3">
      <div className="grid gap-2">
        <Label htmlFor="app-access">Who can sign in</Label>
        <select
          id="app-access"
          name="access"
          className="gym-well gym-focus h-11 min-w-0 rounded-xl px-3 text-base"
          value={restricted ? "restricted" : "open"}
          onChange={(event) => setRestricted(event.target.value === "restricted")}
        >
          <option value="open">Anyone with a Y4 account</option>
          <option value="restricted">Restricted to listed accounts</option>
        </select>
      </div>
      <div hidden={!restricted} className="grid gap-2">
        <Label htmlFor="app-access-list">Allowed emails and usernames</Label>
        <Textarea
          id="app-access-list"
          name="accessList"
          className="max-h-56 resize-y"
          defaultValue={app?.accessList?.join("\n")}
          disabled={!restricted}
          required={restricted}
          placeholder={"alex@example.com\n@sam"}
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="app-access-help"
        />
        <p id="app-access-help" className="text-sm text-muted-foreground">
          Enter up to 500 entries, one per line. A verified email or an existing Y4 username grants access.
          Changing a username removes that match. Include yourself if you need access.
        </p>
      </div>
    </div>
  );
}

export function ApplicationFormFields({ app, developer = false }: {
  app: ApplicationSummary | null;
  developer?: boolean;
}) {
  const tokenEndpointAuthMethod = app?.tokenEndpointAuthMethod ?? "client_secret_basic";

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="app-name">Application name</Label>
        <Input id="app-name" name="name" defaultValue={app?.name ?? ""} maxLength={120} required />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="app-description">Description <span className="text-muted-foreground">(optional)</span></Label>
        <Textarea id="app-description" name="description" defaultValue={app?.metadata?.description ?? ""} placeholder="What is this app for?" className="resize-y" maxLength={1000} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="app-website">Website URL <span className="text-muted-foreground">(optional)</span></Label>
        <Input id="app-website" name="websiteUrl" type="url" defaultValue={app?.uri ?? ""} maxLength={2048} placeholder="https://yourapp.com" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="app-callbacks">Callback URLs</Label>
        <Textarea
          id="app-callbacks"
          name="redirectUris"
          className="font-mono"
          defaultValue={app?.redirectUris.join("\n") ?? ""}
          maxLength={40960}
          placeholder={developer ? "https://app.example.com/auth/callback" : "https://app.y4.gg/auth/callback"}
          aria-describedby="app-callbacks-help"
          required={app?.disabled !== true || app.redirectUris.length > 0}
        />
        <p id="app-callbacks-help" className="text-sm text-muted-foreground">
          {developer ? "Enter one exact callback URL per line." : (
            <>Enter one URL per line. Use <code>*.example.com</code> or <code>preview-*.example.com</code> for one subdomain label, or <code>/auth/*</code> for a path prefix.</>
          )}
        </p>
      </div>
      {tokenEndpointAuthMethod === "client_secret_basic" || tokenEndpointAuthMethod === "client_secret_post" ? (
        <div className="grid gap-2">
          <Label htmlFor="app-token-auth-method">Token endpoint authentication</Label>
          <select
            id="app-token-auth-method"
            name="tokenEndpointAuthMethod"
            className="gym-well gym-focus h-11 min-w-0 rounded-xl px-3 text-base"
            defaultValue={tokenEndpointAuthMethod}
          >
            <option value="client_secret_basic">client_secret_basic (Authorization header)</option>
            <option value="client_secret_post">client_secret_post (request body)</option>
          </select>
        </div>
      ) : null}
      {!developer ? <ApplicationAccessFields app={app} /> : null}
      {!developer ? (
        <div className="flex items-start gap-2.5">
          <Checkbox
            id="app-skip-consent"
            name="skipConsent"
            className="mt-0.5"
            defaultChecked={app?.skipConsent === true}
            aria-describedby="app-skip-consent-help"
          />
          <div className="grid gap-0.5">
            <Label htmlFor="app-skip-consent" className="leading-snug">Skip consent screen</Label>
            <p id="app-skip-consent-help" className="text-sm text-muted-foreground">
              Let eligible users continue directly to this app.
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
