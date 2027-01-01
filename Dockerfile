FROM oven/bun:1.4.5 AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM base AS runtime
ENV NODE_ENV=production PORT=3000
COPY --from=build /app/package.json /app/bun.lock /app/bunfig.toml /app/next.config.ts ./
RUN bun install --frozen-lockfile --production
# Bun installs optional peer tooling recorded in the lockfile. These build-only
# packages are not needed by the runtime migration script or Next.js server.
RUN find node_modules -type d \( -name esbuild -o -name '@esbuild-kit' -o -name drizzle-kit -o -name tsx \) -prune -exec rm -rf {} +
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/public ./public
COPY --from=build /app/assets/oauth/LICENSE /app/assets/oauth/NOTICE ./licenses/dashboard-icons/
COPY --from=build --chown=bun:bun /app/.next ./.next
USER bun
EXPOSE 3000
CMD ["bun", "run", "start"]
