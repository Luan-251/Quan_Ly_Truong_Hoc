# Image Web (React build tĩnh + nginx). Build từ thư mục gốc monorepo:
#   docker build -f apps/web/Dockerfile .

FROM node:26-bookworm-slim AS build
RUN npm install -g pnpm@12.23.0
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/web/package.json apps/web/
COPY .husky/install.mjs .husky/install.mjs
RUN CI=true pnpm install --frozen-lockfile --filter @school/web...

COPY packages/shared packages/shared
COPY apps/web apps/web
# Địa chỉ API đưa vào lúc build (để trống = cùng domain, đường dẫn /api)
ARG VITE_API_URL=
ENV VITE_API_URL=${VITE_API_URL}
RUN pnpm --filter @school/web exec vite build

FROM nginx:1.27-alpine AS run
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
