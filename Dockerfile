FROM node:22-bookworm-slim AS frontend-build

WORKDIR /NerdCorner/fe

COPY fe/package*.json ./
RUN npm ci

COPY fe/ ./
RUN npm run build


FROM node:22-bookworm-slim AS backend-deps

WORKDIR /NerdCorner/be

COPY be/package*.json ./
RUN npm ci --omit=dev


FROM node:22-bookworm-slim AS production

ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /NerdCorner

COPY be/ ./be/

COPY --from=backend-deps /NerdCorner/be/node_modules ./be/node_modules

COPY --from=frontend-build /NerdCorner/fe/dist ./fe/dist

EXPOSE 3000

CMD ["node", "be/index.js"]
