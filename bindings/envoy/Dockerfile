FROM rust:1-slim AS builder
RUN apt-get update && apt-get install -y --no-install-recommends git clang libclang-dev pkg-config ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY . .
WORKDIR /src/bindings/envoy
RUN cargo build --release

FROM envoyproxy/envoy:v1.34.14
COPY --from=builder /src/bindings/envoy/target/release/libfastsyntax_envoy.so /usr/local/lib/libfastsyntax_envoy.so
COPY bindings/envoy/envoy.yaml /etc/envoy/envoy.yaml
ENV ENVOY_DYNAMIC_MODULES_SEARCH_PATH=/usr/local/lib
EXPOSE 8080
CMD ["envoy", "-c", "/etc/envoy/envoy.yaml"]
