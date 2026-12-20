FROM node:25-alpine AS construction
RUN apk add --no-cache python3 make g++
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:25-alpine
RUN apk add --no-cache chromium && mkdir /donnees && chown node:node /donnees
WORKDIR /app
COPY --from=construction /app/package.json ./
COPY --from=construction /app/node_modules node_modules
COPY --from=construction /app/build build
ENV CHEMIN_BASE=/donnees/edt.db
ENV CHEMIN_CHROMIUM=/usr/bin/chromium
USER node
EXPOSE 3000
HEALTHCHECK --interval=60s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:3000/manifest.webmanifest').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "build"]
