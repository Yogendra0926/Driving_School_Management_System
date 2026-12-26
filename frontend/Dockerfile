FROM node:24-bookworm-slim
WORKDIR /app
ENV BACKEND_URL=http://api:8000 NEXT_TELEMETRY_DISABLED=1
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["npm", "start"]

