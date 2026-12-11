FROM node:22-alpine AS construction
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
RUN apk add --no-cache chromium && mkdir /donnees && chown node:node /donnees
WORKDIR /app
COPY --from=construction /app/package.json ./
COPY --from=construction /app/node_modules node_modules
COPY --from=construction /app/build build
ENV CHEMIN_BASE=/donnees/edt.db
ENV CHEMIN_CHROMIUM=/usr/bin/chromium
USER node
EXPOSE 3000
CMD ["node", "build"]
