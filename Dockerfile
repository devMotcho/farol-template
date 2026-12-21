FROM caddy:2-alpine
WORKDIR /srv
COPY . /srv
CMD ["sh", "-c", "caddy file-server --root /srv --listen :${PORT:-8080}"]
