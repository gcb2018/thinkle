FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY server.mjs family.mjs parent-access.mjs model.mjs backup.mjs LICENSE ./
COPY public public
ENV HOST=0.0.0.0 THINKLE_CONTAINER=1 THINKLE_DB=/data/thinkle.sqlite
USER node
EXPOSE 5067
CMD ["node","server.mjs"]
