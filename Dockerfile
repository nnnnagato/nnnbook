FROM node:26-slim AS web
WORKDIR /src/web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM rust:1-slim-bookworm AS server
RUN apt-get update && apt-get install -y --no-install-recommends build-essential && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY Cargo.toml Cargo.lock ./
COPY server/ server/
# El servidor no necesita la app nativa ni sus dependencias gráficas.
RUN sed -i 's/members = .*/members = ["server"]/' Cargo.toml
COPY --from=web /src/web/dist web/dist
RUN cargo build --release -p nnnbook-server

FROM debian:bookworm-slim
RUN useradd --uid 1000 --create-home nnnbook && mkdir /data && chown nnnbook /data
COPY --from=server /src/target/release/nnnbook-server /usr/local/bin/
USER nnnbook
ENV NNNBOOK_DATA=/data PORT=4317
VOLUME /data
EXPOSE 4317
CMD ["nnnbook-server"]
