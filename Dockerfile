# 1) compila el servidor a código máquina (AOT)
FROM oven/bun:1.5-slim AS build
WORKDIR /app
COPY package.json index.html ./
COPY js ./js
COPY img ./img
COPY server ./server
RUN bun run build

# 2) la imagen final lleva el ejecutable y también el código, como respaldo (mira compose.yaml)
FROM oven/bun:1.5-slim
WORKDIR /app
COPY --from=build /app ./
ENV PORT=3000 TRUST_PROXY=1
USER bun
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD ["bun", "-e", "process.exit((await fetch('http://127.0.0.1:3000/salud')).ok ? 0 : 1)"]
ENTRYPOINT []
CMD ["./calceton"]
