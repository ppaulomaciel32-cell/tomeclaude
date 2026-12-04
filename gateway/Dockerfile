FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY test ./test
EXPOSE 4000
CMD ["node", "src/proxy.js"]
