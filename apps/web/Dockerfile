# Build from the repository root:  docker build -f apps/web/Dockerfile -t gharsaaman-web .
FROM node:20-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/room-model/package.json packages/room-model/
COPY apps/web/package.json apps/web/
RUN npm ci

FROM deps AS build
COPY . .
RUN npm run build -w @gs/web

FROM node:20-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app /app
WORKDIR /app/apps/web
EXPOSE 3000
# Apply migrations, load demo data into an empty database when SEED_DEMO=1, then serve.
CMD ["sh", "-c", "npx tsx src/server/db/migrate.ts && if [ \"$SEED_DEMO\" = \"1\" ]; then npx tsx src/server/db/seed.ts --if-empty; fi && npx next start -p 3000"]
