# Local shortcut image: serves the app you already built (npm run build) instead of building from source.
# Usually through npm run docker:local, or by hand: docker build -f local.Dockerfile -t ghcr.io/esistegalaber/build-bruh-ui:local .
# Native architecture, same nginx setup as the real image (port 8080, BUILDZ_API), no pins or upgrades.
FROM nginxinc/nginx-unprivileged:1.31-alpine-slim
USER root
RUN rm /etc/nginx/conf.d/default.conf
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/snippets/ /etc/nginx/snippets/
COPY docker/conf.d/default.conf.template /etc/nginx/templates/conf.d/default.conf.template
COPY dist/build-bruh-ui/browser/ /usr/share/nginx/build-bruh-ui/
ENV BUILDZ_API=api \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    NGINX_ENVSUBST_OUTPUT_DIR=/tmp
USER 101:101
EXPOSE 8080
