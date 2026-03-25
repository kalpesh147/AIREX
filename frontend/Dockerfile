FROM node:20-slim

WORKDIR /app

# Copy package files
COPY package.json yarn.lock* ./

# Install dependencies (ignore engine checks)
RUN yarn install --frozen-lockfile --ignore-engines || yarn install --ignore-engines

# Copy the rest of the frontend source
COPY . .

# Expose React dev server port
EXPOSE 3000

# Start the React app
CMD ["yarn", "start"]