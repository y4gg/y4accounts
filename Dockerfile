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
COPY --from=build /app/package.json /app/bunfig.toml /app/next.config.ts /app/drizzle.config.ts ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/assets/oauth/LICENSE /app/assets/oauth/NOTICE ./licenses/dashboard-icons/
COPY --from=build --chown=bun:bun /app/.next ./.next
USER bun
EXPOSE 3000
CMD ["bun", "run", "start"]
