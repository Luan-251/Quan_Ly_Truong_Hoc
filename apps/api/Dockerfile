# Image API (NestJS). Build từ thư mục gốc monorepo:
#   docker build -f apps/api/Dockerfile .

FROM node:26-bookworm-slim
# Prisma cần openssl
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.23.0
ENV TZ=Asia/Ho_Chi_Minh CI=true
WORKDIR /repo

# Copy file khai báo thư viện trước để Docker tận dụng cache khi chỉ sửa code
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY .husky/install.mjs .husky/install.mjs
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/api/prisma apps/api/prisma
RUN pnpm install --frozen-lockfile --filter @school/api...

COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @school/shared build \
    && pnpm --filter @school/api exec prisma generate \
    && pnpm --filter @school/api build

ENV NODE_ENV=production
WORKDIR /repo/apps/api
EXPOSE 3000
# Áp dụng migration rồi chạy API
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && node dist/main.js"]
