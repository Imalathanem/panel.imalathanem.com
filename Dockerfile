# --- derleme ---
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_SITE_URL=https://imalathanem.com
ENV VITE_SITE_URL=$VITE_SITE_URL
RUN npm run build

# --- sunum ---
FROM nginx:1.27-alpine
ENV API_UPSTREAM=http://api:3000
COPY deploy/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY deploy/security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
