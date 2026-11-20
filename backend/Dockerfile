# --------------- Use Node.js 24 Alpine image as the build environment ---------------
FROM node:24-alpine AS build-env

# Define build-time arguments for environment variables
ARG BASE_HREF
ARG ENVIRONMENT
ARG APPSETTING_PORT
ARG APPSETTING_ENABLE_CORS
ARG APPSETTING_DEBUG

# Print build arguments for debugging
RUN echo "BASE_HREF:" ${BASE_HREF}
RUN echo "ENVIRONMENT:" ${ENVIRONMENT}
RUN echo "APPSETTING_PORT:" ${APPSETTING_PORT}
RUN echo "APPSETTING_ENABLE_CORS:" ${APPSETTING_ENABLE_CORS}
RUN echo "APPSETTING_DEBUG:" ${APPSETTING_DEBUG}

# Copy application source code to /app
# Exclusions are governed by .dockerignore at the repository root.
COPY . /app

# Set working directory
WORKDIR /app

# Install git and print versions for debugging
RUN apk add --no-cache git \
  && node --version \
  && npm --version

# Install dependencies
RUN echo "========== Installing node modules =========="
RUN npm ci

# Build the backend application
RUN echo "========== Building backend =========="
RUN npm run build
RUN ls

# Remove any existing .env file for a clean environment
RUN echo "========== Removing env file =========="
RUN rm -rf .env

# Create a new .env file with build arguments
RUN touch .env
RUN echo "BASE_HREF=${BASE_HREF}" >> .env
RUN echo "ENVIRONMENT=${ENVIRONMENT}" >> .env
RUN echo "APPSETTING_PORT=${APPSETTING_PORT}" >> .env
RUN echo "APPSETTING_ENABLE_CORS=${APPSETTING_ENABLE_CORS}" >> .env
RUN echo "APPSETTING_DEBUG=${APPSETTING_DEBUG}" >> .env

# --------------- Use Node.js current Bookworm Slim image for the runtime environment ---------------
FROM node:24-bookworm-slim AS run-env

# Copy built app from build-env
COPY --from=build-env /app /usr/src/app

# Set working directory
WORKDIR /usr/src/app

# List files for debugging
RUN echo "========== Files in build =========="
RUN ls

# Start the application
RUN echo "========== Starting app =========="
CMD [ "node", "dist/app.js" ]
