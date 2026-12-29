# mochi, the demo partner for App Review, as one small service (README.md, "On Railway"). Built from the repository's root:
#   docker build -f tools/demo-partner/Dockerfile -t mochi .
# What goes in: this folder, shared/ (the games' rules) and the core. No secret: those are the service's variables.

# 1. Its core: ilov3u's own engine behind JSON lines (core-rpc). The pinned toolchain is named, so that rustup doesn't
#    fetch the iPhone targets of rust-toolchain.toml.
FROM rust:1.100.1-slim-bookworm AS core
ENV RUSTUP_TOOLCHAIN=1.100.1
WORKDIR /build
COPY core core
COPY tools/demo-partner/core-rpc tools/demo-partner/core-rpc
RUN cargo build --release --locked --manifest-path tools/demo-partner/core-rpc/Cargo.toml

# 2. The one package it uses (Ably, for "active" in the chat's header), at the version in the app's lock.
FROM node:24.23.0-bookworm-slim AS packages
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund

# 3. What runs.
FROM node:24.23.0-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production DEMO_PARTNER_DIR=/data DEMO_PARTNER_CORE=/app/mochi-core
COPY --from=packages /build/node_modules node_modules
COPY package.json ./
COPY shared shared
COPY tools/demo-partner tools/demo-partner
COPY --from=core /build/tools/demo-partner/core-rpc/target/release/mochi-core mochi-core
# (start.sh gives the volume to the user "node" and goes on as that user: mochi never runs as root.)
CMD ["sh", "tools/demo-partner/start.sh"]
