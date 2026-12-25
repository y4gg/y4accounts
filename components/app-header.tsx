"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { AccountSwitcher, type AccountIdentity } from "@/components/account-switcher";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type HeaderLink = { href: string; label: string };

/** Logo and account at the edges, navigation pill between them. On phones the pill floats at the bottom. */
export function AppHeader({ area, navigation, crossLink, currentAccount }: {
  area: "Account" | "Admin";
  navigation: HeaderLink[];
  crossLink?: HeaderLink;
  currentAccount?: AccountIdentity;
}) {
  const pathname = usePathname();
  // The first link is the area's index, so it only matches exactly.
  const isCurrent = ({ href }: HeaderLink, index: number) =>
    pathname === href || (index > 0 && pathname.startsWith(`${href}/`));

  return (
    <header className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
      <Link href={navigation[0].href} aria-label={`y4 ${area.toLowerCase()}`} className="focus-ring justify-self-start rounded-md">
        <BrandMark size={44} />
      </Link>
      <nav
        aria-label={`${area} navigation`}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 gap-0.5 rounded-full bg-brand p-1.5 shadow-xl shadow-brand/30 md:static md:translate-x-0 md:shadow-none"
      >
        {navigation.map((link, index) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isCurrent(link, index) ? "page" : undefined}
            className="focus-ring grid h-11 place-items-center rounded-full px-4.5 text-[0.9375rem] font-medium whitespace-nowrap text-brand-accent transition-colors hover:text-white aria-[current=page]:bg-brand-accent aria-[current=page]:text-brand md:h-9"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="flex min-w-0 items-center gap-2 justify-self-end">
        {crossLink ? (
          <Button asChild variant="ghost" className="px-4 text-[0.9375rem]">
            <Link href={crossLink.href}>{crossLink.label}</Link>
          </Button>
        ) : null}
        {currentAccount
          ? <AccountSwitcher currentAccount={currentAccount} />
          : <Skeleton className="size-11 rounded-full" />}
      </div>
    </header>
  );
}
