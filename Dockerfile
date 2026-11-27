FROM node:24-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5 AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable pnpm && pnpm install --frozen-lockfile

FROM deps AS tools
COPY . .
# drizzle.config.ts loads .env, which the image leaves out; compose passes the variables instead
RUN touch .env
CMD ["pnpm", "db:reset"]

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# the env module parses on import while the build collects routes; nothing connects at build time
RUN corepack enable pnpm && mkdir -p public && DATABASE_URL=postgres://build@localhost/build pnpm build

FROM base AS runner
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# the app code stays root-owned and read-only; only the runtime cache is writable
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "server.js"]
