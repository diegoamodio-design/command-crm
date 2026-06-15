# syntax=docker/dockerfile:1
# ──────────────────────────────────────────────────────────────────────────
# Legacy Command CRM — production image for AWS App Runner / ECS Fargate.
# Uses Next.js standalone output (see next.config.mjs `output: "standalone"`).
# Targets PostgreSQL (AWS RDS): the build flips the Prisma provider to
# "postgresql" so the generated client speaks Postgres at runtime.
# ──────────────────────────────────────────────────────────────────────────

FROM node:20-slim AS base
# OpenSSL is required by Prisma's query engine on Debian.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ── Dependencies ──
FROM base AS deps
COPY package.json package-lock.json* ./
COPY prisma ./prisma
COPY scripts ./scripts
# Skip the postinstall prisma generate here; we generate in the build stage
# after switching the provider to postgresql.
RUN npm ci --ignore-scripts

# ── Build ──
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Switch Prisma datasource to PostgreSQL for the production image.
RUN node scripts/set-db-provider.mjs postgresql
# `npm run build` runs `prisma generate && next build`.
# DATABASE_URL is NOT needed at build time (all pages are dynamic; prisma
# generate does not connect to the database).
RUN npm run build

# ── Runner ──
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
RUN groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 --gid nodejs nextjs

# Standalone server + static assets + public files
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Ship the Prisma schema so `prisma migrate deploy` can run as a release step.
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma

USER nextjs
EXPOSE 3000

# Launch the standalone server. Run `prisma migrate deploy` or `prisma db push`
# as a release step from an environment that can reach RDS.
CMD ["node", "server.js"]
