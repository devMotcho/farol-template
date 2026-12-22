FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
WORKDIR /srv
# Só entra o que o site usa. Documentação, testes e ferramentas ficam de fora.
COPY index.html catalogo.html manifest.webmanifest sw.js LICENSE ./
COPY assets assets
COPY catalogo catalogo
COPY components components
COPY css css
COPY data data
COPY js js
COPY vendor vendor
