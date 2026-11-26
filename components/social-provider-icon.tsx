import Image from "next/image";

import discord from "@/assets/oauth/discord.webp";
import githubLight from "@/assets/oauth/github-light.webp";
import github from "@/assets/oauth/github.webp";
import google from "@/assets/oauth/google.webp";
import type { SocialProvider } from "@/lib/social-auth";

const icons = { github, google, discord };

export function SocialProviderIcon({ provider }: { provider: SocialProvider }) {
  return (
    <picture className="inline-flex size-4 shrink-0">
      {provider === "github" ? <source media="(prefers-color-scheme: dark)" srcSet={githubLight.src} /> : null}
      <Image src={icons[provider]} alt="" width={16} height={16} className="size-full" unoptimized />
    </picture>
  );
}
