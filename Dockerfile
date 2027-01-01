FROM rust:1-slim AS builder

WORKDIR /src
COPY Cargo.toml Cargo.lock ./
COPY src ./src
COPY examples ./examples
COPY models ./models
COPY bindings/ffi ./bindings/ffi

RUN cargo build --release --locked --bin fastsyntax

FROM debian:bookworm-slim AS runtime
RUN useradd --create-home --uid 10001 fastsyntax
COPY --from=builder /src/target/release/fastsyntax /usr/local/bin/fastsyntax
USER fastsyntax

ENTRYPOINT ["fastsyntax"]
CMD ["demo"]
