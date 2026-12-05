# Imagen para publicar Mano Derecha (Railway, Render, Fly.io o cualquier servidor con Docker).
FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY public ./public
COPY server ./server
# La base de datos vive en un disco persistente montado en /data (ver DESPLIEGUE.md).
ENV DB_FILE=/data/mano-derecha.db
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3000
CMD ["node", "server/index.js"]
