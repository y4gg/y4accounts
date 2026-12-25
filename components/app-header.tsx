"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { AccountSwitcher, type AccountIdentity } from "@/components/account-switcher";
import { BrandLetters } from "@/components/brand-mark";
import { Skeleton } from "@/components/ui/skeleton";
import { pageWidthClassName } from "@/lib/page-width";

type HeaderLink = { href: string; label: string };

/** The logo tile, stretched across the page. The current tab opens into the page below it. */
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
    <header className="bg-brand text-brand-foreground">
      <div className={`${pageWidthClassName} flex flex-wrap items-center gap-x-8 md:flex-nowrap`}>
        <Link href={navigation[0].href} className="focus-ring flex shrink-0 items-center gap-3 rounded-sm py-4">
          <BrandLetters className="h-7" />
          <span className="font-heading text-lg leading-none font-bold">{area}</span>
        </Link>
        <nav aria-label={`${area} navigation`} className="order-last -mx-1 flex w-full gap-1 self-end overflow-x-auto px-1 pt-1 md:order-none md:w-auto">
          {navigation.map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isCurrent(link, index) ? "page" : undefined}
              className="focus-ring rounded-t-md px-3 py-2.5 text-[0.9375rem] leading-6 font-semibold whitespace-nowrap text-brand-accent hover:text-brand-foreground focus-visible:-outline-offset-2! aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:outline-ring! sm:px-4"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex min-w-0 items-center gap-3 sm:gap-5">
          {crossLink ? (
            <Link href={crossLink.href} className="focus-ring rounded-sm py-2 text-[0.9375rem] font-semibold whitespace-nowrap text-brand-accent hover:text-brand-foreground">
              {crossLink.label}
            </Link>
          ) : null}
          {currentAccount
            ? <AccountSwitcher currentAccount={currentAccount} />
            : <Skeleton className="size-8 rounded-full bg-brand-accent/30" />}
        </div>
      </div>
    </header>
  );
}
