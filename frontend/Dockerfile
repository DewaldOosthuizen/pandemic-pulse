# -------------- Create a production build environment of the Ionic app --------------
# Use Node.js 24 Alpine image for building the app
FROM node:24-alpine AS build-env

# Define build arguments for base href, environment, and port
ARG BASE_HREF
ARG ENVIRONMENT
ARG PORT

# Print build arguments for debugging
RUN echo "BASE_HREF: "$BASE_HREF
RUN echo "ENVIRONMENT: "$ENVIRONMENT
RUN echo "PORT: "$PORT

# Copy all files from the current directory to /app in the container
COPY . /app

# Set working directory to /app
WORKDIR /app

# Install git and print versions of node, npm, and yarn
RUN apk add --no-cache git \
  && node --version \
  && npm --version \
  && yarn --version

# Install node modules using yarn
RUN echo "========== Installing node modules =========="
RUN yarn add @angular/material@17 @angular/cdk@17
RUN yarn install

# Build the Angular app with environment and base href
RUN echo "========== Building angular app =========="
RUN $(yarn bin ng) run app:build:$ENVIRONMENT --base-href="$BASE_HREF"

# List files after build for verification
RUN ls

# -------------- Create a production run environment of the Ionic app --------------
# Use Node.js 24 Slim image for running the app
FROM node:24-slim AS run-env

# Copy built app from build-env stage to /usr/src/app
COPY --from=build-env /app /usr/src/app

# Set working directory to /usr/src/app
WORKDIR /usr/src/app

# List files in the run environment for verification
RUN echo "========== Files in build =========="
RUN ls

# Print message before starting the app
RUN echo "========== Starting app =========="

# # Start the app using server.js
# CMD [ "node", "server.js" ]

# Serve the Angular app using a lightweight static file server (e.g., serve)
RUN npm install -g serve

# Start the app by serving the dist directory
CMD [ "serve", "-s", "dist", "-l", "${PORT}", "--config", "serve.json" ]
