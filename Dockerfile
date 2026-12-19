# Martify storefront and dashboards (static build served by nginx). Build from the frontend/ folder:
#   docker build -t martify-web --build-arg VITE_API_URL=/api/v1 .
# nginx forwards /api and /files to the API container (API_UPSTREAM, default http://api:4000).

FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:1.27-alpine
ENV API_UPSTREAM=http://api:4000
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
