FROM node:22-alpine
WORKDIR /workspace
COPY package*.json ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages/data-schema/package.json ./packages/data-schema/package.json
RUN npm install
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
